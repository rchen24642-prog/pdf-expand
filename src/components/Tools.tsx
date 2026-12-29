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

function NumberField({label,value,min,max,set}:{label:string;value:number;min:number;max:number;set:(n:number)=>void}){
  const [draft,edit]=useState("");
  const [focused,focus]=useState(false);
  function update(raw:string){
    edit(raw);
    if(raw!=="") set(Math.min(max,Math.max(min,Math.round(Number(raw)))));
  }
  return <label className="sheet-field">{label}
    <input type="number" min={min} max={max} step={1} value={focused?draft:value}
      onFocus={e=>{edit(String(value));focus(true);e.target.select();}}
      onBlur={()=>focus(false)} onChange={e=>update(e.target.value)}
      onKeyDown={e=>{if(e.key==="Enter") e.currentTarget.blur();}}/>
  </label>;
}

export function PaperOptions({zh,c,change}:{zh:boolean;c:ExpansionConfig;change:(c:ExpansionConfig)=>void}) {
  const n=c.perSheet??1;
  const patch=(values:Partial<ExpansionConfig>)=>change({...c,...values});
  const fixed={paper:c.paper??"A4" as Paper,mode:"fit-frame" as const};
  const orientation=c.orientation??"portrait";
  const wide=orientation==="landscape";
  return <div className="paper-options">
    <label className="field">{zh?"成品纸张":"Output paper"}
      <select value={c.paper??""} onChange={e=>patch({paper:e.target.value as Paper||undefined,
        mode:e.target.value?"fit-frame":"keep-content",note:e.target.value?c.note:undefined,perSheet:e.target.value?n:1})}>
        <option value="" disabled={n>1}>{zh?"按原稿自由扩展":"Flexible"}</option>
        {Object.entries(papers).map(([name,dims])=><option key={name} value={name}>{name}　{(wide?[...dims].reverse():dims).join(" × ")} mm</option>)}
      </select>
    </label>
    <div className="segmented-control paper-direction">{(["portrait","landscape","auto"] as const).map((v,i)=>
      <button key={v} className={c.paper&&orientation===v?"is-active":""} onClick={()=>patch({...fixed,orientation:v})}>
        {(zh?["纵向纸张","横向纸张","随原稿"]:["Portrait","Landscape","Auto"])[i]}</button>)}</div>
    <div className="sheet-options">
      <NumberField label={zh?"每张页数":"Pages per sheet"} value={n} min={1} max={4}
        set={perSheet=>patch({...(perSheet>1?fixed:{}),perSheet})}/>
      <div className="layout-choices">{[1,2,3,4].map(count=>
        <button key={count} aria-pressed={n===count} onClick={()=>patch({...(count>1?fixed:{}),perSheet:count})}>
          <span style={{gridTemplateColumns:"1fr ".repeat(count===4?2:wide?count:1),aspectRatio:wide?"1.45":"0.73"}}>
            {Array.from({length:count},(_,i)=><i key={i}/>)}
          </span>{count}
        </button>)}</div>
      {n>1 && <NumberField label={zh?"等间距 (mm)":"Gap (mm)"} value={c.gapMm??5} min={0} max={30} set={gapMm=>patch({gapMm})}/>}
      <NumberField label={zh?"原稿大小 (%)":"Content size (%)"} value={c.scalePercent??100} min={10} max={100} set={scalePercent=>patch({scalePercent})}/>
      <input aria-label={zh?"调整原稿大小":"Scale content"} type="range" min="10" max="100" value={c.scalePercent??100} onChange={e=>patch({scalePercent:+e.target.value})}/>
      <small>{!c.paper?(zh?"多页或指定方向时默认使用 A4。":"Multi-page or oriented sheets default to A4."):
        (zh?"100% 等比适应可用空间，末张保留空位。":"100% fits the available space. Empty slots are kept.")}</small>
    </div>
    <label className="checkbox-row"><input type="checkbox" checked={!!c.numberPages} onChange={e=>patch({numberPages:e.target.checked})}/>
      {zh?"添加成品页码":"Number output sheets"}</label>
    {c.numberPages && <>
      <NumberField label={zh?"起始页码":"Start at"} value={c.numberStart??1} min={1} max={9999} set={numberStart=>patch({numberStart})}/>
      <div className="segmented-control">{(["left","center","right"] as const).map((position,i)=>
        <button key={position} className={(c.numberPosition??"center")===position?"is-active":""} onClick={()=>patch({numberPosition:position})}>
          {(zh?["左下","居中","右下"]:["Left","Center","Right"])[i]}</button>)}</div>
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
