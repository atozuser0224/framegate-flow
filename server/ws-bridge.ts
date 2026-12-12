import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import chokidar from "chokidar";
import { WebSocket, WebSocketServer } from "ws";
import { computeGraphLayoutPositions } from "../shared/graph-layout.js";
import { createTemplateDocument } from "../shared/project-templates.js";
import { createEmptyChatDocument } from "../shared/seed-document.js";
import type {
  FigmaDocument,
  WSClientMessage,
  WSServerMessage
} from "../shared/figma-schema.js";
import {
  detectAvailableAgents,
  readAgentConfig,
  saveAgentConfig
} from "./agent-registry.js";
import { insertDesignBlockInDoc } from "./block-builder.js";
import {
  deleteNodeRecursiveInDoc,
  duplicateNodeInDoc,
  harmonizeAroundNode,
  moveRootNodePosition,
  nudgeNodeInDoc,
  reorderOrReparentNode,
  resizeNodeInDoc,
  updateNodePropertiesInDoc
} from "./canvas-ops.js";
import type { BlockPresetId } from "../shared/design-blocks.js";
import {
  applyDesignSkinToWireframe,
  compileFlowchartToWireframe,
  executeAiRequestInDoc,
  generateAiDesignReferences,
  generateNodeContextualSuggestions,
  handleStudioChatTurn,
  interpretMotionPromptWithAi
} from "./ai-runner.js";
import {
  DOC_FILE_PATH,
  clearProjectSessionPrefs,
  ensureDocFile,
  getHistoryState,
  getMcpStatus,
  mutateDocSerialized,
  readDoc,
  readStudioPrefs,
  redoDoc,
  saveStudioPrefs,
  undoDoc,
  writeDocAtomic
} from "./doc-store.js";
import { lintFigmaDocument } from "./figma-linter.js";
import { searchDesignReferences } from "./reference-extractor.js";
import {
  forwardToCloudRelay,
  getCloudRelayStatus,
  initCloudRelayClient,
  logoutCloudGoogleAuth,
  pollCloudGoogleAuth,
  startCloudGoogleAuth
} from "./cloud-relay.js";

const WS_PORT = Number(process.env.FRAMEGATE_WS_PORT ?? 4821);
const WEB_PORT = Number(process.env.FRAMEGATE_WEB_PORT ?? 4820);

function getLanIpv4Addresses(): string[] {
  const ifaces = os.networkInterfaces();
  const ips: string[] = [];
  for (const entries of Object.values(ifaces)) {
    if (!entries) continue;
    for (const entry of entries) {
      if (entry.family === "IPv4" && !entry.internal) {
        ips.push(entry.address);
      }
    }
  }
  return Array.from(new Set(ips));
}

function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case ".html":
      return "text/html; charset=utf-8";
    case ".js":
    case ".mjs":
      return "application/javascript; charset=utf-8";
    case ".css":
      return "text/css; charset=utf-8";
    case ".json":
    case ".webmanifest":
      return "application/json; charset=utf-8";
    case ".svg":
      return "image/svg+xml";
    case ".png":
      return "image/png";
    case ".ico":
      return "image/x-icon";
    default:
      return "application/octet-stream";
  }
}

function buildSyncPayload(doc: FigmaDocument): WSServerMessage {
  const lintReport = lintFigmaDocument(doc);
  doc.lastLintReport = lintReport;
  const hist = getHistoryState();
  const mcp = getMcpStatus();
  return {
    type: "DOC_SYNC",
    doc,
    lintReport,
    canUndo: hist.canUndo,
    canRedo: hist.canRedo,
    historyCount: hist.historyCount,
    mcpConnected: mcp.mcpConnected,
    mcpAgentName: mcp.mcpAgentName,
    agentConfig: readAgentConfig(),
    availableAgents: detectAvailableAgents(),
    studioPrefs: readStudioPrefs(),
    cloudRelayStatus: getCloudRelayStatus()
  };
}

function broadcast(wss: WebSocketServer, message: WSServerMessage): void {
  const data = JSON.stringify(message);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  }
  forwardToCloudRelay(message);
}

async function handleClientMessage(
  wss: WebSocketServer,
  ws: WebSocket,
  msg: WSClientMessage
): Promise<void> {
  switch (msg.type) {
    case "APPLY_THEME_MODE": {
      await mutateDocSerialized((doc) => {
        const exists = doc.themeModes.some((m) => m.modeId === msg.modeId);
        if (!exists) {
          ws.send(
            JSON.stringify({
              type: "ERROR",
              message: `존재하지 않는 테마 모드입니다: ${msg.modeId}`
            } satisfies WSServerMessage)
          );
          return;
        }
        const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
        doc.activeThemeModeId = msg.modeId;
        writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
      });
      break;
    }

    case "TOGGLE_NODE_LOCK": {
      await mutateDocSerialized((doc) => {
        const node = doc.nodes[msg.nodeId];
        if (!node) return;
        const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
        node.locked = msg.locked ?? !node.locked;
        writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
      });
      break;
    }

    case "SET_PREVIEW_STATE": {
      await mutateDocSerialized((doc) => {
        doc.previewState = msg.previewState;
        writeDocAtomic(doc);
      });
      break;
    }

    case "SET_ACTIVE_PAGE": {
      await mutateDocSerialized((doc) => {
        if (doc.pages.some((p) => p.id === msg.pageId)) {
          doc.activePageId = msg.pageId;
          writeDocAtomic(doc);
        }
      });
      break;
    }

    case "UPDATE_NODE_MOTION": {
      await mutateDocSerialized((doc) => {
        const node = doc.nodes[msg.nodeId];
        if (!node) return;
        const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
        if (msg.motion === undefined || msg.motion.preset === "NONE") {
          delete node.motion;
        } else {
          node.motion = msg.motion;
        }
        writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
      });
      break;
    }

    case "APPLY_AI_MOTION_PROMPT": {
      const reqId = `motion-${Date.now().toString(36)}`;
      broadcast(wss, {
        type: "AI_JOB_STATUS",
        requestId: reqId,
        status: "running",
        message: "AI가 자연어 모션 의도를 분석하는 중..."
      });
      try {
        const res = await interpretMotionPromptWithAi(msg.nodeId, msg.prompt);
        broadcast(wss, {
          type: "AI_JOB_STATUS",
          requestId: reqId,
          status: "done",
          message: `[${res.engine}] ${res.motion.preset}(${res.motion.durationMs}ms) 적용 완료`
        });
      } catch (err) {
        broadcast(wss, {
          type: "AI_JOB_STATUS",
          requestId: reqId,
          status: "error",
          message: err instanceof Error ? err.message : String(err)
        });
      }
      break;
    }

    case "SUBMIT_AI_REQUEST": {
      const prompt = msg.prompt.trim();
      if (!prompt) return;
      const newReqId = `req-${Date.now().toString(36)}`;
      await mutateDocSerialized((doc) => {
        if (!doc.aiRequests) doc.aiRequests = [];
        doc.aiRequests.unshift({
          id: newReqId,
          targetNodeId: msg.targetNodeId,
          pageId: msg.pageId,
          prompt,
          status: "pending",
          createdAt: new Date().toISOString()
        });
        writeDocAtomic(doc);
      });
      if (msg.autoRun) {
        broadcast(wss, {
          type: "AI_JOB_STATUS",
          requestId: newReqId,
          status: "running",
          message: "AI 에이전트가 수정 요청을 실행하는 중..."
        });
        try {
          const outcome = await executeAiRequestInDoc(newReqId);
          broadcast(wss, {
            type: "AI_JOB_STATUS",
            requestId: newReqId,
            status: "done",
            message: `[${outcome.engine}] ${outcome.summary}`
          });
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          await mutateDocSerialized((doc) => {
            const req = doc.aiRequests?.find((r) => r.id === newReqId);
            if (req) {
              req.status = "failed";
              req.resultSummary = message;
              writeDocAtomic(doc);
            }
          });
          broadcast(wss, {
            type: "AI_JOB_STATUS",
            requestId: newReqId,
            status: "error",
            message
          });
        }
      }
      break;
    }

    case "RUN_AI_REQUEST_NOW": {
      broadcast(wss, {
        type: "AI_JOB_STATUS",
        requestId: msg.requestId,
        status: "running",
        message: "AI 에이전트가 수정 요청을 실행하는 중..."
      });
      try {
        const outcome = await executeAiRequestInDoc(msg.requestId);
        broadcast(wss, {
          type: "AI_JOB_STATUS",
          requestId: msg.requestId,
          status: "done",
          message: `[${outcome.engine}] ${outcome.summary}`
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        await mutateDocSerialized((doc) => {
          const req = doc.aiRequests?.find((r) => r.id === msg.requestId);
          if (req) {
            req.status = "failed";
            req.resultSummary = message;
            writeDocAtomic(doc);
          }
        });
        broadcast(wss, {
          type: "AI_JOB_STATUS",
          requestId: msg.requestId,
          status: "error",
          message
        });
      }
      break;
    }

    case "RESOLVE_AI_REQUEST": {
      await mutateDocSerialized((doc) => {
        if (!doc.aiRequests) return;
        const target = doc.aiRequests.find((r) => r.id === msg.requestId);
        if (target) {
          target.status = "resolved";
          writeDocAtomic(doc);
        }
      });
      break;
    }

    case "AUTO_ARRANGE_GRAPH": {
      await mutateDocSerialized((doc) => {
        const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
        const positions = computeGraphLayoutPositions(doc);
        for (const [nodeId, pos] of Object.entries(positions)) {
          if (doc.nodes[nodeId]) {
            doc.nodes[nodeId].position = pos;
          }
        }
        writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
      });
      break;
    }

    case "UNDO_DOC": {
      await mutateDocSerialized(() => {
        const prev = undoDoc();
        if (!prev) {
          ws.send(
            JSON.stringify({
              type: "ERROR",
              message: "되돌릴 이전 작업 내역이 없습니다."
            } satisfies WSServerMessage)
          );
        }
      });
      break;
    }

    case "REDO_DOC": {
      await mutateDocSerialized(() => {
        const next = redoDoc();
        if (!next) {
          ws.send(
            JSON.stringify({
              type: "ERROR",
              message: "다시 실행할 작업 내역이 없습니다."
            } satisfies WSServerMessage)
          );
        }
      });
      break;
    }

    case "RESET_TO_TEMPLATE": {
      await mutateDocSerialized((doc) => {
        const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
        const nextDoc = createTemplateDocument(msg.templateId);
        clearProjectSessionPrefs();
        writeDocAtomic(nextDoc, { recordHistory: true, prevDocSnapshot: prev });
      });
      break;
    }

    case "SAVE_STUDIO_PREFS": {
      const updated = saveStudioPrefs(msg.patch);
      for (const client of wss.clients) {
        if (client !== ws && client.readyState === WebSocket.OPEN) {
          client.send(
            JSON.stringify({
              type: "STUDIO_PREFS_UPDATED",
              studioPrefs: updated
            } satisfies WSServerMessage)
          );
        }
      }
      break;
    }

    case "SELECT_AGENT": {
      const cfg = saveAgentConfig(msg.agentId, msg.customModel);
      broadcast(wss, {
        type: "AGENT_CONFIG_UPDATED",
        agentConfig: cfg
      });
      broadcast(wss, buildSyncPayload(readDoc()));
      break;
    }

    case "GENERATE_AI_REFERENCES": {
      broadcast(wss, {
        type: "EXTRACT_STATUS",
        status: "started",
        message: "선택된 AI 에이전트가 디자인 레퍼런스 팔레트·토큰을 생성하는 중..."
      });
      try {
        const res = await generateAiDesignReferences(msg.prompt, msg.count ?? 2);
        await mutateDocSerialized((doc) => {
          if (doc.workspaceStage === "wireframe") {
            doc.workspaceStage = "styled_design";
            writeDocAtomic(doc);
          }
        });
        broadcast(wss, {
          type: "EXTRACT_STATUS",
          status: "done",
          message: `[${res.engine}] AI 디자인 레퍼런스 ${res.references.length}종을 생성하고 적용했어요.`
        });
      } catch (err) {
        broadcast(wss, {
          type: "EXTRACT_STATUS",
          status: "error",
          message: err instanceof Error ? err.message : String(err)
        });
      }
      break;
    }

    case "SEND_STUDIO_CHAT": {
      const text = msg.message.trim();
      if (!text) return;
      const curStage = readDoc().workspaceStage;
      broadcast(wss, {
        type: "CHAT_PROGRESS",
        status: "generating",
        stage: curStage === "flowchart" ? "flowchart" : "planning",
        message:
          curStage === "chat_onboarding"
            ? "기획을 분석하고 전체 화면 흐름도(Flowchart)를 설계하고 있습니다..."
            : curStage === "flowchart"
              ? "흐름도(Flowchart)에 요청하신 추가·삭제·연결 변경을 반영하는 중..."
              : "요청하신 구조·기능 수정 사항을 캔버스에 반영하고 있습니다..."
      });
      try {
        const out = await handleStudioChatTurn(text, msg.targetNodeIds);
        broadcast(wss, {
          type: "CHAT_PROGRESS",
          status: "done",
          stage: out.stage,
          message: out.summary
        });
      } catch (err) {
        broadcast(wss, {
          type: "CHAT_PROGRESS",
          status: "error",
          stage: "error",
          message: err instanceof Error ? err.message : String(err)
        });
      }
      break;
    }

    case "UPDATE_FLOWCHART": {
      await mutateDocSerialized((doc) => {
        const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
        doc.flowchart = {
          ...msg.flowchart,
          updatedAt: new Date().toISOString()
        };
        if (msg.flowchart.projectName?.trim()) {
          doc.projectName = msg.flowchart.projectName.trim();
        }
        writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
      });
      break;
    }

    case "BUILD_WIREFRAME_FROM_FLOWCHART": {
      broadcast(wss, {
        type: "CHAT_PROGRESS",
        status: "generating",
        stage: "wireframe",
        message: "확정된 흐름도를 기반으로 전 페이지 1280×800 와이어프레임 구조를 생성하는 중..."
      });
      try {
        const out = await compileFlowchartToWireframe();
        broadcast(wss, {
          type: "CHAT_PROGRESS",
          status: "done",
          stage: "wireframe",
          message: out.summary
        });
      } catch (err) {
        broadcast(wss, {
          type: "CHAT_PROGRESS",
          status: "error",
          stage: "error",
          message: err instanceof Error ? err.message : String(err)
        });
      }
      break;
    }

    case "APPLY_DESIGN_SKIN": {
      broadcast(wss, {
        type: "CHAT_PROGRESS",
        status: "generating",
        stage: "styling",
        message: "와이어프레임에 어울리는 AI 디자인 레퍼런스와 테마 토큰을 입히는 중..."
      });
      try {
        const out = await applyDesignSkinToWireframe(msg.stylePrompt);
        broadcast(wss, {
          type: "CHAT_PROGRESS",
          status: "done",
          stage: "styled_design",
          message: out.summary
        });
      } catch (err) {
        broadcast(wss, {
          type: "CHAT_PROGRESS",
          status: "error",
          stage: "error",
          message: err instanceof Error ? err.message : String(err)
        });
      }
      break;
    }

    case "UPDATE_FLOWCHART": {
      await mutateDocSerialized((doc) => {
        const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
        doc.flowchart = {
          ...msg.flowchart,
          updatedAt: new Date().toISOString()
        };
        if (msg.flowchart.projectName?.trim()) {
          doc.projectName = msg.flowchart.projectName.trim();
        }
        writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
      });
      break;
    }

    case "BUILD_WIREFRAME_FROM_FLOWCHART": {
      broadcast(wss, {
        type: "CHAT_PROGRESS",
        status: "generating",
        stage: "wireframe",
        message: "확정된 흐름도를 기반으로 전 페이지 1280×800 와이어프레임 구조를 생성하는 중..."
      });
      try {
        const out = await compileFlowchartToWireframe();
        broadcast(wss, {
          type: "CHAT_PROGRESS",
          status: "done",
          stage: "wireframe",
          message: out.summary
        });
      } catch (err) {
        broadcast(wss, {
          type: "CHAT_PROGRESS",
          status: "error",
          stage: "error",
          message: err instanceof Error ? err.message : String(err)
        });
      }
      break;
    }

    case "START_NEW_CHAT_PROJECT": {
      await mutateDocSerialized((doc) => {
        const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
        const fresh = createEmptyChatDocument();
        clearProjectSessionPrefs();
        writeDocAtomic(fresh, { recordHistory: true, prevDocSnapshot: prev });
      });
      break;
    }

    case "INSERT_DESIGN_BLOCK": {
      try {
        let resultLabel = msg.blockId;
        let createdNodeId = "";
        await mutateDocSerialized((doc) => {
          const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
          const out = insertDesignBlockInDoc(doc, {
            blockId: msg.blockId as BlockPresetId,
            targetNodeId: msg.targetNodeId,
            targetPageId: msg.targetPageId,
            dropPosition: msg.dropPosition
          });
          resultLabel = out.label;
          createdNodeId = out.createdNodeId;
          writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
        });

        const instruction = msg.instruction?.trim();
        let hydrated = false;
        if (instruction && createdNodeId) {
          const turnOut = await handleStudioChatTurn(instruction, [createdNodeId]);
          hydrated = true;
          broadcast(wss, {
            type: "AI_JOB_STATUS",
            requestId: `block-${Date.now()}`,
            status: "done",
            message: `✨ '${resultLabel}' 블록 부착 + '${turnOut.summary}'`
          });
        } else {
          broadcast(wss, {
            type: "AI_JOB_STATUS",
            requestId: `block-${Date.now()}`,
            status: "done",
            message: `🧩 '${resultLabel}' 블록을 붙였어요. 아래 창에 역할을 적으면 기능까지 채워집니다!`
          });
        }

        ws.send(
          JSON.stringify({
            type: "BLOCK_INSERTED",
            nodeId: createdNodeId,
            label: resultLabel,
            hydrated
          } satisfies WSServerMessage)
        );
      } catch (err) {
        ws.send(
          JSON.stringify({
            type: "ERROR",
            message: err instanceof Error ? err.message : String(err)
          } satisfies WSServerMessage)
        );
      }
      break;
    }

    case "MOVE_ROOT_NODE": {
      try {
        await mutateDocSerialized((doc) => {
          const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
          moveRootNodePosition(doc, msg.nodeId, msg.position);
          writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
        });
      } catch (err) {
        ws.send(
          JSON.stringify({
            type: "ERROR",
            message: err instanceof Error ? err.message : String(err)
          } satisfies WSServerMessage)
        );
      }
      break;
    }

    case "REORDER_OR_REPARENT_NODE": {
      try {
        let toast = "컴포넌트를 이동하고 주변 배치를 다듬었어요.";
        await mutateDocSerialized((doc) => {
          const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
          const out = reorderOrReparentNode(doc, {
            nodeId: msg.nodeId,
            targetParentId: msg.targetParentId,
            insertIndex: msg.insertIndex,
            autoHarmonize: msg.autoHarmonize
          });
          if (out.harmonized.length > 0) {
            toast = `✨ 이동에 맞춰 주변 정돈: ${out.harmonized[0]}`;
          }
          writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
        });
        broadcast(wss, {
          type: "AI_JOB_STATUS",
          requestId: `move-${Date.now()}`,
          status: "done",
          message: toast
        });
      } catch (err) {
        ws.send(
          JSON.stringify({
            type: "ERROR",
            message: err instanceof Error ? err.message : String(err)
          } satisfies WSServerMessage)
        );
      }
      break;
    }

    case "RESIZE_NODE": {
      try {
        await mutateDocSerialized((doc) => {
          const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
          resizeNodeInDoc(doc, msg.nodeId, msg.size, msg.autoHarmonize ?? true);
          writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
        });
      } catch (err) {
        ws.send(
          JSON.stringify({
            type: "ERROR",
            message: err instanceof Error ? err.message : String(err)
          } satisfies WSServerMessage)
        );
      }
      break;
    }

    case "UPDATE_NODE_PROPERTIES": {
      try {
        await mutateDocSerialized((doc) => {
          const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
          updateNodePropertiesInDoc(
            doc,
            msg.nodeId,
            msg.patch,
            msg.autoHarmonize ?? false
          );
          writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
        });
      } catch (err) {
        ws.send(
          JSON.stringify({
            type: "ERROR",
            message: err instanceof Error ? err.message : String(err)
          } satisfies WSServerMessage)
        );
      }
      break;
    }

    case "DUPLICATE_NODE": {
      try {
        let clonedId = "";
        await mutateDocSerialized((doc) => {
          const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
          const out = duplicateNodeInDoc(doc, msg.nodeId);
          clonedId = out.clonedRootId;
          writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
        });
        broadcast(wss, {
          type: "AI_JOB_STATUS",
          requestId: `dup-${Date.now()}`,
          status: "done",
          message: `복제 완료 (${clonedId})`
        });
      } catch (err) {
        ws.send(
          JSON.stringify({
            type: "ERROR",
            message: err instanceof Error ? err.message : String(err)
          } satisfies WSServerMessage)
        );
      }
      break;
    }

    case "DELETE_NODE": {
      try {
        let deletedCount = 0;
        await mutateDocSerialized((doc) => {
          const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
          const out = deleteNodeRecursiveInDoc(doc, msg.nodeId);
          deletedCount = out.deletedCount;
          writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
        });
        broadcast(wss, {
          type: "AI_JOB_STATUS",
          requestId: `del-${Date.now()}`,
          status: "done",
          message: `레이어 ${deletedCount}개 삭제 및 주변 정렬 완료`
        });
      } catch (err) {
        ws.send(
          JSON.stringify({
            type: "ERROR",
            message: err instanceof Error ? err.message : String(err)
          } satisfies WSServerMessage)
        );
      }
      break;
    }

    case "NUDGE_NODE": {
      try {
        await mutateDocSerialized((doc) => {
          const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
          nudgeNodeInDoc(doc, msg.nodeId, msg.dx, msg.dy);
          writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
        });
      } catch (err) {
        ws.send(
          JSON.stringify({
            type: "ERROR",
            message: err instanceof Error ? err.message : String(err)
          } satisfies WSServerMessage)
        );
      }
      break;
    }

    case "HARMONIZE_AROUND_NODE": {
      try {
        let summaryMsg = "주변 배치를 정돈했어요.";
        await mutateDocSerialized((doc) => {
          const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
          const acts = harmonizeAroundNode(doc, msg.nodeId);
          if (acts.length > 0) summaryMsg = `✨ AI 주변 정돈: ${acts.join(" · ")}`;
          writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
        });
        broadcast(wss, {
          type: "AI_JOB_STATUS",
          requestId: `harm-${Date.now()}`,
          status: "done",
          message: summaryMsg
        });
      } catch (err) {
        ws.send(
          JSON.stringify({
            type: "ERROR",
            message: err instanceof Error ? err.message : String(err)
          } satisfies WSServerMessage)
        );
      }
      break;
    }

    case "SET_WORKSPACE_STAGE": {
      const curDoc = readDoc();
      if (
        (msg.stage === "wireframe" || msg.stage === "styled_design") &&
        curDoc.pages.length === 0 &&
        curDoc.flowchart &&
        curDoc.flowchart.nodes.length > 0
      ) {
        await compileFlowchartToWireframe();
      }
      await mutateDocSerialized((doc) => {
        doc.workspaceStage = msg.stage;
        writeDocAtomic(doc);
      });
      break;
    }

    case "REQUEST_NODE_SUGGESTIONS": {
      try {
        const doc = readDoc();
        const res = await generateNodeContextualSuggestions(
          doc,
          msg.nodeId,
          msg.forceRefresh
        );
        ws.send(
          JSON.stringify({
            type: "NODE_SUGGESTIONS_RESULT",
            ...res
          } satisfies WSServerMessage)
        );
      } catch (err) {
        ws.send(
          JSON.stringify({
            type: "ERROR",
            message: err instanceof Error ? err.message : String(err)
          } satisfies WSServerMessage)
        );
      }
      break;
    }

    case "EXTRACT_URL_REFERENCE": {
      broadcast(wss, {
        type: "EXTRACT_STATUS",
        status: "started",
        message: `${msg.url}에서 디자인 토큰을 계측하는 중...`
      });
      try {
        const result = await searchDesignReferences({
          query: msg.title || msg.url,
          customUrls: [msg.url],
          limit: 1
        });
        await mutateDocSerialized((latestDoc) => {
          const prev = JSON.parse(JSON.stringify(latestDoc)) as FigmaDocument;
          for (const mode of result.themeModes) {
            const idx = latestDoc.themeModes.findIndex(
              (m) => m.modeId === mode.modeId
            );
            if (idx >= 0) latestDoc.themeModes[idx] = mode;
            else latestDoc.themeModes.unshift(mode);
          }
          for (const ref of result.references) {
            const idx = latestDoc.references.findIndex((r) => r.id === ref.id);
            if (idx >= 0) latestDoc.references[idx] = ref;
            else latestDoc.references.unshift(ref);
          }
          if (result.themeModes[0]) {
            latestDoc.activeThemeModeId = result.themeModes[0].modeId;
          }
          writeDocAtomic(latestDoc, { recordHistory: true, prevDocSnapshot: prev });
        });
        broadcast(wss, {
          type: "EXTRACT_STATUS",
          status: "done",
          message:
            result.diagnostics[0] ||
            `${msg.url} 토큰 추출 및 즉시 적용이 완료되었습니다.`
        });
      } catch (err) {
        broadcast(wss, {
          type: "EXTRACT_STATUS",
          status: "error",
          message: err instanceof Error ? err.message : String(err)
        });
      }
      break;
    }

    case "CLOUD_AUTH_START": {
      const status = await startCloudGoogleAuth(msg.relayUrl, msg.deviceName);
      broadcast(wss, { type: "CLOUD_RELAY_STATUS", cloudRelay: status });
      break;
    }

    case "CLOUD_AUTH_POLL": {
      await pollCloudGoogleAuth(undefined, msg.sessionId);
      broadcast(wss, { type: "CLOUD_RELAY_STATUS", cloudRelay: getCloudRelayStatus() });
      break;
    }

    case "CLOUD_AUTH_LOGOUT": {
      await logoutCloudGoogleAuth();
      broadcast(wss, { type: "CLOUD_RELAY_STATUS", cloudRelay: getCloudRelayStatus() });
      break;
    }
  }
}

export function startWsBridge(): void {
  ensureDocFile();

  const webDistDir = path.resolve(process.cwd(), "web", "dist");
  const httpServer = http.createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    const reqUrl = new URL(req.url ?? "/", `http://localhost:${WS_PORT}`);
    if (reqUrl.pathname === "/api/pairing-info") {
      const ips = getLanIpv4Addresses();
      let projectName = "FrameGate Flow";
      let pageCount = 0;
      try {
        const d = readDoc();
        projectName = d.projectName;
        pageCount = d.pages.length;
      } catch {
        // fallback defaults
      }
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(
        JSON.stringify({
          hostName: os.hostname(),
          hostIps: ips,
          wsPort: WS_PORT,
          webPort: WEB_PORT,
          wsUrls: ips.map((ip) => `ws://${ip}:${WS_PORT}`),
          mobileWebUrls: ips.map(
            (ip) =>
              `http://${ip}:${WS_PORT}/?mode=mobile&ws=${encodeURIComponent(`ws://${ip}:${WS_PORT}`)}`
          ),
          projectName,
          pageCount
        })
      );
      return;
    }

    if (fs.existsSync(path.join(webDistDir, "index.html"))) {
      const cleanRel = decodeURIComponent(reqUrl.pathname).replace(/^\/+/, "");
      const candidate = cleanRel ? path.resolve(webDistDir, cleanRel) : path.join(webDistDir, "index.html");
      const safePath =
        candidate.startsWith(webDistDir) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()
          ? candidate
          : path.join(webDistDir, "index.html");
      res.writeHead(200, { "Content-Type": getMimeType(safePath) });
      fs.createReadStream(safePath).pipe(res);
      return;
    }

    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(`FrameGate WS Bridge running on port ${WS_PORT}`);
  });

  const wss = new WebSocketServer({ server: httpServer });
  httpServer.listen(WS_PORT, "0.0.0.0", () => {
    console.log(`[FrameGate WS Bridge] Listening on ws://localhost:${WS_PORT}`);
  });

  const relayVirtualWs = {
    send: (raw: string) => {
      try {
        forwardToCloudRelay(JSON.parse(raw) as WSServerMessage);
      } catch {
        // ignore
      }
    }
  } as unknown as WebSocket;

  initCloudRelayClient({
    onStatusChange: (status) => {
      broadcast(wss, { type: "CLOUD_RELAY_STATUS", cloudRelay: status });
    },
    onMobileMessage: async (msg) => {
      await handleClientMessage(wss, relayVirtualWs, msg);
    },
    getLatestSyncPayload: () => {
      try {
        return buildSyncPayload(readDoc());
      } catch {
        return null;
      }
    }
  });

  wss.on("connection", (ws) => {
    try {
      const doc = readDoc();
      ws.send(JSON.stringify(buildSyncPayload(doc)));
    } catch (err) {
      ws.send(
        JSON.stringify({
          type: "ERROR",
          message: err instanceof Error ? err.message : "문서 로드 실패"
        } satisfies WSServerMessage)
      );
    }

    ws.on("message", async (raw) => {
      try {
        const parsed = JSON.parse(raw.toString()) as WSClientMessage;
        await handleClientMessage(wss, ws, parsed);
      } catch (err) {
        ws.send(
          JSON.stringify({
            type: "ERROR",
            message: err instanceof Error ? err.message : "잘못된 요청 형식"
          } satisfies WSServerMessage)
        );
      }
    });
  });

  const watcher = chokidar.watch(DOC_FILE_PATH, {
    ignoreInitial: true,
    awaitWriteFinish: {
      stabilityThreshold: 60,
      pollInterval: 20
    }
  });

  const emitSync = () => {
    try {
      const doc = readDoc();
      broadcast(wss, buildSyncPayload(doc));
    } catch {
      // 원자적 쓰기 경합 직후 파싱 에러 시 다음 이벤트에서 복구
    }
  };

  watcher.on("change", emitSync);
  watcher.on("add", emitSync);
}

const isDirectRun =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  Boolean(process.argv[1]) &&
  typeof import.meta?.url === "string" &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop()!);

if (isDirectRun || process.argv[1]?.includes("ws-bridge") || process.env.FRAMEGATE_RUN_WS_BRIDGE === "1") {
  startWsBridge();
}
