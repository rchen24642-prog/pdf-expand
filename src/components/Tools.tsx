import { useEffect, useState } from "react";
import { Settings, Sun, Moon, Monitor, Check, X, Folder, PanelsTopLeft, Scan, PaintBucket, Square, ArrowLeftRight } from "lucide-react";
import { papers, notes } from "../utils/paper";
import type { ExpansionConfig, Note, Paper } from "../types";

const colors=["#6558d3","#2369c7","#08796e","#a14b75","#af591c","#475466"];
const modes=[Sun,Moon,Monitor];
function preference(key:string, fallback:string) {
  try {return localStorage.getItem("expand."+key)??fallback;} catch {return fallback;}
}

export function SettingsMenu({zh}:{zh:boolean}) {
  const [shown,show]=useState(false);
  const [color,setColor]=useState(()=>preference("color",colors[0]));
  const [mode,setMode]=useState(()=>Number(preference("mode","0")));
  useEffect(()=>{
    const root=document.documentElement;
    const media=matchMedia("(prefers-color-scheme: dark)");
    const sync=()=>root.dataset.theme=mode===1 || (mode===2 && media.matches)?"dark":"light";
    sync();
    root.style.setProperty("--accent",color);
    try {
      localStorage.setItem("expand.color",color);
      localStorage.setItem("expand.mode",String(mode));
    } catch { /* Preferences remain active in memory. */ }
    media.addEventListener("change",sync);
    return ()=>media.removeEventListener("change",sync);
  },[mode,color]);
  useEffect(()=>{
    const hide=(e:KeyboardEvent)=>{if(e.key==="Escape")show(false);};
    document.addEventListener("keydown",hide);
    return ()=>document.removeEventListener("keydown",hide);
  },[]);
  return <>
    <button aria-expanded={shown} aria-label={zh?"设置":"Settings"} className="icon" onClick={()=>show(!shown)}><Settings/></button>
    <span className="avatar">R</span>
    {shown && <>
      <div className="dismiss" onClick={()=>show(false)}/>
      <section className="prefs">
        <div className="source-header"><h2>{zh?"外观设置":"Appearance"}</h2><button aria-label="Close" className="icon" onClick={()=>show(false)}><X/></button></div>
        <strong>{zh?"显示模式":"Mode"}</strong>
        <div className="segmented-control">{modes.map((Icon,i)=>
          <button key={i} className={mode===i?"is-active":""} onClick={()=>setMode(i)}><Icon/>{(zh?["白天","黑夜","跟随系统"]:["Light","Dark","System"])[i]}</button>)}</div>
        <strong>{zh?"主题色":"Accent"}</strong>
        <div className="colors">{colors.map(c=><button key={c} aria-label={c} aria-pressed={color===c} style={{background:c}} onClick={()=>setColor(c)}>{color===c&&<Check/>}</button>)}</div>
        <small>{zh?"仅改变界面，保留 PDF 原色。":"Theme changes do not affect PDF colors."}</small>
      </section>
    </>}
  </>;
}

const tools=[Folder,PanelsTopLeft,Scan,PaintBucket,Square,ArrowLeftRight];
export function Rail({zh,tab,setTab,convert}:{zh:boolean;tab:number;setTab:(n:number)=>void;convert:()=>void}) {
  return <nav className="rail">{tools.map((Icon,i)=><button key={i} aria-pressed={tab===i}
    onClick={()=>i===5?convert():setTab(tab===i?-1:i)}>
    <Icon/>{(zh?["文件","模板","留白","背景","边框","转换"]:["Files","Layouts","Margins","Fill","Border","Convert"])[i]}</button>)}</nav>;
}

export function PaperOptions({zh,c,change}:{zh:boolean;c:ExpansionConfig;change:(c:ExpansionConfig)=>void}) {
  return <div className="paper-options">
    <label className="field">{zh?"成品纸张":"Output paper"}
      <select value={c.paper??""} onChange={e=>change({...c,paper:e.target.value as Paper||undefined,
        mode:"fit-frame",note:e.target.value?c.note:undefined})}>
        <option value="">{zh?"按原稿自由扩展":"Flexible"}</option>
        {Object.entries(papers).map(([name,dims])=><option key={name} value={name}>{name}　{dims.join(" × ")} mm</option>)}
      </select>
    </label>
    {c.paper && <>
      <div className="segmented-control">{(["portrait","landscape","auto"] as const).map((v,i)=>
        <button key={v} className={(c.orientation??"portrait")===v?"is-active":""} onClick={()=>change({...c,orientation:v})}>
          {(zh?["纵向","横向","随原稿"]:["Portrait","Landscape","Auto"])[i]}</button>)}</div>
      <small>{zh?"按成品尺寸等比排入，边距为最小值。":"Fits proportionally inside minimum margins."}</small>
    </>}
    {c.note && <div className="source-header"><b>{notes[c.note][zh?0:1]}</b>
      <button className="text-button" onClick={()=>change({...c,note:undefined})}>{zh?"移除分区":"Remove guides"}</button></div>}
    {c.note==="binder" && <small>{zh?"左侧至少留 15 mm 装订边，不印孔位。":"At least 15 mm for binding. No punch marks."}</small>}
    {c.note==="cornell" && <small>{zh?"左侧写提示，右侧记要点，底部做总结。":"Cues on the left, notes on the right, summary below."}</small>}
  </div>;
}

export function NoteCards({zh,apply}:{zh:boolean;apply:(note:Note)=>void}) {
  return <div className="note-cards">{(Object.keys(notes) as Note[]).map(note=>
    <button key={note} onClick={()=>apply(note)}>
      <span className={"mini "+note}><i/></span>{notes[note][zh?0:1]}
    </button>)}</div>;
}
