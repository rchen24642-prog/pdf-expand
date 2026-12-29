import { groups,capacity } from "../utils/sheets";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Document, Page } from "react-pdf";
import { messages } from "../messages";
import type {
  AppearanceConfig,
  ExpansionConfig,
  Language,
  PreviewMode,
  ReadingFlow,
  PdfOutline,
} from "../types";
import { useElementSize } from "../hooks/useElementSize";
import { PdfPageFrame } from "./PdfPageFrame";

type PdfDocumentViewProps = {
  file: File;
  outline: PdfOutline[];
  selectedPages: number[];
  selectedOnly: boolean;
  onShowAll: () => void;
  onTogglePage: (pageNumber: number) => void;
  config: ExpansionConfig;
  appearance: AppearanceConfig;
  readingFlow: ReadingFlow;
  previewMode: PreviewMode;
  onPreviewModeChange: (mode: PreviewMode) => void;
  onReadingFlowChange: (flow: ReadingFlow) => void;
  language: Language;
  zoom: number;
  onZoomChange: (value: number) => void;
};

const MIN_ZOOM = 0.6;
const MAX_ZOOM = 1.8;

export function PdfDocumentView({
  file,
  outline,
  selectedPages, selectedOnly, onShowAll,
  onTogglePage,
  config,
  appearance,
  readingFlow,
  previewMode,
  onPreviewModeChange,
  onReadingFlowChange,
  language,
  zoom,
  onZoomChange,
}: PdfDocumentViewProps) {
  const [numPages, setNumPages] = useState<number>(0);
  const [workspaceRef, workspaceSize] = useElementSize<HTMLDivElement>();
  const [scrollRef, scrollSize] = useElementSize<HTMLDivElement>();
  const [directoryRef, directorySize] = useElementSize<HTMLElement>();
  const [currentPage, setCurrentPage] = useState(1);
  const [jumpValue, setJumpValue] = useState("");
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const copy = messages[language];
  const pageRefs = useRef<Array<HTMLElement | null>>([]);
  const pendingJump = useRef<number | null>(null);
  const handleDocumentLoaded = useCallback(({ numPages: totalPages }: { numPages: number }) => {
    setNumPages(totalPages);
  }, []);

  const directoryVisible = previewMode === "reading";
  const directoryExpanded = directoryVisible && directoryOpen;

  const pageNumbers = useMemo(
    () => Array.from({ length: numPages }, (_, index) => index + 1),
    [numPages],
  );

  const n = capacity(config);
  const visiblePages=selectedOnly && selectedPages.length ? selectedPages : pageNumbers;
  const sheets=useMemo(()=>groups(visiblePages,{perSheet:n}),[visiblePages,n]);
  const sheetIndex=(number:number)=>Math.floor(visiblePages.indexOf(number)/n);
  const currentIndex=Math.max(0,sheetIndex(currentPage));
  useEffect(()=>{
    if (sheets.length && !visiblePages.includes(currentPage)) setCurrentPage(sheets[0][0]);
  },[sheets,visiblePages,currentPage]);

  useEffect(() => {
    if (previewMode !== "reading") {
      return;
    }

    const root = scrollRef.current;
    if (!root || pageNumbers.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((left, right) => right.intersectionRatio - left.intersectionRatio);

        if (visible.length === 0) {
          return;
        }

        const pageNumber = Number(
          visible[0].target.getAttribute("data-page-number") ?? "1",
        );
        setCurrentPage(pageNumber);
      },
      { root, threshold: [0.2, 0.45, 0.7] },
    );

    pageRefs.current.forEach((element) => {
      if (element) {
        observer.observe(element);
      }
    });

    return () => observer.disconnect();
  }, [sheets, previewMode, readingFlow, scrollRef]);

  useEffect(() => {
    if (previewMode !== "reading") {
      setDirectoryOpen(false);
    }
  }, [previewMode]);

  const jumpToPage = (pageNumber: number) => {
    const target = pageRefs.current[sheetIndex(pageNumber)];

    if (!target) {
      return;
    }

    if (previewMode === "reading") {
      target.scrollIntoView({
        behavior: "smooth",
        block: readingFlow === "vertical" ? "start" : "nearest",
        inline: readingFlow === "horizontal" ? "start" : "nearest",
      });
    }

    setCurrentPage(pageNumber);
    setJumpValue("");
  };

  useEffect(() => {
    if (previewMode !== "reading" || pendingJump.current === null) return;
    const pageNumber = pendingJump.current;
    pendingJump.current = null;
    const frame = requestAnimationFrame(() => jumpToPage(pageNumber));
    return () => cancelAnimationFrame(frame);
  }, [previewMode]);

  const handleJumpSubmit = () => {
    if (previewMode !== "reading") {
      return;
    }

    const nextPage = Number(jumpValue);

    if (Number.isInteger(nextPage) && nextPage >= 1 && nextPage <= sheets.length) {
      jumpToPage(sheets[nextPage-1][0]);
    }
  };

  const handleZoomInput = (value: string) => {
    const nextZoom = Number(value);

    if (Number.isNaN(nextZoom)) {
      return;
    }

    onZoomChange(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextZoom)));
  };

  return (
    <div
      className={`document-workbench ${directoryExpanded ? "has-directory" : ""}`}
    >
      {directoryVisible ? (
        <button
          type="button"
          className={`directory-toggle ${directoryOpen ? "is-open" : ""}`}
          onClick={() => setDirectoryOpen((current) => !current)}
          aria-label={copy.toggleDirectory}
        >
          <span />
          <span />
          <span />
        </button>
      ) : null}

        <aside ref={directoryRef} className="directory-rail" aria-hidden={!directoryExpanded}>
          <div className="directory-rail-scroll">
            {directoryExpanded && <>
            <p className="directory-heading">{copy.toggleDirectory}</p>
            <OutlineTree nodes={outline} onJump={jumpToPage} />
            <p className="directory-heading">{copy.thumbnails}</p>
            <Document file={file} loading={null}>
              {pageNumbers.map((pageNumber) => (
                <button
                  key={pageNumber}
                  type="button"
                  className={`directory-thumb ${sheetIndex(pageNumber)===currentIndex ? "is-active" : ""}`}
                  disabled={sheetIndex(pageNumber)<0}
                  onClick={() => jumpToPage(pageNumber)}
                  tabIndex={directoryExpanded ? 0 : -1}
                >
                  <Page pageNumber={pageNumber} width={Math.max(20, Math.min(96, directorySize.width - 24))}
                    renderTextLayer={false} renderAnnotationLayer={false} loading={null} />
                  {language === "zh" ? `${copy.page}${pageNumber}${copy.pageSuffix}` : `${copy.page} ${pageNumber}`}
                </button>
              ))}
            </Document>
            </>}
          </div>
        </aside>

      <div className="document-stage">
        <div className="document-shell" ref={scrollRef}>
          <div
            className={`document-measure ${
              previewMode === "reading" && readingFlow === "horizontal"
                ? "is-horizontal-reading"
                : ""
            }`}
            ref={workspaceRef}
          >
            <Document
              file={file}
              loading={<div className="document-message">{copy.loadingPdf}</div>}
              error={<div className="document-message">{copy.loadPdfError}</div>}
              onLoadSuccess={handleDocumentLoaded}
            >
              {previewMode === "grid" ? (
                <div className="page-grid">
                  {pageNumbers.map((pageNumber) => (
                    <article
                      key={pageNumber}
                      className={`grid-thumb-card ${selectedPages.includes(pageNumber) ? "is-selected" : ""}`}
                    >
                      <button type="button" className="grid-thumb-canvas" aria-label={`${copy.readingMode} ${pageNumber}`} onClick={() => {
                        if(selectedOnly && selectedPages.length && !selectedPages.includes(pageNumber)) onShowAll();
                        pendingJump.current = pageNumber;
                        setCurrentPage(pageNumber);
                        onPreviewModeChange("reading");
                      }}>
                        <Page
                          pageNumber={pageNumber}
                          width={Math.round(150 * zoom)}
                          renderAnnotationLayer={false}
                          renderTextLayer={false}
                        />
                      </button>
                      <label className="grid-thumb-label">
                        <input type="checkbox" aria-label={`${copy.selectPage} ${pageNumber}`} checked={selectedPages.includes(pageNumber)} onChange={() => onTogglePage(pageNumber)} />
                        {language === "zh"
                          ? `${copy.page}${pageNumber}${copy.pageSuffix}`
                          : `${copy.page} ${pageNumber}`}
                      </label>
                    </article>
                  ))}
                </div>
              ) : (
                <div className={`page-stack is-${readingFlow}`}>
                  {sheets.map((numbers, index) => (
                    <PdfPageFrame
                      key={numbers.join("-")}
                      numbers={numbers}
                      index={index}
                      config={config}
                      appearance={appearance}
                      availableWidth={readingFlow === "horizontal" ? scrollSize.width - 48 : workspaceSize.width}
                      availableHeight={scrollSize.height}
                      zoom={zoom}
                      language={language}
                      ref={(element) => {
                        pageRefs.current[index] = element;
                      }}
                    />
                  ))}
                </div>
              )}
            </Document>
          </div>
        </div>

        <div className="preview-toolbar">
          <div className="toolbar-segment mode-segment">
            <button
              type="button"
              className={previewMode === "grid" ? "is-active" : ""}
              onClick={() => onPreviewModeChange("grid")}
            >
              {copy.gridMode}
            </button>
            <button
              type="button"
              className={previewMode === "reading" ? "is-active" : ""}
              onClick={() => onPreviewModeChange("reading")}
            >
              {copy.readingMode}
            </button>
          </div>

          <div className="toolbar-segment flow-segment">
            <button
              type="button"
              className={readingFlow === "vertical" ? "is-active" : ""}
              disabled={previewMode !== "reading"}
              onClick={() => onReadingFlowChange("vertical")}
            >
              {copy.verticalFlow}
            </button>
            <button
              type="button"
              className={readingFlow === "horizontal" ? "is-active" : ""}
              disabled={previewMode !== "reading"}
              onClick={() => onReadingFlowChange("horizontal")}
            >
              {copy.horizontalFlow}
            </button>
          </div>

          <div className="toolbar-jump">
            <button
              type="button"
              className="triangle-button"
              disabled={previewMode !== "reading" || currentIndex === 0}
              onClick={() => jumpToPage(sheets[currentIndex-1][0])}
              aria-label={copy.previousPage}
            >
              &#9664;
            </button>
            <input
              className="toolbar-jump-input"
              type="text"
              inputMode="numeric"
              value={jumpValue}
              disabled={previewMode !== "reading"}
              placeholder={
                language === "zh" ? `${currentIndex+1} / ${sheets.length} 张` : `${currentIndex+1} / ${sheets.length}`
              }
              onChange={(event) => setJumpValue(event.target.value.trim())}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  handleJumpSubmit();
                }
              }}
            />
            <button
              type="button"
              className="triangle-button"
              disabled={previewMode !== "reading" || currentIndex >= sheets.length-1}
              onClick={() => jumpToPage(sheets[currentIndex+1][0])}
              aria-label={copy.nextPage}
            >
              &#9654;
            </button>
          </div>

          <div className="toolbar-zoom">
            <span className="toolbar-label">{copy.zoom}</span>
            <input
              className="zoom-slider"
              type="range"
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step="0.05"
              value={zoom}
              onChange={(event) => handleZoomInput(event.target.value)}
            />
            <span className="zoom-value">{Math.round(zoom * 100)}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function OutlineTree({ nodes, onJump }: { nodes: PdfOutline[]; onJump: (page: number) => void }) {
  return <ul className="outline-tree">{nodes.map((node, index) => <li key={`${index}-${node.title}`}>
    <button type="button" title={node.title} disabled={node.pageNumber === null}
      onClick={() => { if (node.pageNumber !== null) onJump(node.pageNumber); }}>
      <span>{node.title}</span>{node.pageNumber !== null && <small>{node.pageNumber}</small>}
    </button>
    {node.children.length > 0 && <details open><summary aria-label={node.title} /><OutlineTree nodes={node.children} onJump={onJump} /></details>}
  </li>)}</ul>;
}
