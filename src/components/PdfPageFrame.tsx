import { paperLayout, rules } from "../utils/paper";
import { forwardRef, useMemo, useState } from "react";
import { Page } from "react-pdf";
import { messages } from "../messages";
import type {
  AppearanceConfig,
  ExpansionConfig,
  Language,
  PageMetrics,
} from "../types";
import {
  getCanvasAppearanceStyle,
  getExpansionAreaStyle,
  getPdfBorderStyle,
} from "../utils/appearance";
import { getFitFrameLayout, getKeepContentLayout } from "../utils/expansion";

type PdfPageFrameProps = {
  pageNumber: number;
  config: ExpansionConfig;
  appearance: AppearanceConfig;
  availableWidth: number;
  availableHeight: number;
  zoom: number;
  language: Language;
};

const DEFAULT_PAGE_METRICS: PageMetrics = {
  width: 612,
  height: 792,
};

const OUTER_GUTTER = 96;
const FRAME_MAX_WIDTH = 860;
const KEEP_CONTENT_MAX_WIDTH = 760;

export const PdfPageFrame = forwardRef<HTMLElement, PdfPageFrameProps>(
  function PdfPageFrame(
    {
      pageNumber,
      config,
      appearance,
      availableWidth,
      availableHeight,
      zoom,
      language,
    },
    ref,
  ) {
    const [metrics, setMetrics] = useState<PageMetrics>(DEFAULT_PAGE_METRICS);
    const copy = messages[language];

    const laneWidth = Math.max(280, availableWidth - OUTER_GUTTER);
    const layout = useMemo(() => {
      if (config.paper) {
        try { return paperLayout(metrics,config); } catch { return null; }
      }
      return config.mode === "fit-frame"
        ? getFitFrameLayout(metrics.width,metrics.height,metrics,config)
        : getKeepContentLayout(metrics.width,metrics,config);
    }, [config, metrics]);
    if (!layout) return <article ref={ref} className="page-card" role="alert">
      {language==="zh" ? "留白超出纸张范围，请减小边距。" : "Reduce margins to fit the paper."}
    </article>;
    const fixed = layout.mode==="fit-frame";
    const width = fixed ? layout.frameWidth : layout.totalWidth;
    const height = fixed ? layout.frameHeight : layout.totalHeight;
    const ratio = zoom * Math.min(Math.min(laneWidth, fixed ? FRAME_MAX_WIDTH : KEEP_CONTENT_MAX_WIDTH)/width,
      config.paper ? Math.max(320,availableHeight-90)/height : Infinity);
    const area = {...appearance, gridSize:appearance.gridSize*ratio,lineSpacing:appearance.lineSpacing*ratio};
    const canvasAppearanceStyle = getCanvasAppearanceStyle(area);
    const expansionAreaStyle = getExpansionAreaStyle(area);
    const pdfSurfaceStyle = getPdfBorderStyle(appearance);

    return (
      <article ref={ref} className="page-card" data-page-number={pageNumber}>
        <div className="page-card-header">
          <span className="page-badge">
            {language === "zh"
              ? `${copy.page}${pageNumber}${copy.pageSuffix}`
              : `${copy.page} ${pageNumber}`}
          </span>
          <span className="page-mode">
            {config.mode === "fit-frame"
              ? copy.fitFrameSummary
              : copy.keepContentSummary}
          </span>
        </div>

        <div className={`expanded-canvas ${layout.mode} pattern-${appearance.whitespacePattern}`}
          style={{...canvasAppearanceStyle, position:"relative", backgroundColor:"white",
            width:width*ratio, height:height*ratio,
            gridTemplateRows:`${layout.expansion.top*ratio}px minmax(0,1fr) ${layout.expansion.bottom*ratio}px`,
            gridTemplateColumns:`${layout.expansion.left*ratio}px minmax(0,1fr) ${layout.expansion.right*ratio}px`}}>
          {["top","left","right","bottom"].map(side =>
            <div key={side} className={"expansion-area expansion-area-"+side} style={expansionAreaStyle}/>)}
          <div className="pdf-stage">
            <div className="pdf-surface" style={pdfSurfaceStyle}>
              <Page pageNumber={pageNumber} width={layout.renderedPdfWidth*ratio}
                renderAnnotationLayer={false} renderTextLayer={false}
                loading={<div className="page-loading">{copy.renderingPage}</div>}
                onLoadSuccess={page => {
                  const view = page.getViewport({scale:1});
                  setMetrics({width:view.width,height:view.height});
                }}/>
            </div>
          </div>
          {fixed && config.paper && config.note && <svg aria-hidden="true" viewBox={`0 0 ${width} ${height}`}
            style={{position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none"}}>
            {rules(layout, config.note).map(([x1,y1,x2,y2],i)=>
              <line key={i} x1={x1} x2={x2} y1={y1} y2={y2} stroke="#5e6b8f" opacity=".75"/>)}
          </svg>}
        </div>
      </article>
    );
  },
);
