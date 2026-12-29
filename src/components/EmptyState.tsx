import { useState } from "react";
import type { Entry } from "../utils/library";
import { PRESETS } from "../constants";
import type { PresetId } from "../types";

type Props = {
  zh: boolean;
  entries: Entry[];
  busy: boolean;
  hasFiles: boolean;
  onFileChange: (files: File[]) => void;
  onOpen: (entry: Entry) => void;
  onDelete: (entry: Entry) => void;
  onPreset: (id: PresetId) => void;
};

function Papers() {
  return <svg viewBox="0 0 180 90" width="172" aria-hidden="true" fill="#9382dc">
    <path d="M12 11q0 9 8 9-8 0-8 9 0-9-8-9 8 0 8-9M161 4q0 11 11 11-11 0-11 11 0-11-11-11 11 0 11-11"/>
    <g stroke="#625797" strokeLinejoin="round">
      <rect x="24" y="26" width="74" height="54" rx="9" fill="#c1e9dc" transform="rotate(-18 61 53)"/>
      <rect x="44" y="13" width="79" height="55" rx="9" fill="#ffe5b6" transform="rotate(-6 84 40)"/>
      <g transform="rotate(10 107 48)">
        <rect x="69" y="24" width="78" height="55" rx="9" fill="#5549a4"/>
        <rect x="67" y="21" width="78" height="55" rx="9" fill="#e4e0ff"/>
        <g fill="none" stroke="#5549a4" strokeWidth="2.3" strokeLinecap="round">
          <rect x="91" y="34" width="30" height="29" rx="3"/>
          <path d="M110 35v27" strokeDasharray="3 4"/><path d="M97 42h7m-7 6h7m-7 6h4"/>
        </g>
      </g>
    </g>
  </svg>;
}

export function EmptyState({ zh, entries, busy, hasFiles, onFileChange, onOpen, onDelete, onPreset }: Props) {
  const [tab, setTab] = useState<Entry["kind"]>("draft");
  const [drag, setDrag] = useState(false);
  const items = entries.filter(item => item.kind === tab);
  const titles = zh ? ["右侧笔记", "双侧批注", "四周留白"] : ["Right notes", "Side margins", "All sides"];
  return <main className="home">
    <div className="intro">
      <div><h1>{zh ? "我的 PDF" : "My PDFs"}</h1>
        <p>{zh ? "合并讲义，给每一页留出写笔记的空间。" : "Combine documents and make room for notes on every page."}</p>
      </div><Papers/>
    </div>
    <label className={'import-bar' + (drag ? ' dragging' : '')}
      onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
      onDrop={e => { e.preventDefault(); setDrag(false); onFileChange(Array.from(e.dataTransfer.files)); }}>
      <svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.7" aria-hidden="true"><path d="M14 2H5v20h14V7l-5-5v5h5M8 12h8m-8 4h6"/></svg>
      {zh ? "拖入一个或多个 PDF 文件" : "Drop one or more PDFs here"}
      <span className="primary-button">{zh ? "＋ 添加 PDF" : "+ Add PDFs"}</span>
      <input type="file" accept=".pdf,application/pdf" multiple disabled={busy} onChange={e => {
        onFileChange(Array.from(e.target.files ?? [])); e.target.value = "";
      }}/>
    </label>
    <p className="hint">{hasFiles ? (zh ? "新文件将追加到当前工作区。" : "Files will be appended to the current workspace.") :
      (zh ? "暂存和模板仅保存在此浏览器中，清除网站数据会一并删除。" : "Drafts and templates are local to this browser. Clearing site data removes them.")}</p>
    <div className="tabs">{(["draft", "template"] as const).map(kind =>
      <button key={kind} aria-pressed={tab === kind} onClick={() => setTab(kind)}>
        {kind === "draft" ? (zh ? "暂存文件" : "Drafts") : (zh ? "我的模板" : "Templates")}
        <span className="count-pill">{entries.filter(e => e.kind === kind).length}</span>
      </button>)}</div>
    {items.length ? <div className="tiles">{items.map(entry =>
      <div className="tile" key={entry.name}>
        <button disabled={busy} onClick={() => onOpen(entry)}>
          <strong>{entry.name}</strong>
          <small>{entry.pages ? entry.pages + (zh ? " 页 · " : " pages · ") : ""}
            {new Date(entry.updated).toLocaleDateString()} · {entry.pages ? (zh ? "继续编辑" : "Resume") : (zh ? "套用模板" : "Apply")}</small>
        </button>
        <button disabled={busy} aria-label={(zh ? "删除 " : "Delete ") + entry.name} onClick={() => onDelete(entry)}>×</button>
      </div>)}</div> :
      <div className="blank"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#8079bf" strokeWidth="1.7" aria-hidden="true"><path d="M5 5q0-2 2-2h4l2 3h7q2 0 2 2v7q0 2-2 2H7q-2 0-2-2ZM2 9v9q0 3 3 3h11"/></svg>
        {tab === "draft" ? (zh ? "暂无暂存文件，在工作区点击「暂存」即可稍后继续。" : "Save a draft in the workspace to resume later.") :
          (zh ? "暂无模板，在工作区点击「保存模板」即可复用留白设置。" : "Save a template in the workspace to reuse a layout.")}</div>}
    <h2>{zh ? "常用布局" : "Quick layouts"}</h2>
    <div className="tiles">{(["right-20","left-right-15","all-10"] as const).map((id,i) =>
      <div className="tile" key={id}><button disabled={busy} onClick={() => onPreset(id)}>
        <i className={"diagram d"+i}/><strong>{titles[i]}</strong><small>{PRESETS[id].right}%</small>
      </button></div>)}</div>
  </main>;
}
