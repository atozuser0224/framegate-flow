import {
  findNodeRootPageId,
  getActiveThemeMode,
  resolveTokenValue,
  type ActionBinding,
  type AlignCross,
  type AlignMain,
  type FigmaDocument,
  type FigmaNode,
  type NodeMotionConfig,
  type ThemeMode
} from "./figma-schema.js";
import {
  MOTION_KEYFRAMES_CSS,
  resolveNodeMotionProps
} from "./motion-styles.js";

export interface CompileSceneOptions {
  includePreviewBar?: boolean;
  styleFormat?: "inline" | "tailwind";
}

function mapAlignMain(align: AlignMain): string {
  switch (align) {
    case "CENTER":
      return "center";
    case "END":
      return "flex-end";
    case "SPACE_BETWEEN":
      return "space-between";
    case "START":
    default:
      return "flex-start";
  }
}

function mapAlignCross(align: AlignCross): string {
  switch (align) {
    case "CENTER":
      return "center";
    case "END":
      return "flex-end";
    case "STRETCH":
      return "stretch";
    case "START":
    default:
      return "flex-start";
  }
}

function resolveColor(
  mode: ThemeMode | undefined,
  tokenKey: string | undefined,
  fallback?: string
): string | undefined {
  const val = resolveTokenValue(mode, tokenKey);
  if (typeof val === "string") return val;
  return fallback;
}

function resolveNumber(
  mode: ThemeMode | undefined,
  tokenKey: string | undefined,
  fallback = 0
): number {
  const val = resolveTokenValue(mode, tokenKey);
  if (typeof val === "number") return val;
  if (typeof val === "string") {
    const parsed = parseFloat(val);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return fallback;
}

function buildNodeStyleObject(
  node: FigmaNode,
  mode: ThemeMode | undefined,
  parentDirection: "HORIZONTAL" | "VERTICAL" = "VERTICAL"
): Record<string, string | number> {
  const style: Record<string, string | number> = {};

  const isSurfaceContainer =
    node.styleTokens.fillToken === "color.bg.surface" &&
    (node.type === "FRAME" || node.type === "MODAL" || node.type === "INPUT");
  const glassFill = resolveColor(mode, "surface.glassFill");
  const canvasGradient = resolveColor(mode, "surface.canvasGradient");
  const backdropBlur = resolveNumber(mode, "surface.backdropBlur", 0);
  const surfaceShadow = resolveColor(mode, "surface.shadow");
  const buttonShadow = resolveColor(mode, "surface.buttonShadow");
  const strokeWidth = resolveNumber(mode, "surface.strokeWidth", 1);

  const borderColor = resolveColor(mode, node.styleTokens.strokeToken);
  const isLayoutWrapper =
    node.parentId !== null &&
    node.type === "FRAME" &&
    !borderColor &&
    (node.styleTokens.radiusToken === "radius.none" || !node.styleTokens.radiusToken);

  const isTransparentLayoutWrapper =
    isLayoutWrapper ||
    (node.parentId !== null &&
      node.type === "FRAME" &&
      !borderColor &&
      node.styleTokens.fillToken === "color.bg.canvas" &&
      Boolean(canvasGradient));

  const bg = isTransparentLayoutWrapper
    ? undefined
    : glassFill && isSurfaceContainer
      ? glassFill
      : resolveColor(mode, node.styleTokens.fillToken);
  if (bg) style.backgroundColor = bg;
  if (node.parentId === null && node.type !== "MODAL" && canvasGradient) {
    style.background = canvasGradient;
  }
  const effectiveStrokeW =
    !isTransparentLayoutWrapper &&
    borderColor &&
    (strokeWidth > 0 || node.type === "INPUT" || node.type === "BUTTON" || node.type === "BADGE")
      ? Math.max(1, strokeWidth)
      : 0;
  if (!isTransparentLayoutWrapper && borderColor && effectiveStrokeW > 0) {
    style.borderWidth = effectiveStrokeW;
    style.borderStyle = "solid";
    style.borderColor = borderColor;
  }

  if (backdropBlur > 0 && isSurfaceContainer && !isTransparentLayoutWrapper) {
    style.backdropFilter = `blur(${backdropBlur}px) saturate(165%)`;
  }
  if (isTransparentLayoutWrapper) {
    // No outer shadow on layout wrappers
  } else if (node.type === "BUTTON" && buttonShadow && buttonShadow !== "none") {
    style.boxShadow = buttonShadow;
  } else if ((isSurfaceContainer || node.type === "MODAL") && surfaceShadow && surfaceShadow !== "none") {
    style.boxShadow = surfaceShadow;
  }

  if (node.styleTokens.radiusToken) {
    style.borderRadius = resolveNumber(mode, node.styleTokens.radiusToken, 0);
  }

  const textColor = resolveColor(mode, node.styleTokens.textColorToken);
  if (textColor) style.color = textColor;

  if (node.styleTokens.fontSizeToken) {
    const fs = resolveNumber(mode, node.styleTokens.fontSizeToken, 14);
    style.fontSize = fs;
    if (fs >= 20) style.letterSpacing = "-0.025em";
  }

  if (node.styleTokens.fontWeight !== undefined) {
    style.fontWeight = node.styleTokens.fontWeight;
  }

  if (node.type !== "TEXT") {
    if (node.size.widthMode === "FIXED" && node.size.width > 0) {
      style.width = node.size.width;
      style.flexShrink = 0;
    } else if (node.size.widthMode === "FILL" && node.parentId !== null) {
      if (parentDirection === "HORIZONTAL") {
        style.flex = 1;
        style.minWidth = 0;
      } else {
        style.width = "100%";
      }
    }

    if (node.size.heightMode === "FIXED" && node.size.height > 0) {
      style.height = node.size.height;
    } else if (node.size.heightMode === "FILL" && node.parentId !== null) {
      if (parentDirection === "VERTICAL") {
        style.flex = 1;
        style.minHeight = 0;
      } else {
        style.alignSelf = "stretch";
      }
    }
  }

  if (node.autoLayout.enabled && node.type !== "TEXT") {
    style.display = "flex";
    style.flexDirection =
      node.autoLayout.direction === "HORIZONTAL" ? "row" : "column";
    style.gap = resolveNumber(mode, node.autoLayout.gapToken, 0);
    const padX = resolveNumber(mode, node.autoLayout.paddingXToken, 0);
    const padY = resolveNumber(mode, node.autoLayout.paddingYToken, 0);
    if (padX > 0 || padY > 0) {
      style.padding = `${padY}px ${padX}px`;
    }
    style.justifyContent = mapAlignMain(node.autoLayout.alignMain);
    style.alignItems = mapAlignCross(node.autoLayout.alignCross);
  }

  return style;
}

function collectNodeSearchText(
  doc: FigmaDocument,
  nodeId: string,
  seen = new Set<string>()
): string {
  if (seen.has(nodeId)) return "";
  seen.add(nodeId);
  const n = doc.nodes[nodeId];
  if (!n) return "";
  const parts = [n.name, n.textContent ?? "", n.placeholder ?? ""];
  for (const cid of n.childrenIds) {
    parts.push(collectNodeSearchText(doc, cid, seen));
  }
  return parts.join(" ").toLowerCase();
}

function isFilterableRowNode(node: FigmaNode): boolean {
  return (
    node.type === "FRAME" &&
    /(?:row|rule_row|deal_row|item_row)/i.test(node.id)
  );
}

function extractFilterKeyword(node: FigmaNode): string {
  const txt = (node.textContent ?? node.name).trim();
  const prod = txt.match(/production|staging|prod|p1|p2|critical|active|검토|제안/i);
  if (prod) return prod[0].toLowerCase();
  const firstToken = txt.split(/[\s·,/]+/)[0] ?? "";
  return firstToken.replace(/만|보기|만보기/g, "").trim().toLowerCase();
}

function buildTailwindHints(
  node: FigmaNode,
  parentDirection: "HORIZONTAL" | "VERTICAL"
): string[] {
  const classes: string[] = [];
  if (node.autoLayout.enabled && node.type !== "TEXT") {
    classes.push("flex");
    classes.push(node.autoLayout.direction === "HORIZONTAL" ? "flex-row" : "flex-col");
    if (node.autoLayout.alignMain === "CENTER") classes.push("justify-center");
    else if (node.autoLayout.alignMain === "SPACE_BETWEEN") classes.push("justify-between");
    else if (node.autoLayout.alignMain === "END") classes.push("justify-end");
    if (node.autoLayout.alignCross === "CENTER") classes.push("items-center");
    else if (node.autoLayout.alignCross === "STRETCH") classes.push("items-stretch");
  }
  if (node.type !== "TEXT" && node.size.widthMode === "FILL" && node.parentId !== null) {
    classes.push(parentDirection === "HORIZONTAL" ? "flex-1 min-w-0" : "w-full");
  }
  if (node.type === "BUTTON") {
    classes.push("cursor-pointer transition-opacity hover:opacity-90");
  }
  return classes;
}

function compileActionHandler(
  doc: FigmaDocument,
  binding: ActionBinding | undefined,
  sourceNode?: FigmaNode
): string {
  if (!binding) return "undefined";
  const feedback = JSON.stringify(binding.feedbackText || "작업을 실행했어요.");
  const target = JSON.stringify(binding.targetNodeId);

  const followUpUiOps = (): string[] => {
    switch (binding.behavior) {
      case "NAVIGATE_PAGE": {
        const targetPageId =
          binding.targetPageId ??
          findNodeRootPageId(doc, binding.targetNodeId) ??
          doc.activePageId;
        const preset = JSON.stringify(binding.transitionPreset ?? "SMART_ANIMATE");
        return [
          `setPageTransition(${preset})`,
          `setActivePageId(${JSON.stringify(targetPageId)})`,
          `setActiveModalId(null)`
        ];
      }
      case "OPEN_MODAL":
        return [`setActiveModalId(${target})`];
      case "CLOSE_MODAL":
        return [`setActiveModalId(null)`];
      case "FILTER_DATA": {
        const kw = JSON.stringify(sourceNode ? extractFilterKeyword(sourceNode) : "");
        return [
          `setActiveFilter((prev) => (prev === ${target} ? "all" : ${target}))`,
          `setFilterKeyword((prev) => (prev === ${kw} ? "" : ${kw}))`
        ];
      }
      case "SWITCH_TAB":
        return [`setActiveTab(${target})`];
      case "MUTATE_ITEM":
        return [
          `setMutatedCount((c) => c + 1)`,
          `setCreatedItems((prev) => [...prev, \`신규 항목 #\${prev.length + 1} (방금 생성됨)\`])`,
          `setActiveModalId(null)`
        ];
      case "API_REQUEST":
      case "SHOW_TOAST":
      default:
        return [];
    }
  };

  if (binding.behavior === "API_REQUEST" || binding.backend?.enabled) {
    const backendSpec = {
      actionId: binding.actionId,
      handlerName: binding.backend?.handlerName || binding.actionId,
      method: binding.backend?.method ?? "POST",
      endpoint: binding.backend?.endpoint ?? "/api/items",
      payloadTemplate: binding.backend?.payloadTemplate ?? "",
      responseTargetState: binding.backend?.responseTargetState ?? "toast",
      authRequired: Boolean(binding.backend?.authRequired),
      feedbackText: binding.feedbackText || "API 요청을 완료했어요."
    };
    const uiOps = followUpUiOps().join("; ");
    return `async () => { const ok = await executeBackendAction(${JSON.stringify(backendSpec)}); if (ok) { ${uiOps ? `${uiOps}; ` : ""} } }`;
  }

  const ops = followUpUiOps();
  return `() => { ${ops.join("; ")}${ops.length ? "; " : ""}triggerFeedback(${feedback}); }`;
}

function renderNodeTsx(
  doc: FigmaDocument,
  nodeId: string,
  mode: ThemeMode | undefined,
  indent: number,
  parentDirection: "HORIZONTAL" | "VERTICAL" = "VERTICAL",
  siblingIndex = 0,
  parentMotion?: NodeMotionConfig,
  options: CompileSceneOptions = {}
): string {
  const node = doc.nodes[nodeId];
  if (!node || !node.visible) return "";

  const pad = " ".repeat(indent);
  const motion = resolveNodeMotionProps(node, mode, siblingIndex, parentMotion);
  const styleObj = {
    ...buildNodeStyleObject(node, mode, parentDirection),
    ...motion.stylePatch
  };
  const styleJson = JSON.stringify(styleObj);
  const twClasses =
    options.styleFormat === "tailwind"
      ? buildTailwindHints(node, parentDirection)
      : [];
  const mergedClassName = [motion.className, ...twClasses].filter(Boolean).join(" ");
  const classAttr = mergedClassName
    ? ` className=${JSON.stringify(mergedClassName)}`
    : "";

  const renderVisualExtras = (): string => {
    const parts: string[] = [];
    const brandColor = resolveColor(mode, "color.brand.primary", "#5E6AD2");
    const textSecondary = resolveColor(mode, "color.text.secondary", "#9BA3B4");
    const trackBg = mode?.isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)";
    const mutedBar = mode?.isDark ? "rgba(148,163,184,0.20)" : "rgba(15,23,42,0.10)";

    if (typeof node.visual?.progressPct === "number") {
      const pct = Math.min(100, Math.max(4, node.visual.progressPct));
      parts.push(
        `${pad}  <div style={{ width: "100%", height: 6, borderRadius: 9999, backgroundColor: ${JSON.stringify(trackBg)}, overflow: "hidden", marginTop: 4 }}><div style={{ width: "${pct}%", height: "100%", borderRadius: 9999, backgroundColor: ${JSON.stringify(brandColor)} }} /></div>`
      );
    }

    if (node.visual?.sparkline && node.visual.sparkline.length >= 2) {
      const pts = node.visual.sparkline;
      const w = 180;
      const h = 34;
      const min = Math.min(...pts);
      const max = Math.max(...pts);
      const span = max - min || 1;
      const d = pts
        .map((p, i) => {
          const x = (i / (pts.length - 1)) * w;
          const y = h - 4 - ((p - min) / span) * (h - 10);
          return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
        })
        .join(" ");
      parts.push(
        `${pad}  <svg viewBox="0 0 ${w} ${h}" style={{ width: "100%", height: 34, overflow: "visible", marginTop: 4 }} preserveAspectRatio="none"><path d=${JSON.stringify(d)} fill="none" stroke={${JSON.stringify(brandColor)}} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" /></svg>`
      );
    }

    if (node.visual?.bars && node.visual.bars.length > 0) {
      const maxBar = Math.max(...node.visual.bars.map((b) => b.value), 1);
      const barNodes = node.visual.bars
        .map((b) => {
          const pct = Math.max(12, Math.round((b.value / maxBar) * 100));
          const col = b.highlight ? brandColor : mutedBar;
          return `<div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", height: "100%", gap: 4 }}><div style={{ width: "100%", maxWidth: 24, height: "${pct}%", borderRadius: "6px 6px 0 0", backgroundColor: ${JSON.stringify(col)} }} /><span style={{ fontSize: 10, color: ${JSON.stringify(b.highlight ? brandColor : textSecondary)} }}>${b.label}</span></div>`;
        })
        .join("");
      parts.push(
        `${pad}  <div style={{ width: "100%", height: 96, display: "flex", alignItems: "flex-end", gap: 8, paddingTop: 8 }}>${barNodes}</div>`
      );
    }
    return parts.join("\n");
  };

  const renderInnerElement = (): string => {
    const brandColor = resolveColor(mode, "color.brand.primary", "#5E6AD2");
    const textSecondary = resolveColor(mode, "color.text.secondary", "#9BA3B4");

    if (node.type === "TEXT") {
      if (node.visual?.subtext || node.visual?.eyebrow || node.visual?.metricRight) {
        return [
          `${pad}<div data-node-id=${JSON.stringify(node.id)}${classAttr} style={{ ...${styleJson}, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 } as React.CSSProperties}>`,
          `${pad}  <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>`,
          node.visual?.eyebrow
            ? `${pad}    <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.04em", color: ${JSON.stringify(brandColor)} }}>{${JSON.stringify(node.visual.eyebrow)}}</span>`
            : "",
          `${pad}    <span>{${JSON.stringify(node.textContent ?? "")}}</span>`,
          node.visual?.subtext
            ? `${pad}    <span style={{ fontSize: 12, fontWeight: 400, color: ${JSON.stringify(textSecondary)} }}>{${JSON.stringify(node.visual.subtext)}}</span>`
            : "",
          `${pad}  </div>`,
          node.visual?.metricRight
            ? `${pad}  <span style={{ fontSize: 13, fontWeight: 600, color: ${JSON.stringify(brandColor)}, flexShrink: 0 }}>{${JSON.stringify(node.visual.metricRight)}}</span>`
            : "",
          `${pad}</div>`
        ]
          .filter(Boolean)
          .join("\n");
      }
      return `${pad}<span data-node-id=${JSON.stringify(node.id)}${classAttr} style={${styleJson} as React.CSSProperties}>{${JSON.stringify(node.textContent ?? "")}}</span>`;
    }

    if (node.type === "BADGE") {
      return `${pad}<span data-node-id=${JSON.stringify(node.id)}${classAttr} style={{ ...${styleJson}, display: "inline-flex", alignItems: "center", gap: 5, paddingLeft: 9, paddingRight: 9, paddingTop: 4, paddingBottom: 4, whiteSpace: "nowrap" } as React.CSSProperties}>{${JSON.stringify(node.textContent ?? "")}}</span>`;
    }

    if (node.type === "INPUT") {
      const placeholder = JSON.stringify(node.placeholder ?? "입력...");
      return `${pad}<input data-node-id=${JSON.stringify(node.id)}${classAttr} type="text" value={inputValues[${JSON.stringify(node.id)}] ?? ""} onChange={(e) => { const v = e.target.value; setInputValues((prev) => ({ ...prev, [${JSON.stringify(node.id)}]: v })); setSearchQuery(v); }} placeholder={${placeholder}} style={{ ...${styleJson}, outline: "none" } as React.CSSProperties} />`;
    }

    if (node.type === "BUTTON") {
      const handler = compileActionHandler(doc, node.actionBinding, node);
      const isApi = node.actionBinding?.behavior === "API_REQUEST" || Boolean(node.actionBinding?.backend?.enabled);
      const labelExpr = isApi
        ? `{apiLoadingId === ${JSON.stringify(node.actionBinding?.actionId ?? "")} ? "처리 중..." : ${JSON.stringify(node.textContent ?? "Action")}}`
        : `{${JSON.stringify(node.textContent ?? "Action")}}`;
      return `${pad}<button type="button" data-node-id=${JSON.stringify(node.id)}${classAttr} disabled={apiLoadingId === ${JSON.stringify(node.actionBinding?.actionId ?? "")}} onClick={${handler}} style={{ ...${styleJson}, cursor: "pointer" } as React.CSSProperties}>${labelExpr}</button>`;
    }

    // FRAME or MODAL
    const childrenMarkup = [
      node.childrenIds
        .map((cid, idx) =>
          renderNodeTsx(
            doc,
            cid,
            mode,
            indent + 2,
            node.autoLayout.direction,
            idx,
            node.motion,
            options
          )
        )
        .filter(Boolean)
        .join("\n"),
      renderVisualExtras()
    ]
      .filter(Boolean)
      .join("\n");

    const surfaceColor = resolveColor(mode, "color.bg.surface", "#141820");
    const borderColor = resolveColor(mode, "color.border", "#262C3A");
    const textPrimary = resolveColor(mode, "color.text.primary", "#F4F6FA");
    const dangerColor = resolveColor(mode, "color.danger", "#E5484D");

    if (node.stateVariants && (node.stateVariants.empty || node.stateVariants.loading || node.stateVariants.error)) {
      const emptyMsg = JSON.stringify(
        node.stateVariants.empty?.textOverride ?? "표시할 데이터가 없습니다."
      );
      const loadingMsg = JSON.stringify(
        node.stateVariants.loading?.textOverride ?? "데이터를 불러오는 중..."
      );
      const errorMsg = JSON.stringify(
        node.stateVariants.error?.textOverride ?? "오류가 발생했습니다."
      );

      return [
        `${pad}<div data-node-id=${JSON.stringify(node.id)}${classAttr} style={${styleJson} as React.CSSProperties}>`,
        `${pad}  {viewState === "loading" && (`,
        `${pad}    <div style={{ padding: 24, color: ${JSON.stringify(textSecondary)}, display: "flex", alignItems: "center", gap: 10 }}>`,
        `${pad}      <span style={{ width: 14, height: 14, borderRadius: "9999px", border: "2px solid " + ${JSON.stringify(brandColor)}, borderTopColor: "transparent", display: "inline-block" }} />`,
        `${pad}      <span>{${loadingMsg}}</span>`,
        `${pad}    </div>`,
        `${pad}  )}`,
        `${pad}  {viewState === "error" && (`,
        `${pad}    <div style={{ padding: 20, borderRadius: 8, border: "1px solid " + ${JSON.stringify(dangerColor)}, backgroundColor: ${JSON.stringify(surfaceColor)}, color: ${JSON.stringify(dangerColor)} }}>`,
        `${pad}      {${errorMsg}}`,
        `${pad}    </div>`,
        `${pad}  )}`,
        `${pad}  {viewState === "empty" && (`,
        `${pad}    <div style={{ padding: 24, textAlign: "center", color: ${JSON.stringify(textSecondary)}, borderRadius: 8, border: "1px dashed " + ${JSON.stringify(borderColor)} }}>`,
        `${pad}      {${emptyMsg}}`,
        `${pad}    </div>`,
        `${pad}  )}`,
        `${pad}  {viewState === "normal" && (`,
        `${pad}    <>`,
        childrenMarkup,
        `${pad}      {createdItems.map((item, idx) => (`,
        `${pad}        <div key={idx} style={{ padding: "10px 14px", borderRadius: 8, border: "1px dashed " + ${JSON.stringify(brandColor)}, color: ${JSON.stringify(textPrimary)}, fontSize: 13 }}>`,
        `${pad}          + {item}`,
        `${pad}        </div>`,
        `${pad}      ))}`,
        `${pad}    </>`,
        `${pad}  )}`,
        `${pad}</div>`
      ].join("\n");
    }

    if (node.type === "MODAL") {
      return [
        `${pad}{activeModalId === ${JSON.stringify(node.id)} && (`,
        `${pad}  <div role="dialog" aria-modal="true" onClick={() => setActiveModalId(null)} style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0, 0, 0, 0.65)", padding: 24, animation: "fgModalPop 220ms cubic-bezier(0.22, 1, 0.36, 1) both" }}>`,
        `${pad}    <div data-node-id=${JSON.stringify(node.id)}${classAttr} onClick={(e) => e.stopPropagation()} style={{ ...${styleJson}, boxShadow: "0 24px 60px rgba(0, 0, 0, 0.45)", color: ${JSON.stringify(textPrimary)} } as React.CSSProperties}>`,
        childrenMarkup,
        `${pad}    </div>`,
        `${pad}  </div>`,
        `${pad})}`
      ].join("\n");
    }

    if (isFilterableRowNode(node)) {
      const searchBlob = JSON.stringify(collectNodeSearchText(doc, node.id));
      return [
        `${pad}{matchesRow(${searchBlob}) && (`,
        `${pad}  <div data-node-id=${JSON.stringify(node.id)}${classAttr} style={${styleJson} as React.CSSProperties}>`,
        childrenMarkup,
        `${pad}  </div>`,
        `${pad})}`
      ].join("\n");
    }

    return [
      `${pad}<div data-node-id=${JSON.stringify(node.id)}${classAttr} style={${styleJson} as React.CSSProperties}>`,
      childrenMarkup,
      `${pad}</div>`
    ].join("\n");
  };

  return renderInnerElement();
}

export function compileSceneToReact(
  doc: FigmaDocument,
  options: CompileSceneOptions = {}
): string {
  const includePreviewBar = options.includePreviewBar ?? true;
  const mode = getActiveThemeMode(doc);
  const initialPage =
    doc.pages.find((p) => p.id === doc.activePageId) ?? doc.pages[0];

  const bgCanvas = resolveColor(mode, "color.bg.canvas", "#0B0D11")!;
  const bgSurface = resolveColor(mode, "color.bg.surface", "#141820")!;
  const borderColor = resolveColor(mode, "color.border", "#262C3A")!;
  const textPrimary = resolveColor(mode, "color.text.primary", "#F4F6FA")!;
  const brandPrimary = resolveColor(mode, "color.brand.primary", "#5E6AD2")!;
  const fontFamily = String(
    resolveTokenValue(mode, "font.family.sans") ?? "Inter, sans-serif"
  );

  const pageBlocks = doc.pages
    .map((page) => {
      const screenMarkup = page.rootNodeIds
        .map((id) => doc.nodes[id])
        .filter((n): n is FigmaNode => Boolean(n) && n.type !== "MODAL")
        .map((n) => renderNodeTsx(doc, n.id, mode, 10, "VERTICAL", 0, undefined, options))
        .filter(Boolean)
        .join("\n");

      return [
        `        {activePageId === ${JSON.stringify(page.id)} && (`,
        `          <>`,
        screenMarkup,
        `          </>`,
        `        )}`
      ].join("\n");
    })
    .join("\n");

  const modalRoots = Object.values(doc.nodes).filter(
    (n) => n.type === "MODAL" && n.parentId === null
  );
  const modalMarkup = modalRoots
    .map((n) => renderNodeTsx(doc, n.id, mode, 6, "VERTICAL", 0, undefined, options))
    .filter(Boolean)
    .join("\n");

  const pageListJson = JSON.stringify(
    doc.pages.map((p) => ({ id: p.id, name: p.name }))
  );

  const previewBarBlock = includePreviewBar
    ? `
      {/* 멀티 페이지 & 4대 상태 프리뷰 바 */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 12,
          padding: "6px 12px",
          borderRadius: 10,
          backgroundColor: ${JSON.stringify(bgSurface)},
          border: "1px solid " + ${JSON.stringify(borderColor)},
          fontSize: 12
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          {pages.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => { setPageTransition("SMART_ANIMATE"); setActivePageId(p.id); }}
              style={{
                padding: "4px 10px",
                borderRadius: 6,
                border: "none",
                cursor: "pointer",
                backgroundColor: activePageId === p.id ? ${JSON.stringify(brandPrimary)} : "transparent",
                color: activePageId === p.id ? "#FFFFFF" : ${JSON.stringify(textPrimary)},
                fontWeight: activePageId === p.id ? 600 : 400
              }}
            >
              {p.name}
            </button>
          ))}
        </div>

        <div style={{ width: 1, height: 16, backgroundColor: ${JSON.stringify(borderColor)} }} />

        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          {(["normal", "empty", "loading", "error"] as const).map((state) => (
            <button
              key={state}
              type="button"
              onClick={() => setViewState(state)}
              style={{
                padding: "4px 10px",
                borderRadius: 6,
                border: "none",
                cursor: "pointer",
                backgroundColor: viewState === state ? ${JSON.stringify(brandPrimary)} : "transparent",
                color: viewState === state ? "#FFFFFF" : ${JSON.stringify(textPrimary)},
                fontWeight: viewState === state ? 600 : 400
              }}
            >
              {state}
            </button>
          ))}
        </div>
      </div>`
    : "";

  const backendEndpoints = Object.values(doc.nodes)
    .filter(
      (n) =>
        n.type === "BUTTON" &&
        (n.actionBinding?.behavior === "API_REQUEST" || n.actionBinding?.backend?.enabled)
    )
    .map(
      (n) =>
        ` *   - ${n.actionBinding?.backend?.method ?? "POST"} ${n.actionBinding?.backend?.endpoint ?? "/api/items"} (${n.textContent || n.name})`
    );
  const backendHeaderLines =
    backendEndpoints.length > 0
      ? `\n * Connected Backend Actions (${backendEndpoints.length}):\n${backendEndpoints.join("\n")}`
      : "";

  return `import React, { useEffect, useState } from "react";

type ViewState = "normal" | "empty" | "loading" | "error";

export interface BackendActionPayload {
  actionId: string;
  handlerName: string;
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  endpoint: string;
  payload: unknown;
  inputValues: Record<string, string>;
}

export interface GeneratedFrameGateAppProps {
  apiBaseUrl?: string;
  authToken?: string;
  onAction?: (req: BackendActionPayload) => Promise<unknown> | unknown;
}

/**
 * Generated deterministically by FrameGate Figma Compiler
 * Project: ${doc.projectName}
 * Theme Mode: ${mode?.name ?? doc.activeThemeModeId}
 * Style Format: ${options.styleFormat === "tailwind" ? "Tailwind + CSS Tokens" : "Zero-Dep Inline Styles"}${backendHeaderLines}
 */
export default function GeneratedFrameGateApp({
  apiBaseUrl = "",
  authToken,
  onAction
}: GeneratedFrameGateAppProps = {}) {
  const [activePageId, setActivePageId] = useState<string>(${JSON.stringify(initialPage?.id ?? "page-dashboard")});
  const [activeModalId, setActiveModalId] = useState<string | null>(null);
  const [viewState, setViewState] = useState<ViewState>(${JSON.stringify(doc.previewState)});
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [filterKeyword, setFilterKeyword] = useState<string>("");
  const [activeTab, setActiveTab] = useState<string>("default");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [inputValues, setInputValues] = useState<Record<string, string>>({});
  const [mutatedCount, setMutatedCount] = useState<number>(0);
  const [createdItems, setCreatedItems] = useState<string[]>([]);
  const [apiLoadingId, setApiLoadingId] = useState<string | null>(null);
  const [pageTransition, setPageTransition] = useState<string>("SMART_ANIMATE");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const pages = ${pageListJson};

  const resolvePayloadTemplate = (template: string): unknown => {
    const trimmed = template.trim();
    if (!trimmed) return { query: searchQuery, inputs: inputValues };
    const interpolated = trimmed.replace(/\\{\\{\\s*([a-zA-Z0-9_-]+)\\s*\\}\\}/g, (_, key: string) => {
      if (key === "searchQuery") return searchQuery;
      return inputValues[key] ?? "";
    });
    try {
      return JSON.parse(interpolated);
    } catch {
      return { raw: interpolated, query: searchQuery, inputs: inputValues };
    }
  };

  const executeBackendAction = async (spec: {
    actionId: string;
    handlerName: string;
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    endpoint: string;
    payloadTemplate: string;
    responseTargetState: "toast" | "createdItems" | "navigateOnSuccess" | "none";
    authRequired: boolean;
    feedbackText: string;
  }): Promise<boolean> => {
    setApiLoadingId(spec.actionId);
    const payload = resolvePayloadTemplate(spec.payloadTemplate);
    try {
      let result: unknown = null;
      if (onAction) {
        result = await onAction({
          actionId: spec.actionId,
          handlerName: spec.handlerName,
          method: spec.method,
          endpoint: spec.endpoint,
          payload,
          inputValues
        });
      } else {
        const targetUrl = /^https?:\\/\\//i.test(spec.endpoint)
          ? spec.endpoint
          : \`\${apiBaseUrl.replace(/\\/$/, "")}\${spec.endpoint.startsWith("/") ? spec.endpoint : "/" + spec.endpoint}\`;
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (authToken) headers.Authorization = \`Bearer \${authToken}\`;
        const res = await fetch(targetUrl, {
          method: spec.method,
          headers,
          body: spec.method === "GET" || spec.method === "DELETE" ? undefined : JSON.stringify(payload)
        });
        if (!res.ok) throw new Error(\`HTTP \${res.status} \${res.statusText}\`);
        const ct = res.headers.get("content-type") ?? "";
        result = ct.includes("application/json") ? await res.json() : await res.text();
      }

      if (spec.responseTargetState === "createdItems") {
        setMutatedCount((c) => c + 1);
        const label =
          typeof result === "object" && result !== null && "id" in result
            ? \`API 응답 #\${String((result as { id: unknown }).id)}\`
            : \`\${spec.method} \${spec.endpoint} 완료\`;
        setCreatedItems((prev) => [...prev, label]);
        setActiveModalId(null);
      }
      if (spec.responseTargetState !== "none") {
        triggerFeedback(spec.feedbackText || \`\${spec.method} \${spec.endpoint} 완료\`);
      }
      return true;
    } catch (err) {
      triggerFeedback(\`API 오류: \${err instanceof Error ? err.message : String(err)}\`);
      return false;
    } finally {
      setApiLoadingId(null);
    }
  };

  const matchesRow = (blob: string) => {
    const q = searchQuery.trim().toLowerCase();
    if (q && !blob.includes(q)) return false;
    if (filterKeyword && !blob.includes(filterKeyword)) return false;
    return true;
  };

  const pageTransitionAnim =
    pageTransition === "INSTANT"
      ? undefined
      : pageTransition === "DISSOLVE"
        ? "fgPageDissolve 240ms ease both"
        : pageTransition === "SLIDE_OVER"
          ? "fgPageSlideOver 300ms cubic-bezier(0.22, 1, 0.36, 1) both"
          : "fgPageSmartAnimate 320ms cubic-bezier(0.22, 1, 0.36, 1) both";

  const triggerFeedback = (message: string) => {
    setToastMessage(message);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && activeModalId) {
        setActiveModalId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeModalId]);

  return (
    <div
      data-page={activePageId}
      data-filter={activeFilter}
      data-tab={activeTab}
      data-mutations={mutatedCount}
      style={{
        minHeight: "100vh",
        backgroundColor: ${JSON.stringify(bgCanvas)},
        color: ${JSON.stringify(textPrimary)},
        fontFamily: ${JSON.stringify(fontFamily)},
        padding: 24,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 16
      }}
    >
      <style>{${JSON.stringify(MOTION_KEYFRAMES_CSS)}}</style>${previewBarBlock}

      {/* 컴파일된 멀티 페이지 아트보드 (전환 트랜지션 포함) */}
      <div
        key={activePageId}
        style={{
          width: "100%",
          maxWidth: 1120,
          display: "flex",
          justifyContent: "center",
          animation: pageTransitionAnim
        }}
      >
${pageBlocks}
      </div>

      {/* 조건부 모달 레이어 (ESC & 백드롭 닫기 자동 바인딩) */}
${modalMarkup}

      {/* 인터랙션 피드백 토스트 */}
      {toastMessage && (
        <div
          role="status"
          style={{
            position: "fixed",
            bottom: 24,
            right: 24,
            zIndex: 60,
            padding: "10px 16px",
            borderRadius: 10,
            backgroundColor: ${JSON.stringify(bgSurface)},
            border: "1px solid " + ${JSON.stringify(brandPrimary)},
            color: ${JSON.stringify(textPrimary)},
            fontSize: 13,
            boxShadow: "0 10px 30px rgba(0, 0, 0, 0.35)"
          }}
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
`;
}
