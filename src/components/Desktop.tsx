import { useEffect, useRef, useState } from "react";
import { MonitorDown, CircleCheck, X, WifiOff } from "lucide-react";

type InstallEvent=Event & {prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>};
let promptEvent:InstallEvent|null=null;
window.addEventListener("beforeinstallprompt",e=>{
  e.preventDefault();
  promptEvent=e as InstallEvent;
  window.dispatchEvent(new Event("desktop-ready"));
});

function verify(worker:ServiceWorker){
  return new Promise<boolean>(resolve=>{
    const channel=new MessageChannel();
    const finish=(ok:boolean)=>{clearTimeout(timeout);channel.port1.close();resolve(ok);};
    const timeout=setTimeout(()=>finish(false),6000);
    channel.port1.onmessage=e=>finish(e.data===true);
    worker.postMessage("check-offline",[channel.port2]);
  });
}

export function Desktop({zh}:{zh:boolean}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [installed,setInstalled]=useState(matchMedia("(display-mode: standalone)").matches);
  const [ready,setReady]=useState<boolean|null>(null);
  const [canInstall,setCanInstall]=useState(!!promptEvent);
  const [update,setUpdate]=useState(false);
  const [attempt,retry]=useState(0);
  const [online,setOnline]=useState(navigator.onLine);
  const enabled=import.meta.env.PROD && location.protocol!=="file:";
  useEffect(()=>{
    if(!enabled) return;
    let active=true;
    const refresh=()=>setOnline(navigator.onLine);
    const installedNow=()=>{setInstalled(true);promptEvent=null;setCanInstall(false);};
    const installReady=()=>setCanInstall(true);
    window.addEventListener("desktop-ready",installReady);
    window.addEventListener("appinstalled",installedNow);
    window.addEventListener("online",refresh);
    window.addEventListener("offline",refresh);
    async function register(){
      setReady(null);
      try {
        const reg=await navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"});
        const watch=()=>{
          const next=reg.installing;
          next?.addEventListener("statechange",()=>{
            if(active && next.state==="installed" && reg.active) setUpdate(true);
          });
        };
        watch();
        reg.addEventListener("updatefound",watch);
        if(reg.waiting && reg.active && active) setUpdate(true);
        const timeout=new Promise<never>((_,reject)=>setTimeout(reject,30000));
        const current=await Promise.race([navigator.serviceWorker.ready,timeout]);
        const ok=!!current.active && await verify(current.active);
        if(active) setReady(ok);
      } catch {if(active) setReady(false);}
    }
    void register();
    return ()=>{
      active=false;
      window.removeEventListener("desktop-ready",installReady);
      window.removeEventListener("appinstalled",installedNow);
      window.removeEventListener("online",refresh);
      window.removeEventListener("offline",refresh);
    };
  },[attempt,enabled]);
  if(!enabled) return null;
  async function install(){
    if(!promptEvent) return;
    const event=promptEvent;
    promptEvent=null;
    setCanInstall(false);
    try {await event.prompt();await event.userChoice;} catch {dialog.current?.showModal();}
  }
  const status=ready===null?(zh?"正在准备离线资源…":"Preparing offline access…"):
    ready?(zh?"已可离线使用":"Ready offline"):(zh?"离线资源未就绪":"Offline files unavailable");
  const label=update?(zh?"有更新":"Update"):!online?(zh?"离线":"Offline"):
    installed?status:(zh?"安装应用":"Install app");
  return <>
    <button className="icon desktop-launch" title={status} aria-label={label} onClick={()=>dialog.current?.showModal()}>
      {!online?<WifiOff/>:installed && ready?<CircleCheck/>:<MonitorDown/>}<span>{label}</span>
    </button>
    <dialog ref={dialog} className="convert desktop">
      <div className="source-header"><h2>PDF Expand</h2><button className="icon" aria-label={zh?"关闭":"Close"} onClick={()=>dialog.current?.close()}><X/></button></div>
      <strong role="status">{status}</strong>
      {ready===false && <button className="secondary-button" onClick={()=>retry(n=>n+1)}>{zh?"联网后重试":"Retry online"}</button>}
      {update && <p>{zh?"新版已下载。暂存后关闭所有 PDF Expand 窗口和标签页，重新打开即可更新。":"Save drafts and close all app windows and tabs to update."}</p>}
      {!installed && (canInstall?<button className="primary-button" onClick={install}>{zh?"安装到电脑":"Install on this computer"}</button>:
        <p>{zh?"在 Mac 或 Windows 的 Chrome 中，点击右上角菜单 → 投放、保存和分享 → 将网页安装为应用。已安装过可直接打开应用。":"In desktop Chrome, choose Cast, save, and share → Install page as app. If installed, launch the app directly."}</p>)}
      <small>{zh?"首次使用请保持联网，直到显示「已可离线使用」。暂存和模板仅属于此电脑的当前浏览器，不会同步到其他设备。":"Stay connected until ready. Drafts and templates stay in this browser profile on this computer."}</small>
    </dialog>
  </>;
}
