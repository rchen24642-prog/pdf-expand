import { useState } from "react";
import { pdfjs } from "react-pdf";
import { messages } from "../messages";
import type {
  AppearanceConfig,
  ExpansionConfig,
  Language,
  PreviewMode,
  ReadingFlow,
  PdfOutline,
} from "../types";
import { exportAdjustedPdf } from "../utils/exportPdf";
import { PdfDocumentView } from "./PdfDocumentView";
import { parsePageSelection } from "../utils/mergePdf";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

type PdfWorkspaceProps = {
  file: File;
  outline: PdfOutline[];
  pageCount: number;
  busy: boolean;
  config: ExpansionConfig;
  appearance: AppearanceConfig;
  readingFlow: ReadingFlow;
  onReadingFlowChange: (flow: ReadingFlow) => void;
  language: Language;
};

export function PdfWorkspace({
  file,
  outline,
  pageCount,
  busy,
  config,
  appearance,
  readingFlow,
  onReadingFlowChange,
  language,
}: PdfWorkspaceProps) {
  const copy = messages[language];
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<"ready" | "progress" | "success" | "error">("ready");
  const exportMessage = exportStatus === "progress" ? copy.exportInProgress
    : exportStatus === "success" ? copy.exportSuccess
    : exportStatus === "error" ? copy.exportError : copy.exportReady;
  const [zoom, setZoom] = useState(1);
  const [previewMode, setPreviewMode] = useState<PreviewMode>("reading");
  const [exportMode, setExportMode] = useState<"all" | "selected">("all");
  const [selectedPages, setSelectedPages] = useState<number[]>([]);
  const [range, setRange] = useState("");
  const [rangeError, setRangeError] = useState(false);
  const [rangeDirty, setRangeDirty] = useState(false);
  const togglePage = (pageNumber: number) => {
    setExportMode("selected");
    setSelectedPages((current) => current.includes(pageNumber)
      ? current.filter((page) => page !== pageNumber)
      : [...current, pageNumber].sort((a, b) => a - b));
    setRange("");
    setRangeError(false);
    setRangeDirty(false);
  };
  const applyRange = () => {
    const pages = parsePageSelection(range, pageCount);
    setRangeError(pages === null);
    if (pages) { setSelectedPages(pages); setExportMode("selected"); setRangeDirty(false); }
  };

  const handleExport = async () => {
    try {
      setIsExporting(true);
      setExportStatus("progress");
      await exportAdjustedPdf(file, config, appearance, exportMode === "selected" ? selectedPages : undefined, outline);
      setExportStatus("success");
    } catch (error) {
      console.error(error);
      setExportStatus("error");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="workspace-shell">
      <div className="workspace-topbar">
        <div className="workspace-heading">
          <div>
            <p className="eyebrow">{copy.viewer}</p>
            <h2>{file.name}</h2>
          </div>
          <p className="workspace-copy">{copy.previewReady}</p>
        </div>

        <div className="workspace-actions">
          <button
            type="button"
            className="primary-button"
            onClick={handleExport}
            disabled={isExporting || busy || (exportMode === "selected" && (rangeError || rangeDirty || !selectedPages.length))}
          >
            {isExporting ? copy.exportInProgress : copy.exportPdf}
          </button>
          <p className="export-copy" role="status">{exportMessage}</p>
        </div>
      </div>

      <div className="export-selection">
        <strong className="sheet-count">{language==="zh"?"成品 ":"Output "}{Math.ceil((exportMode==="selected"?selectedPages.length:pageCount)/(config.perSheet??1))}{language==="zh"?" 张":" sheets"}</strong>
        <div className="toolbar-segment">
          <button type="button" className={exportMode === "all" ? "is-active" : ""} onClick={() => { setExportMode("all"); setRangeError(false); }}>{copy.allPages}</button>
          <button type="button" className={exportMode === "selected" ? "is-active" : ""} onClick={() => setExportMode("selected")}>{copy.selectedPages} ({selectedPages.length}/{pageCount})</button>
        </div>
        {exportMode === "selected" && <>
          <input aria-label={copy.rangeHint} placeholder={copy.rangeHint} value={range} onChange={(event) => { setRange(event.target.value); setRangeError(false); setRangeDirty(true); }} onKeyDown={(event) => { if (event.key === "Enter") applyRange(); }} />
          <button type="button" className="text-button" onClick={applyRange}>{copy.apply}</button>
          <button type="button" className="text-button" onClick={() => { setSelectedPages(Array.from({ length: pageCount }, (_, i) => i + 1)); setRange(""); setRangeError(false); setRangeDirty(false); }}>{copy.selectAll}</button>
          <button type="button" className="text-button" onClick={() => { setSelectedPages([]); setRange(""); setRangeError(false); setRangeDirty(false); }}>{copy.clearSelection}</button>
        </>}
        {rangeError && <span role="alert" className="error-copy">{copy.invalidRange}</span>}
      </div>

      <PdfDocumentView
        file={file}
        outline={outline}
        selectedPages={selectedPages}
        selectedOnly={exportMode==="selected"}
        onShowAll={()=>setExportMode("all")}
        onTogglePage={togglePage}
        config={config}
        appearance={appearance}
        readingFlow={readingFlow}
        previewMode={previewMode}
        onPreviewModeChange={setPreviewMode}
        onReadingFlowChange={onReadingFlowChange}
        language={language}
        zoom={zoom}
        onZoomChange={setZoom}
      />
    </div>
  );
}
