// VERSION and FILES are generated from the final bundle. Never cache user documents.
const root=self.registration.scope;
const prefix="pdfexpand:"+root+":";
const current=prefix+VERSION;
const assets=FILES.map(path=>new URL(path,root).href);
const shell=new URL("index.html",root).href;
self.addEventListener("install",event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(current);
    await Promise.all(assets.map(async url=>{
      if(url===shell){
        await cache.put(url,new Response(INDEX,{headers:{"Content-Type":"text/html; charset=utf-8"}}));
        return;
      }
      const res=await fetch(url,{cache:"reload",credentials:"same-origin"});
      if(!res.ok || res.redirected || res.headers.get("content-type")?.includes("text/html")) {
        throw Error("App resource unavailable: "+url);
      }
      await cache.put(url,res);
    }));
  })());
});
// The new version waits for open windows to close. Never reload an unsaved document.
self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()) {
      if(key.startsWith(prefix) && key!==current) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener("fetch",event=>{
  const req=event.request;
  if(req.method!=="GET") return;
  const url=new URL(req.url);
  const home=req.mode==="navigate" && (url.origin+url.pathname===root || url.origin+url.pathname===shell);
  if(!home && !assets.includes(req.url)) return;
  event.respondWith((async()=>{
    const cache=await caches.open(current);
    return (await cache.match(home?shell:req.url)) || fetch(req);
  })());
});
self.addEventListener("message",event=>{
  if(event.data!=="check-offline" || !event.ports[0]) return;
  event.waitUntil((async()=>{
    const cache=await caches.open(current);
    const entries=await cache.keys();
    const names=new Set(entries.map(entry=>entry.url));
    event.ports[0].postMessage(assets.every(url=>names.has(url)));
  })());
});
