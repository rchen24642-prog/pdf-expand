import { capacity } from "../utils/sheets";
import { createAdjustedPdf } from "../utils/exportPdf";
import type { Layout } from "../utils/library";
import { useEffect, useRef, useState } from "react";
import { FileImage, FileCode2, UploadCloud, X, ArrowRight } from "lucide-react";
import { pdfjs } from "react-pdf";
import { zipSync } from "fflate";
import DOMPurify from "dompurify";
import { parsePageSelection } from "../utils/mergePdf";
import { papers } from "../utils/paper";
import type { Paper } from "../types";
import type { PDFDocumentProxy } from "pdfjs-dist";

function download(bytes:Uint8Array, name:string, type:string) {
  const url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type}));
  const a=document.createElement("a");
  a.href=url;
  a.download=name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

async function renderPage(doc:PDFDocumentProxy, number:number, dpi:number, jpeg:boolean) {
  const page=await doc.getPage(number);
  const viewport=page.getViewport({scale:dpi/72});
  if(viewport.width*viewport.height>32000000 || Math.max(viewport.width,viewport.height)>16000) throw new RangeError();
  const canvas=document.createElement("canvas");
  canvas.width=Math.round(viewport.width);
  canvas.height=Math.round(viewport.height);
  try {
    await page.render({canvasContext:canvas.getContext("2d")!,viewport,background:"white"}).promise;
    const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(
      b=>b ? resolve(b) : reject(new Error()),jpeg ? "image/jpeg":"image/png",.92));
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    canvas.width=canvas.height=0;
    page.cleanup();
  }
}

function ImageExport({file,zh,layout}:{file:File; zh:boolean;layout?:Layout}) {
  const [expanded,setExpanded]=useState(false);
  const [doc,setDoc]=useState<PDFDocumentProxy>();
  const [range,setRange]=useState("");
  const [format,setFormat]=useState("png");
  const [dpi,setDpi]=useState(150);
  const [error,setError]=useState("");
  const [progress,setProgress]=useState("");
  const cancel=useRef(false);
  useEffect(()=>{
    let disposed=false;
    setDoc(undefined); setError("");
    let task:ReturnType<typeof pdfjs.getDocument> | undefined;
    file.arrayBuffer().then(data=>{
      if(disposed) return;
      task=pdfjs.getDocument({data});
      task.onPassword=()=>{setError(zh?"请先解除 PDF 密码。":"Unlock the PDF first."); void task?.destroy();};
      return task.promise.then(result=>{if(!disposed) setDoc(result);});
    }).catch(()=>setError(zh?"无法读取此 PDF。":"Cannot open PDF."));
    return ()=>{disposed=true; cancel.current=true; void task?.destroy();};
  },[file,zh]);
  const pages=doc && (range.trim()?parsePageSelection(range,doc.numPages):Array.from({length:doc.numPages},(_,i)=>i+1));
  const perSheet=expanded && layout?capacity(layout.config):1;
  const count=Math.ceil((pages?.length??0)/perSheet);
  async function convert(){
    if(!doc || !pages) return;
    setError("");
    cancel.current=false;
    const images:Record<string,Uint8Array>={};
    const base=file.name.replace(/\.pdf$/i,"").replace(/[^\p{L}\d_-]/gu,"_")||"pages";
    let size=0;
    let adjusted:ReturnType<typeof pdfjs.getDocument> | undefined;
    try {
      let input=doc;
      if(expanded && layout){
        setProgress(zh?"生成留白":"Applying layout");
        const data=await createAdjustedPdf(file,layout.config,layout.appearance,pages);
        if(cancel.current) return;
        adjusted=pdfjs.getDocument({data});
        input=await adjusted.promise;
      }
      for(let i=0;i<count;i++){
        const n=perSheet>1?i+1:pages[i];
        setProgress((i+1)+" / "+pages.length);
        const bytes=await renderPage(input,adjusted?i+1:n,dpi,format==="jpg");
        if(cancel.current) return;
        size+=bytes.length;
        if(size>150*1024*1024) throw new RangeError();
        const name=base+"-"+String(n).padStart(3,"0")+"."+format;
        if(count===1) download(bytes,name,format==="png"?"image/png":"image/jpeg");
        else images[name]=bytes;
      }
      if(count>1) download(zipSync(images,{level:0}),base+".zip","application/zip");
    } catch {
      setError(zh?"转换失败，请降低分辨率或分批选择页面。":"Try fewer pages or a lower resolution.");
    } finally { void adjusted?.destroy(); setProgress(""); }
  }
  return <>
    {doc && <fieldset disabled={!!progress}>
      {layout && <div className="segmented-control">
        <button className={!expanded?"is-active":""} onClick={()=>setExpanded(false)}>{zh?"合并原稿":"Original"}</button>
        <button className={expanded?"is-active":""} onClick={()=>setExpanded(true)}>{zh?"含留白和模板":"With layout"}</button>
      </div>}
      <label>{zh?"页码范围":"Pages"} · {doc.numPages} {zh?"页":"pages"}
        <input value={range} onChange={e=>setRange(e.target.value)} placeholder={zh?"全部页面，或输入 1-3, 5":"All pages or 1-3, 5"}/>
      </label>
      {pages===null && <small className="error-copy">{zh?"请检查页码范围":"Invalid page range"}</small>}
      <div className="pair">
        <label>{zh?"图片格式":"Format"}<select value={format} onChange={e=>setFormat(e.target.value)}>
          <option value="png">PNG · {zh?"无损":"Lossless"}</option><option value="jpg">JPG · {zh?"小文件":"Compact"}</option>
        </select></label>
        <label>{zh?"分辨率":"Resolution"}<select value={dpi} onChange={e=>setDpi(+e.target.value)}>
          {[96,150,300].map(v=><option key={v} value={v}>{v} DPI</option>)}
        </select></label>
      </div>
      <small>{zh?"每页一张图，多页自动打包为 ZIP。":"One image per page. Multiple pages download as a ZIP."}</small>
    </fieldset>}
    {error && <div className="error-copy" role="alert">{error}</div>}
    {progress ? <button className="secondary-button" onClick={()=>cancel.current=true}>{zh?"取消":"Cancel"} · {progress}</button> :
      <button disabled={!pages?.length} className="primary-button" onClick={convert}>{zh?"转换并下载":"Convert and download"} {pages?.length ? " · "+count+(zh?" 张":" images"):""}</button>}
  </>;
}

function HtmlExport({file,zh}:{file:File; zh:boolean}) {
  const [paper,setPaper]=useState<Paper>("A4");
  const [wide,setWide]=useState(false);
  const [margin,setMargin]=useState(12);
  const [body,setBody]=useState("");
  const [failed,setFailed]=useState(false);
  const frame=useRef<HTMLIFrameElement>(null);
  useEffect(()=>{
    if(file.size>12*1024*1024){setFailed(true);return;}
    file.text().then(raw=>{
      const cleaned=DOMPurify.sanitize("<div>"+raw+"</div>",{
        USE_PROFILES:{html:true}, FORBID_TAGS:["form","input","button","textarea","select","audio","video","link","meta","base"],
        FORBID_ATTR:["href","srcset","action","target","ping","autofocus","download","background"],
      });
      setBody(cleaned);
    }).catch(()=>setFailed(true));
  },[file]);
  const [w,h]=papers[paper];
  const size=(wide?h:w)+"mm "+(wide?w:h)+"mm";
  const html=`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'">
    <style>body{font:15px/1.6 system-ui;overflow-wrap:anywhere}img,table{max-width:100%}pre{white-space:pre-wrap}h1,h2,h3{break-after:avoid}tr,img{break-inside:avoid}</style>
    <body>${body}<style>@page{size:${size};margin:${margin}mm} @media print{body{margin:0;print-color-adjust:exact}}</style></body>`;
  return failed ? <p role="alert">{zh?"请使用 12 MB 以内的 HTML 文件。":"Use HTML under 12 MB."}</p> : <>
    <div className="pair">
      <label>{zh?"纸张":"Paper"}<select value={paper} onChange={e=>setPaper(e.target.value as Paper)}>
        {Object.keys(papers).map(v=><option key={v}>{v}</option>)}</select></label>
      <label>{zh?"方向":"Orientation"}<select value={+wide} onChange={e=>setWide(!!+e.target.value)}>
        <option value="0">{zh?"纵向":"Portrait"}</option><option value="1">{zh?"横向":"Landscape"}</option></select></label>
      <label>{zh?"页边距":"Margin"}<select value={margin} onChange={e=>setMargin(+e.target.value)}>
        {[0,8,12,20].map(n=><option value={n} key={n}>{n} mm</option>)}</select></label>
    </div>
    <iframe title="HTML preview" ref={frame} sandbox="allow-same-origin allow-modals" srcDoc={html}/>
    <small>{zh?"仅预览静态 HTML 和内嵌图片，脚本和外部资源已禁用。请在打印窗口选择「另存为 PDF」，以打印预览的分页为准。":"Static HTML and embedded images only. Scripts and external assets are blocked. Choose Save as PDF in the print dialog and check pagination."}</small>
    <button disabled={!body} className="primary-button" onClick={()=>frame.current?.contentWindow?.print()}>{zh?"打开打印预览":"Open print preview"}</button>
  </>;
}

export function Convert({zh,current,close,layout}:{layout:Layout;zh:boolean; current:File|null; close:()=>void}) {
  const [html,setHtml]=useState(false);
  const [version,bump]=useState(0);
  const [file,setFile]=useState<File|null>(current);
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{dialog.current?.showModal();},[]);
  return <dialog ref={dialog} onCancel={close} className="convert">
    <div className="source-header"><h2>{zh?"格式转换":"Convert"}</h2><button className="icon" aria-label="Close" onClick={close}><X/></button></div>
    <div className="segmented-control">
      <button className={!html?"is-active":""} onClick={()=>{setHtml(false);setFile(current);}}><FileImage/> PDF <ArrowRight/>{zh?"图片":"Image"}</button>
      <button className={html?"is-active":""} onClick={()=>{setHtml(true);setFile(null);}}><FileCode2/> HTML <ArrowRight/> PDF</button>
    </div>
    <label className="pick"><UploadCloud/>{file?.name || (zh?"选择本地文件":"Choose a local file")}
      <input type="file" accept={html?".html,.htm":".pdf"} onChange={e=>{bump(v=>v+1);setFile(e.target.files?.[0]??null);e.target.value="";}}/></label>
    {file && (html ? <HtmlExport key={file.name+file.lastModified+version} file={file} zh={zh}/> : <ImageExport layout={file===current?layout:undefined} key={file.name+file.lastModified+version} file={file} zh={zh}/>)}
  </dialog>;
}
