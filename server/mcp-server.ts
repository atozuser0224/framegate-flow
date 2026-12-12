import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  extractFlowEdges,
  getActiveThemeMode,
  type FigmaDocument,
  type FigmaNode
} from "../shared/figma-schema.js";
import { computeGraphLayoutPositions } from "../shared/graph-layout.js";
import { compileSceneToReact } from "../shared/scene-to-react.js";
import { ensureDocFile, readDoc, recordMcpHeartbeat, writeDocAtomic } from "./doc-store.js";
import {
  duplicateNodeInDoc,
  harmonizeAroundNode,
  moveRootNodePosition,
  reorderOrReparentNode,
  resizeNodeInDoc
} from "./canvas-ops.js";
import { lintFigmaDocument } from "./figma-linter.js";
import { searchDesignReferences } from "./reference-extractor.js";

class LockedNodeError extends Error {
  constructor(public readonly lockedNode: FigmaNode) {
    super(
      `노드 [${lockedNode.name}](${lockedNode.id})는 사용자가 잠금(🔒) 설정하여 수정할 수 없습니다.`
    );
  }
}

function assertNotLocked(doc: FigmaDocument, nodeId: string): void {
  let current: FigmaNode | undefined = doc.nodes[nodeId];
  const visited = new Set<string>();
  while (current) {
    if (visited.has(current.id)) break;
    visited.add(current.id);
    if (current.locked) {
      throw new LockedNodeError(current);
    }
    current = current.parentId ? doc.nodes[current.parentId] : undefined;
  }
}

function estimateNodeCoordinates(
  doc: FigmaDocument,
  nodeId: string | null
): { x: number; y: number } {
  if (!nodeId || !doc.nodes[nodeId]) return { x: 240, y: 180 };
  let cur: FigmaNode | undefined = doc.nodes[nodeId];
  let depth = 0;
  let siblingOffset = 0;

  while (cur && cur.parentId && doc.nodes[cur.parentId]) {
    const parent: FigmaNode = doc.nodes[cur.parentId];
    const idx = parent.childrenIds.indexOf(cur.id);
    siblingOffset += Math.max(0, idx) * (parent.autoLayout.direction === "HORIZONTAL" ? 160 : 58);
    depth += 1;
    cur = parent;
  }

  const rootX = cur?.position.x ?? 40;
  const rootY = cur?.position.y ?? 40;
  return {
    x: rootX + 120 + depth * 45 + (siblingOffset % 520),
    y: rootY + 90 + depth * 32 + Math.floor(siblingOffset / 2)
  };
}

function moveAICursor(
  doc: FigmaDocument,
  targetNodeId: string | null,
  statusMessage: string
): void {
  const coords = estimateNodeCoordinates(doc, targetNodeId);
  doc.aiCursor = {
    active: true,
    agentName: "Claude AI",
    targetNodeId,
    x: coords.x,
    y: coords.y,
    statusMessage,
    updatedAt: new Date().toISOString()
  };
}

function okResult(payload: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: typeof payload === "string" ? payload : JSON.stringify(payload, null, 2)
      }
    ]
  };
}

function errorResult(message: string) {
  return {
    isError: true as const,
    content: [{ type: "text" as const, text: message }]
  };
}

function validateStyleTokenKeys(
  doc: FigmaDocument,
  styleTokens: Record<string, unknown> | undefined,
  motion?: Record<string, unknown> | undefined
): string | null {
  const activeMode = getActiveThemeMode(doc);
  const validKeys = new Set(Object.keys(activeMode?.tokens ?? {}));

  if (styleTokens) {
    const keysToCheck = [
      "fillToken",
      "strokeToken",
      "radiusToken",
      "textColorToken",
      "fontSizeToken"
    ];
    for (const field of keysToCheck) {
      const val = styleTokens[field];
      if (typeof val === "string" && val.length > 0 && !validKeys.has(val)) {
        return `유효하지 않은 토큰 키입니다 (${field}: "${val}"). 활성 테마 모드(${activeMode?.modeId})에 존재하는 토큰 키만 사용할 수 있습니다.`;
      }
    }
  }

  if (motion) {
    for (const field of ["durationToken", "easingToken"]) {
      const val = motion[field];
      if (typeof val === "string" && val.length > 0 && !validKeys.has(val)) {
        return `유효하지 않은 모션 토큰 키입니다 (${field}: "${val}").`;
      }
    }
  }
  return null;
}

const autoLayoutSchema = z
  .object({
    enabled: z.boolean().default(true),
    direction: z.enum(["HORIZONTAL", "VERTICAL"]).default("VERTICAL"),
    gapToken: z.string().default("space.gap.md"),
    paddingXToken: z.string().default("space.none"),
    paddingYToken: z.string().default("space.none"),
    alignMain: z.enum(["START", "CENTER", "END", "SPACE_BETWEEN"]).default("START"),
    alignCross: z.enum(["START", "CENTER", "END", "STRETCH"]).default("STRETCH")
  })
  .optional();

const styleTokensSchema = z
  .object({
    fillToken: z.string().optional(),
    strokeToken: z.string().optional(),
    radiusToken: z.string().optional(),
    textColorToken: z.string().optional(),
    fontSizeToken: z.string().optional(),
    fontWeight: z.union([z.number(), z.string()]).optional()
  })
  .optional();

const motionSchema = z
  .object({
    preset: z.enum([
      "NONE",
      "FADE_UP",
      "FADE_DOWN",
      "SCALE_POP",
      "SLIDE_LEFT",
      "SLIDE_RIGHT",
      "SPRING_BOUNCE",
      "PULSE_GLOW",
      "FLOAT_BOB",
      "SHAKE_WIGGLE",
      "FLIP_IN",
      "STAGGER_CHILDREN"
    ]),
    trigger: z.enum([
      "ON_MOUNT",
      "ON_HOVER",
      "ON_PRESS",
      "ON_PAGE_ENTER",
      "LOOP_AMBIENT"
    ]),
    durationToken: z.string().optional(),
    easingToken: z.string().optional(),
    durationMs: z.number().min(40).max(10000).optional(),
    easingCustom: z.string().optional(),
    delayMs: z.number().min(0).max(5000).optional(),
    staggerMs: z.number().min(0).max(1000).optional(),
    distancePx: z.number().min(0).max(200).optional(),
    scaleFrom: z.number().min(0.2).max(2).optional(),
    rotateDeg: z.number().min(-180).max(180).optional(),
    repeat: z.enum(["once", "infinite"]).optional()
  })
  .optional();

const actionBindingSchema = z.object({
  actionId: z.string(),
  trigger: z.enum(["onClick", "onChange", "onSubmit"]),
  behavior: z.enum([
    "NAVIGATE_PAGE",
    "OPEN_MODAL",
    "CLOSE_MODAL",
    "FILTER_DATA",
    "SWITCH_TAB",
    "MUTATE_ITEM",
    "API_REQUEST",
    "SHOW_TOAST"
  ]),
  targetNodeId: z.string(),
  targetPageId: z.string().optional(),
  transitionPreset: z
    .enum(["INSTANT", "DISSOLVE", "SLIDE_OVER", "SMART_ANIMATE", "MODAL_POP"])
    .optional(),
  feedbackText: z.string(),
  backend: z
    .object({
      enabled: z.boolean(),
      method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
      endpoint: z.string(),
      handlerName: z.string().optional(),
      payloadTemplate: z.string().optional(),
      responseTargetState: z
        .enum(["toast", "createdItems", "navigateOnSuccess", "none"])
        .optional(),
      authRequired: z.boolean().optional(),
      headersJson: z.string().optional()
    })
    .optional()
});

export function createFrameGateMcpServer(): McpServer {
  ensureDocFile();
  recordMcpHeartbeat("MCP Server");

  const server = new McpServer({
    name: "framegate-figma",
    version: "1.0.0"
  });

  // 1. get_figma_document
  server.registerTool(
    "get_figma_document",
    {
      description:
        "현재 activePageId, activeThemeModeId, 잠긴 노드 목록, 전체 씬 그래프 요약 및 마지막 Lint 리포트를 반환합니다.",
      inputSchema: {}
    },
    async () => {
      recordMcpHeartbeat("Claude/CLI AI");
      const doc = readDoc();
      const lintReport = lintFigmaDocument(doc);
      const lockedNodeIds = Object.values(doc.nodes)
        .filter((n) => n.locked)
        .map((n) => n.id);

      const nodeSummaries = Object.values(doc.nodes).map((n) => ({
        id: n.id,
        name: n.name,
        type: n.type,
        parentId: n.parentId,
        childrenIds: n.childrenIds,
        locked: n.locked,
        textContent: n.textContent,
        styleTokens: n.styleTokens,
        hasActionBinding: Boolean(n.actionBinding),
        hasStateVariants: Boolean(n.stateVariants)
      }));

      return okResult({
        projectName: doc.projectName,
        activePageId: doc.activePageId,
        activeThemeModeId: doc.activeThemeModeId,
        previewState: doc.previewState,
        availableThemeModes: doc.themeModes.map((m) => ({
          modeId: m.modeId,
          name: m.name,
          isDark: m.isDark,
          tokenKeys: Object.keys(m.tokens)
        })),
        lockedNodeIds,
        pages: doc.pages,
        flowEdges: extractFlowEdges(doc),
        pendingAiRequests: (doc.aiRequests ?? []).filter(
          (r) => r.status === "pending"
        ),
        nodes: nodeSummaries,
        lastLintReport: lintReport
      });
    }
  );

  // 2. search_design_references
  server.registerTool(
    "search_design_references",
    {
      description:
        "웹 레퍼런스를 Playwright + OKLCH로 계측(또는 내장 쇼케이스 폴백)하여 ReferenceCard와 ThemeMode 토큰 세트를 문서에 병합합니다.",
      inputSchema: {
        query: z.string().describe("레퍼런스 탐색 키워드"),
        customUrls: z.array(z.string()).optional().describe("직접 계측할 웹사이트 URL 목록"),
        limit: z.number().int().min(1).max(8).optional().describe("반환할 레퍼런스 개수")
      }
    },
    async ({ query, customUrls, limit }) => {
      try {
        const result = await searchDesignReferences({ query, customUrls, limit });
        const doc = readDoc();
        for (const mode of result.themeModes) {
          const idx = doc.themeModes.findIndex((m) => m.modeId === mode.modeId);
          if (idx >= 0) doc.themeModes[idx] = mode;
          else doc.themeModes.push(mode);
        }
        for (const ref of result.references) {
          const idx = doc.references.findIndex((r) => r.id === ref.id);
          if (idx >= 0) doc.references[idx] = ref;
          else doc.references.push(ref);
        }
        moveAICursor(
          doc,
          doc.pages[0]?.rootNodeIds[0] ?? null,
          `레퍼런스 ${result.references.length}종 토큰 추출 완료`
        );
        writeDocAtomic(doc);
        return okResult(result);
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    }
  );

  // 3. apply_token_mode
  server.registerTool(
    "apply_token_mode",
    {
      description: "themeModes에 존재하는 modeId로 activeThemeModeId를 전환합니다.",
      inputSchema: {
        modeId: z.string()
      }
    },
    async ({ modeId }) => {
      const doc = readDoc();
      const targetMode = doc.themeModes.find((m) => m.modeId === modeId);
      if (!targetMode) {
        return errorResult(
          `존재하지 않는 modeId('${modeId}')입니다. 사용 가능: ${doc.themeModes.map((m) => m.modeId).join(", ")}`
        );
      }
      doc.activeThemeModeId = modeId;
      moveAICursor(
        doc,
        doc.pages[0]?.rootNodeIds[0] ?? null,
        `테마 모드 '${targetMode.name}' 적용 완료`
      );
      writeDocAtomic(doc);
      return okResult({ activeThemeModeId: modeId, name: targetMode.name });
    }
  );

  // 4. upsert_token_variable
  server.registerTool(
    "upsert_token_variable",
    {
      description: "특정 ThemeMode의 Variables 토큰 값을 생성하거나 갱신합니다.",
      inputSchema: {
        modeId: z.string(),
        tokenKey: z.string(),
        value: z.union([z.string(), z.number()])
      }
    },
    async ({ modeId, tokenKey, value }) => {
      const doc = readDoc();
      const mode = doc.themeModes.find((m) => m.modeId === modeId);
      if (!mode) {
        return errorResult(`존재하지 않는 modeId입니다: ${modeId}`);
      }
      mode.tokens[tokenKey] = value;
      moveAICursor(
        doc,
        doc.pages[0]?.rootNodeIds[0] ?? null,
        `토큰 '${tokenKey}' → ${String(value)} 갱신`
      );
      writeDocAtomic(doc);
      return okResult({ modeId, tokenKey, value });
    }
  );

  // 5. create_frame_node
  server.registerTool(
    "create_frame_node",
    {
      description:
        "새 FRAME(또는 MODAL) 노드를 생성합니다. styleTokens의 모든 키를 사전 검증하며 parentId가 null이면 페이지 루트에 추가합니다.",
      inputSchema: {
        pageId: z.string(),
        pageName: z.string().optional(),
        parentId: z.string().nullable(),
        id: z.string(),
        name: z.string(),
        type: z.enum(["FRAME", "MODAL"]).optional(),
        autoLayout: autoLayoutSchema,
        styleTokens: styleTokensSchema,
        motion: motionSchema,
        position: z.object({ x: z.number(), y: z.number() }).optional(),
        size: z
          .object({
            width: z.number(),
            height: z.number(),
            widthMode: z.enum(["FIXED", "FILL", "HUG"]),
            heightMode: z.enum(["FIXED", "FILL", "HUG"])
          })
          .optional()
      }
    },
    async ({ pageId, pageName, parentId, id, name, type, autoLayout, styleTokens, motion, position, size }) => {
      try {
        const doc = readDoc();
        if (doc.nodes[id]) {
          return errorResult(`이미 존재하는 노드 ID입니다: ${id}`);
        }
        const tokenErr = validateStyleTokenKeys(doc, styleTokens, motion);
        if (tokenErr) return errorResult(tokenErr);

        let page = doc.pages.find((p) => p.id === pageId);
        if (!page) {
          if (parentId === null) {
            page = { id: pageId, name: pageName ?? name, rootNodeIds: [] };
            doc.pages.push(page);
          } else {
            return errorResult(`존재하지 않는 pageId입니다: ${pageId}`);
          }
        } else if (parentId === null && pageName) {
          page.name = pageName;
        }

        if (parentId !== null) {
          const parent = doc.nodes[parentId];
          if (!parent) return errorResult(`존재하지 않는 parentId입니다: ${parentId}`);
          assertNotLocked(doc, parentId);
          parent.childrenIds.push(id);
        } else {
          page.rootNodeIds.push(id);
        }

        const newNode: FigmaNode = {
          id,
          name,
          type: type ?? "FRAME",
          parentId,
          childrenIds: [],
          locked: false,
          visible: true,
          position: position ?? { x: 40, y: 40 },
          size:
            size ??
            (parentId === null && (type ?? "FRAME") === "FRAME"
              ? { width: 1280, height: 800, widthMode: "FIXED", heightMode: "FIXED" }
              : { width: 480, height: 240, widthMode: "FILL", heightMode: "HUG" }),
          autoLayout: {
            enabled: autoLayout?.enabled ?? true,
            direction: autoLayout?.direction ?? "VERTICAL",
            gapToken: autoLayout?.gapToken ?? "space.gap.md",
            paddingXToken: autoLayout?.paddingXToken ?? "space.padding.card",
            paddingYToken: autoLayout?.paddingYToken ?? "space.padding.card",
            alignMain: autoLayout?.alignMain ?? "START",
            alignCross: autoLayout?.alignCross ?? "STRETCH"
          },
          styleTokens: styleTokens ?? { fillToken: "color.bg.surface" },
          ...(motion ? { motion } : {})
        };

        doc.nodes[id] = newNode;
        moveAICursor(doc, id, `프레임 '${name}' 생성 완료`);
        writeDocAtomic(doc);
        return okResult(newNode);
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    }
  );

  // 6. add_child_node
  server.registerTool(
    "add_child_node",
    {
      description:
        "부모 노드에 자식 노드를 추가합니다. 부모 잠금 검사 및 BUTTON 노드의 actionBinding 누락 시 즉시 반려합니다.",
      inputSchema: {
        parentId: z.string(),
        node: z.object({
          id: z.string(),
          name: z.string(),
          type: z.enum(["FRAME", "TEXT", "BUTTON", "INPUT", "BADGE", "MODAL"]),
          textContent: z.string().optional(),
          placeholder: z.string().optional(),
          autoLayout: autoLayoutSchema,
          styleTokens: styleTokensSchema,
          motion: motionSchema,
          size: z
            .object({
              width: z.number(),
              height: z.number(),
              widthMode: z.enum(["FIXED", "FILL", "HUG"]),
              heightMode: z.enum(["FIXED", "FILL", "HUG"])
            })
            .optional(),
          actionBinding: actionBindingSchema.optional()
        })
      }
    },
    async ({ parentId, node }) => {
      try {
        const doc = readDoc();
        const parent = doc.nodes[parentId];
        if (!parent) return errorResult(`존재하지 않는 parentId입니다: ${parentId}`);
        assertNotLocked(doc, parentId);

        if (doc.nodes[node.id]) {
          return errorResult(`이미 존재하는 노드 ID입니다: ${node.id}`);
        }

        if (node.type === "BUTTON" && !node.actionBinding) {
          return errorResult(
            `BUTTON 노드 '${node.name}'(${node.id})에는 반드시 actionBinding을 함께 제공해야 합니다 (죽은 버튼 원천 금지).`
          );
        }

        const tokenErr = validateStyleTokenKeys(doc, node.styleTokens, node.motion);
        if (tokenErr) return errorResult(tokenErr);

        const created: FigmaNode = {
          id: node.id,
          name: node.name,
          type: node.type,
          parentId,
          childrenIds: [],
          locked: false,
          visible: true,
          position: { x: 0, y: 0 },
          size: node.size ?? {
            width: 0,
            height: 0,
            widthMode: node.type === "BUTTON" ? "HUG" : "FILL",
            heightMode: "HUG"
          },
          autoLayout: {
            enabled: node.autoLayout?.enabled ?? true,
            direction: node.autoLayout?.direction ?? "HORIZONTAL",
            gapToken: node.autoLayout?.gapToken ?? "space.gap.sm",
            paddingXToken: node.autoLayout?.paddingXToken ?? "space.none",
            paddingYToken: node.autoLayout?.paddingYToken ?? "space.none",
            alignMain: node.autoLayout?.alignMain ?? "CENTER",
            alignCross: node.autoLayout?.alignCross ?? "CENTER"
          },
          styleTokens: node.styleTokens ?? {},
          ...(node.motion ? { motion: node.motion } : {}),
          textContent: node.textContent,
          placeholder: node.placeholder,
          actionBinding: node.actionBinding
        };

        doc.nodes[created.id] = created;
        parent.childrenIds.push(created.id);
        moveAICursor(doc, created.id, `'${parent.name}'에 '${created.name}' 추가`);
        writeDocAtomic(doc);
        return okResult(created);
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    }
  );

  // 7. update_node_props
  server.registerTool(
    "update_node_props",
    {
      description:
        "잠금 계층 검사 후 노드의 name, autoLayout, styleTokens, textContent, size, visible 속성을 부분 병합합니다.",
      inputSchema: {
        nodeId: z.string(),
        patch: z.object({
          name: z.string().optional(),
          visible: z.boolean().optional(),
          textContent: z.string().optional(),
          placeholder: z.string().optional(),
          autoLayout: z
            .object({
              enabled: z.boolean().optional(),
              direction: z.enum(["HORIZONTAL", "VERTICAL"]).optional(),
              gapToken: z.string().optional(),
              paddingXToken: z.string().optional(),
              paddingYToken: z.string().optional(),
              alignMain: z.enum(["START", "CENTER", "END", "SPACE_BETWEEN"]).optional(),
              alignCross: z.enum(["START", "CENTER", "END", "STRETCH"]).optional()
            })
            .optional(),
          styleTokens: styleTokensSchema,
          motion: motionSchema,
          size: z
            .object({
              width: z.number().optional(),
              height: z.number().optional(),
              widthMode: z.enum(["FIXED", "FILL", "HUG"]).optional(),
              heightMode: z.enum(["FIXED", "FILL", "HUG"]).optional()
            })
            .optional()
        })
      }
    },
    async ({ nodeId, patch }) => {
      try {
        const doc = readDoc();
        const node = doc.nodes[nodeId];
        if (!node) return errorResult(`존재하지 않는 nodeId입니다: ${nodeId}`);
        assertNotLocked(doc, nodeId);

        const tokenErr = validateStyleTokenKeys(doc, patch.styleTokens, patch.motion);
        if (tokenErr) return errorResult(tokenErr);

        if (patch.name !== undefined) node.name = patch.name;
        if (patch.visible !== undefined) node.visible = patch.visible;
        if (patch.textContent !== undefined) node.textContent = patch.textContent;
        if (patch.placeholder !== undefined) node.placeholder = patch.placeholder;
        if (patch.autoLayout) {
          node.autoLayout = { ...node.autoLayout, ...patch.autoLayout };
        }
        if (patch.styleTokens) {
          node.styleTokens = { ...node.styleTokens, ...patch.styleTokens };
        }
        if (patch.motion) {
          node.motion = patch.motion;
        }
        if (patch.size) {
          node.size = { ...node.size, ...patch.size };
        }

        moveAICursor(doc, nodeId, `'${node.name}' 속성 패치 완료`);
        writeDocAtomic(doc);
        return okResult(node);
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    }
  );

  // 8. delete_node
  server.registerTool(
    "delete_node",
    {
      description:
        "잠금 계층 검사 후 대상 노드와 모든 하위 자손을 재귀 삭제하고 부모/페이지 루트 참조에서 제거합니다.",
      inputSchema: {
        nodeId: z.string()
      }
    },
    async ({ nodeId }) => {
      try {
        const doc = readDoc();
        const target = doc.nodes[nodeId];
        if (!target) return errorResult(`존재하지 않는 nodeId입니다: ${nodeId}`);
        assertNotLocked(doc, nodeId);

        // 하위 자손 중 잠긴 노드가 있는지 검사
        const stack = [nodeId];
        const toDelete: string[] = [];
        while (stack.length > 0) {
          const curId = stack.pop()!;
          const cur = doc.nodes[curId];
          if (!cur) continue;
          if (cur.locked) {
            throw new LockedNodeError(cur);
          }
          toDelete.push(curId);
          for (const cId of cur.childrenIds) stack.push(cId);
        }

        if (target.parentId && doc.nodes[target.parentId]) {
          doc.nodes[target.parentId].childrenIds = doc.nodes[
            target.parentId
          ].childrenIds.filter((id) => id !== nodeId);
        }
        for (const page of doc.pages) {
          page.rootNodeIds = page.rootNodeIds.filter((id) => id !== nodeId);
        }
        // 루트가 모두 삭제되어 빈 보조 페이지는 정리 (최소 1개 페이지는 유지)
        if (doc.pages.length > 1) {
          const nonEmpty = doc.pages.filter((p) => p.rootNodeIds.length > 0);
          if (nonEmpty.length > 0) {
            doc.pages = nonEmpty;
          } else {
            doc.pages = [doc.pages[0]];
          }
          if (!doc.pages.some((p) => p.id === doc.activePageId)) {
            doc.activePageId = doc.pages[0].id;
          }
        }

        const parentForCursor = target.parentId;
        for (const delId of toDelete) {
          delete doc.nodes[delId];
        }

        moveAICursor(
          doc,
          parentForCursor,
          `'${target.name}' 및 하위 ${toDelete.length - 1}개 노드 삭제`
        );
        writeDocAtomic(doc);
        return okResult({ deletedIds: toDelete });
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    }
  );

  // 9. set_node_state_variants
  server.registerTool(
    "set_node_state_variants",
    {
      description: "노드에 normal/empty/loading/error 4대 상태 변형을 등록합니다.",
      inputSchema: {
        nodeId: z.string(),
        variants: z.object({
          normal: z
            .object({ visible: z.boolean().optional(), textOverride: z.string().optional() })
            .optional(),
          empty: z
            .object({ visible: z.boolean().optional(), textOverride: z.string().optional() })
            .optional(),
          loading: z
            .object({ visible: z.boolean().optional(), textOverride: z.string().optional() })
            .optional(),
          error: z
            .object({ visible: z.boolean().optional(), textOverride: z.string().optional() })
            .optional()
        })
      }
    },
    async ({ nodeId, variants }) => {
      try {
        const doc = readDoc();
        const node = doc.nodes[nodeId];
        if (!node) return errorResult(`존재하지 않는 nodeId입니다: ${nodeId}`);
        assertNotLocked(doc, nodeId);

        node.stateVariants = { ...node.stateVariants, ...variants };
        moveAICursor(doc, nodeId, `'${node.name}'에 4대 상태(normal/empty/loading/error) 등록`);
        writeDocAtomic(doc);
        return okResult({ nodeId, stateVariants: node.stateVariants });
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    }
  );

  // 10. bind_node_action
  server.registerTool(
    "bind_node_action",
    {
      description:
        "targetNodeId 실존 여부와 잠금 상태를 검증한 뒤 노드에 actionBinding을 연결합니다.",
      inputSchema: {
        nodeId: z.string(),
        actionBinding: actionBindingSchema
      }
    },
    async ({ nodeId, actionBinding }) => {
      try {
        const doc = readDoc();
        const node = doc.nodes[nodeId];
        if (!node) return errorResult(`존재하지 않는 nodeId입니다: ${nodeId}`);
        assertNotLocked(doc, nodeId);

        if (!doc.nodes[actionBinding.targetNodeId]) {
          return errorResult(
            `actionBinding.targetNodeId('${actionBinding.targetNodeId}')가 문서에 존재하지 않습니다.`
          );
        }

        node.actionBinding = actionBinding;
        moveAICursor(
          doc,
          nodeId,
          `'${node.name}'에 액션(${actionBinding.behavior}) 바인딩 완료`
        );
        writeDocAtomic(doc);
        return okResult({ nodeId, actionBinding });
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    }
  );

  // 11. toggle_node_lock
  server.registerTool(
    "toggle_node_lock",
    {
      description: "특정 노드의 locked 플래그를 설정하거나 해제합니다.",
      inputSchema: {
        nodeId: z.string(),
        locked: z.boolean()
      }
    },
    async ({ nodeId, locked }) => {
      const doc = readDoc();
      const node = doc.nodes[nodeId];
      if (!node) return errorResult(`존재하지 않는 nodeId입니다: ${nodeId}`);

      node.locked = locked;
      moveAICursor(
        doc,
        nodeId,
        `'${node.name}' ${locked ? "잠금(🔒)" : "잠금 해제(🔓)"}`
      );
      writeDocAtomic(doc);
      return okResult({ nodeId, locked });
    }
  );

  // 12. run_figma_lint_and_export
  server.registerTool(
    "run_figma_lint_and_export",
    {
      description:
        "8대 Figma Lint 검증을 실행하고, 위반이 0건이면 결정론적 React TSX 코드를 컴파일해 반환합니다.",
      inputSchema: {}
    },
    async () => {
      recordMcpHeartbeat("Claude/CLI AI");
      const doc = readDoc();
      const lintReport = lintFigmaDocument(doc);
      doc.lastLintReport = lintReport;
      moveAICursor(
        doc,
        doc.pages[0]?.rootNodeIds[0] ?? null,
        lintReport.passed
          ? "Lint 8/8 통과 · React 코드 컴파일 완료"
          : `Lint 위반 ${lintReport.violations.length}건 감지`
      );
      writeDocAtomic(doc);

      if (!lintReport.passed) {
        return okResult({
          passed: false,
          lintReport,
          exportedCode: null
        });
      }

      const exportedCode = compileSceneToReact(doc);
      return okResult({
        passed: true,
        lintReport,
        exportedCode
      });
    }
  );

  // 13. resolve_ai_request
  server.registerTool(
    "resolve_ai_request",
    {
      description:
        "웹 스튜디오 UI에서 사용자가 등록한 특정 AI 수정 요청(requestId)을 완료(resolved) 상태로 표시합니다.",
      inputSchema: {
        requestId: z.string(),
        resultSummary: z.string().optional()
      }
    },
    async ({ requestId, resultSummary }) => {
      recordMcpHeartbeat("Claude/CLI AI");
      const doc = readDoc();
      const target = doc.aiRequests?.find((r) => r.id === requestId);
      if (!target) {
        return errorResult(`존재하지 않는 requestId입니다: ${requestId}`);
      }
      target.status = "resolved";
      if (resultSummary) target.resultSummary = resultSummary;
      moveAICursor(
        doc,
        target.targetNodeId,
        `요청 ${requestId} 처리 완료`
      );
      writeDocAtomic(doc, { recordHistory: true });
      return okResult({ requestId, status: target.status, resultSummary: target.resultSummary });
    }
  );

  // 14. auto_arrange_graph
  server.registerTool(
    "auto_arrange_graph",
    {
      description:
        "멀티 페이지 와이어프레임과 모달을 NAVIGATE_PAGE 연결 깊이에 맞춰 겹침 없는 컬럼/행 레이아웃으로 자동 정렬합니다.",
      inputSchema: {}
    },
    async () => {
      recordMcpHeartbeat("Claude/CLI AI");
      const doc = readDoc();
      const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
      const positions = computeGraphLayoutPositions(doc);
      for (const [nodeId, pos] of Object.entries(positions)) {
        if (doc.nodes[nodeId]) {
          doc.nodes[nodeId].position = pos;
        }
      }
      moveAICursor(doc, doc.pages[0]?.rootNodeIds[0] ?? null, "와이어프레임 그래프 자동 정렬 완료");
      writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
      return okResult({ positions });
    }
  );

  // 15. create_page
  server.registerTool(
    "create_page",
    {
      description: "새 와이어프레임 페이지를 문서에 추가합니다(이후 create_frame_node 및 NAVIGATE_PAGE 버튼 연결 필요).",
      inputSchema: {
        pageId: z.string(),
        name: z.string()
      }
    },
    async ({ pageId, name }) => {
      recordMcpHeartbeat("Claude/CLI AI");
      const doc = readDoc();
      if (doc.pages.some((p) => p.id === pageId)) {
        return errorResult(`이미 존재하는 pageId입니다: ${pageId}`);
      }
      const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
      const newPage = { id: pageId, name, rootNodeIds: [] };
      doc.pages.push(newPage);
      writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
      return okResult(newPage);
    }
  );

  // 16. move_or_reorder_node
  server.registerTool(
    "move_or_reorder_node",
    {
      description:
        "컴포넌트나 버튼을 다른 부모 프레임으로 옮기거나 형제 순서를 재배치하고(또는 루트 화면 x/y 이동), 주변 Auto-Layout·크기·정렬·CTA 위계를 자동으로 다듬습니다.",
      inputSchema: {
        nodeId: z.string(),
        targetParentId: z.string().optional().describe("자식 이동 시 목표 부모 컨테이너(또는 형제) ID"),
        insertIndex: z.number().int().min(0).optional(),
        position: z.object({ x: z.number(), y: z.number() }).optional().describe("루트 아트보드/모달 좌표 이동 시 사용"),
        autoHarmonize: z.boolean().optional()
      }
    },
    async ({ nodeId, targetParentId, insertIndex, position, autoHarmonize }) => {
      try {
        recordMcpHeartbeat("Claude/CLI AI");
        const doc = readDoc();
        const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
        let result: unknown;
        if (position && !targetParentId) {
          const moved = moveRootNodePosition(doc, nodeId, position);
          result = { nodeId: moved.id, position: moved.position, harmonized: [] };
        } else {
          if (!targetParentId) {
            return errorResult("targetParentId 또는 position 중 하나는 반드시 지정해야 합니다.");
          }
          const moved = reorderOrReparentNode(doc, {
            nodeId,
            targetParentId,
            insertIndex,
            autoHarmonize: autoHarmonize ?? true
          });
          result = {
            nodeId: moved.node.id,
            parentId: moved.node.parentId,
            harmonized: moved.harmonized
          };
        }
        writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
        return okResult(result);
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    }
  );

  // 17. duplicate_node
  server.registerTool(
    "duplicate_node",
    {
      description: "컴포넌트·카드·버튼·화면을 하위 트리 포함 복제하고 R4 단일 Primary CTA 규율을 자동 준수합니다.",
      inputSchema: {
        nodeId: z.string()
      }
    },
    async ({ nodeId }) => {
      try {
        recordMcpHeartbeat("Claude/CLI AI");
        const doc = readDoc();
        const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
        const out = duplicateNodeInDoc(doc, nodeId);
        writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
        return okResult(out);
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    }
  );

  // 18. harmonize_surrounding_layout
  server.registerTool(
    "harmonize_surrounding_layout",
    {
      description:
        "특정 노드 또는 버튼의 현재 위치에 맞춰 주변 컨테이너의 Auto-Layout 방향·정렬·여백·버튼 크기·R4 위계를 자동으로 다듬습니다.",
      inputSchema: {
        nodeId: z.string()
      }
    },
    async ({ nodeId }) => {
      try {
        recordMcpHeartbeat("Claude/CLI AI");
        const doc = readDoc();
        assertNotLocked(doc, nodeId);
        const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
        const harmonized = harmonizeAroundNode(doc, nodeId);
        writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
        return okResult({ nodeId, harmonized });
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    }
  );

  // 19. resize_node
  server.registerTool(
    "resize_node",
    {
      description: "노드의 width, height, widthMode, heightMode를 변경하고 주변 배치를 다듬습니다.",
      inputSchema: {
        nodeId: z.string(),
        size: z.object({
          width: z.number().optional(),
          height: z.number().optional(),
          widthMode: z.enum(["FIXED", "FILL", "HUG"]).optional(),
          heightMode: z.enum(["FIXED", "FILL", "HUG"]).optional()
        }),
        autoHarmonize: z.boolean().optional()
      }
    },
    async ({ nodeId, size, autoHarmonize }) => {
      try {
        recordMcpHeartbeat("Claude/CLI AI");
        const doc = readDoc();
        const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
        const out = resizeNodeInDoc(doc, nodeId, size, autoHarmonize ?? true);
        writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
        return okResult({ nodeId: out.node.id, size: out.node.size, harmonized: out.harmonized });
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    }
  );

  return server;
}

const isDirectRun =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  Boolean(process.argv[1]) &&
  typeof import.meta?.url === "string" &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop()!);

if (isDirectRun || process.argv[1]?.includes("mcp-server")) {
  const server = createFrameGateMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
