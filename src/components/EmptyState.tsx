import { Home, Files, LayoutTemplate, ArrowLeftRight, Search, FileText } from "lucide-react";
import { NoteCards } from "./Tools";
import type { Note } from "../types";
import { useState } from "react";
import type { Entry } from "../utils/library";
import { PRESETS } from "../constants";
import type { PresetId } from "../types";

type Props = {
  zh: boolean;
  convert:()=>void;
  applyNote: (note:Note)=>void;
  entries: Entry[];
  busy: boolean;
  hasFiles: boolean;
  onFileChange: (files: File[]) => void;
  onOpen: (entry: Entry) => void;
  onDelete: (entry: Entry) => void;
  onPreset: (id: PresetId) => void;
};

export function EmptyState({ zh, convert, applyNote, entries, busy, hasFiles, onFileChange, onOpen, onDelete, onPreset }: Props) {
  const [tab, setTab] = useState(0);
  const [search,setSearch]=useState("");
  const [drag, setDrag] = useState(false);
  const items = entries.filter(item => item.kind === (tab===2?"template":"draft") && item.name.toLowerCase().includes(search.trim().toLowerCase()));
  const titles = zh ? ["右侧笔记", "双侧批注", "四周留白"] : ["Right notes", "Side margins", "All sides"];
  const sections=zh?["首页","我的文件","我的模板","格式转换"]:["Home","Files","Templates","Convert"];
  return <div className="library-shell">
    <nav className="library-nav">{[Home,Files,LayoutTemplate,ArrowLeftRight].map((Icon,i)=>
      <button key={i} aria-pressed={i===tab} onClick={()=>{if(i===3)convert();else{setTab(i);setSearch("");}}}>
        <Icon/>{sections[i]}</button>)}</nav>
    <main className="home" onDragOver={e=>{e.preventDefault();setDrag(true);}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);onFileChange(Array.from(e.dataTransfer.files));}}>
    <div className="library-top">
      <h1>{tab===0?(zh?"最近编辑":"Recent"):sections[tab]}</h1>
      <label className="search"><Search/><input type="search" placeholder={zh?"搜索名称":"Search"} value={search} onChange={e=>setSearch(e.target.value)}/></label>
    <label className={'import-bar' + (drag ? ' dragging' : '')}
      >
      <span className="primary-button">{zh ? "＋ 添加 PDF" : "+ Add PDFs"}</span>
      <input type="file" accept=".pdf,application/pdf" multiple disabled={busy} onChange={e => {
        onFileChange(Array.from(e.target.files ?? [])); e.target.value = "";
      }}/>
    </label>
    </div>
    <p className="hint">{hasFiles ? (zh ? "新文件将追加到当前工作区。" : "Files will be appended to the current workspace.") :
      (zh ? "暂存和模板仅保存在此浏览器中，清除网站数据会一并删除。" : "Drafts and templates are local to this browser. Clearing site data removes them.")}</p>
    {items.length ? <div className="tiles">{items.map(entry =>
      <div className="tile" key={entry.name}>
        <button disabled={busy} onClick={() => onOpen(entry)}>
          <span className="cover">{entry.cover?<img src={entry.cover} alt=""/>:<FileText/>}</span>
          <strong>{entry.name}</strong>
          <small>{entry.pages ? entry.pages + (zh ? " 页 · " : " pages · ") : ""}
            {new Date(entry.updated).toLocaleDateString()} · {entry.pages ? (zh ? "继续编辑" : "Resume") : (zh ? "套用模板" : "Apply")}</small>
        </button>
        <button disabled={busy} aria-label={(zh ? "删除 " : "Delete ") + entry.name} onClick={() => onDelete(entry)}>×</button>
      </div>)}</div> :
      <div className="blank"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#8079bf" strokeWidth="1.7" aria-hidden="true"><path d="M5 5q0-2 2-2h4l2 3h7q2 0 2 2v7q0 2-2 2H7q-2 0-2-2ZM2 9v9q0 3 3 3h11"/></svg>
        {search ? (zh?"没有找到匹配项":"No matches") : tab!==2 ? (zh ? "暂无暂存文件，在工作区点击「暂存」即可稍后继续。" : "Save a draft in the workspace to resume later.") :
          (zh ? "暂无模板，在工作区点击「保存模板」即可复用留白设置。" : "Save a template in the workspace to reuse a layout.")}</div>}
    {tab!==1 && <>
    <h2>{zh?"笔记模板":"Note templates"}</h2>
    <NoteCards zh={zh} apply={applyNote}/>
    <h2>{zh ? "常用布局" : "Quick layouts"}</h2>
    <div className="tiles">{(["right-20","left-right-15","all-10"] as const).map((id,i) =>
      <div className="tile" key={id}><button disabled={busy} onClick={() => onPreset(id)}>
        <i className={"diagram d"+i}/><strong>{titles[i]}</strong><small>{PRESETS[id].right}%</small>
      </button></div>)}</div>
    </>}
  </main></div>;
}
