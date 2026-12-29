import { useState } from "react";
import { messages } from "../messages";
import type { Language, PdfSource } from "../types";

type Props = {
  sources: PdfSource[];
  language: Language;
  busy: boolean;
  error: string;
  onReplace: (id: string, file: File) => void;
  onAdd: (files: File[]) => void;
  onChange: (sources: PdfSource[]) => void;
};

export function SourceList({ sources, language, busy, error, onReplace, onAdd, onChange }: Props) {
  const copy = messages[language];
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const move = (from: number, to: number) => {
    if (busy || from < 0 || to < 0 || to >= sources.length || from === to) return;
    const next = [...sources];
    next.splice(to, 0, next.splice(from, 1)[0]);
    onChange(next);
  };
  return <section className="panel-card source-section">
    <div className="source-header">
      <span className="label-title">{copy.documents} <span className="count-pill">{sources.length}</span></span>
      <label className={`primary-upload small-upload ${busy ? "is-disabled" : ""}`}>
        {copy.addPdfs}
        <input type="file" accept=".pdf,application/pdf" multiple disabled={busy} onChange={(event) => {
          onAdd(Array.from(event.target.files ?? []));
          event.target.value = "";
        }} />
      </label>
    </div>
    <p className="section-copy">{copy.sortHint}</p>
    <ol className="source-list">
      {sources.map((source, index) => <li key={source.id} draggable={!busy}
        className={`source-item ${draggedId === source.id ? "is-dragging" : ""}`}
        onDragStart={(event) => { setDraggedId(source.id); event.dataTransfer.setData("text/plain", source.id); event.dataTransfer.effectAllowed = "move"; }}
        onDragEnd={() => setDraggedId(null)}
        onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; }}
        onDrop={(event) => { event.preventDefault(); move(sources.findIndex((item) => item.id === event.dataTransfer.getData("text/plain")), index); setDraggedId(null); }}>
        <span className="drag-handle" aria-hidden="true">⠿</span>
        <div className="source-name"><strong title={source.file.name}>{source.file.name}</strong><small>{source.pageCount} {language === "zh" ? "页" : "pages"}</small></div>
        <div className="source-buttons">
          <label className="replace">{language === "zh" ? "替换" : "Replace"}
            <input disabled={busy} type="file" accept=".pdf,application/pdf" onChange={e => {
              const file = e.target.files?.[0];
              if (file) onReplace(source.id, file);
              e.target.value = "";
            }}/>
          </label>
          <button type="button" disabled={busy || index === 0} aria-label={`${copy.moveUp}: ${source.file.name}`} onClick={() => move(index, index - 1)}>↑</button>
          <button type="button" disabled={busy || index === sources.length - 1} aria-label={`${copy.moveDown}: ${source.file.name}`} onClick={() => move(index, index + 1)}>↓</button>
          <button type="button" disabled={busy} aria-label={`${copy.remove}: ${source.file.name}`} onClick={() => onChange(sources.filter((item) => item.id !== source.id))}>×</button>
        </div>
      </li>)}
    </ol>
    {busy && <p className="section-copy" role="status">{copy.processing}</p>}
    {error && <p className="error-copy" role="alert">{error}</p>}
  </section>;
}
