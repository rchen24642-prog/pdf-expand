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
    const baseFitWidth = Math.min(FRAME_MAX_WIDTH, laneWidth);
    const fitFrameWidth = baseFitWidth * zoom;
    const fitFrameHeight = fitFrameWidth * (metrics.height / metrics.width);
    const keepContentBaseWidth = Math.min(KEEP_CONTENT_MAX_WIDTH, laneWidth) * zoom;
    const canvasAppearanceStyle = getCanvasAppearanceStyle(appearance);
    const expansionAreaStyle = getExpansionAreaStyle(appearance);

    const layout = useMemo(() => {
      if (config.mode === "fit-frame") {
        return getFitFrameLayout(fitFrameWidth, fitFrameHeight, metrics, config);
      }

      return getKeepContentLayout(keepContentBaseWidth, metrics, config);
    }, [config, fitFrameHeight, fitFrameWidth, keepContentBaseWidth, metrics]);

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

        {layout.mode === "fit-frame" ? (
          <div
            className={`expanded-canvas fit-frame pattern-${appearance.whitespacePattern}`}
            style={{
              ...canvasAppearanceStyle,
              width: `${layout.frameWidth}px`,
              height: `${layout.frameHeight}px`,
              gridTemplateRows: `${layout.expansion.top}px minmax(0, 1fr) ${layout.expansion.bottom}px`,
              gridTemplateColumns: `${layout.expansion.left}px minmax(0, 1fr) ${layout.expansion.right}px`,
            }}
          >
            <div
              className="expansion-area expansion-area-top"
              style={expansionAreaStyle}
            />
            <div
              className="expansion-area expansion-area-left"
              style={expansionAreaStyle}
            />
            <div
              className="expansion-area expansion-area-right"
              style={expansionAreaStyle}
            />
            <div
              className="expansion-area expansion-area-bottom"
              style={expansionAreaStyle}
            />
            <div className="pdf-stage fit-stage">
              <div className="pdf-surface" style={pdfSurfaceStyle}>
                <Page
                  pageNumber={pageNumber}
                  width={layout.renderedPdfWidth}
                  renderAnnotationLayer={false}
                  renderTextLayer={false}
                  loading={<div className="page-loading">{copy.renderingPage}</div>}
                  onLoadSuccess={(page) =>
                    setMetrics({
                      width: page.view[2],
                      height: page.view[3],
                    })
                  }
                />
              </div>
            </div>
          </div>
        ) : (
          <div
            className={`expanded-canvas keep-content pattern-${appearance.whitespacePattern}`}
            style={{
              ...canvasAppearanceStyle,
              width: `${layout.totalWidth}px`,
              height: `${layout.totalHeight}px`,
              maxHeight: readingFlowLimit(availableHeight, zoom),
              gridTemplateRows: `${layout.expansion.top}px ${layout.renderedPdfHeight}px ${layout.expansion.bottom}px`,
              gridTemplateColumns: `${layout.expansion.left}px ${layout.renderedPdfWidth}px ${layout.expansion.right}px`,
            }}
          >
            <div
              className="expansion-area expansion-area-top"
              style={expansionAreaStyle}
            />
            <div
              className="expansion-area expansion-area-left"
              style={expansionAreaStyle}
            />
            <div
              className="expansion-area expansion-area-right"
              style={expansionAreaStyle}
            />
            <div
              className="expansion-area expansion-area-bottom"
              style={expansionAreaStyle}
            />
            <div className="pdf-stage keep-stage">
              <div className="pdf-surface" style={pdfSurfaceStyle}>
                <Page
                  pageNumber={pageNumber}
                  width={layout.renderedPdfWidth}
                  renderAnnotationLayer={false}
                  renderTextLayer={false}
                  loading={<div className="page-loading">{copy.renderingPage}</div>}
                  onLoadSuccess={(page) =>
                    setMetrics({
                      width: page.view[2],
                      height: page.view[3],
                    })
                  }
                />
              </div>
            </div>
          </div>
        )}
      </article>
    );
  },
);

function readingFlowLimit(availableHeight: number, zoom: number) {
  const limit = Math.max(320, availableHeight * zoom);
  return `${limit}px`;
}
