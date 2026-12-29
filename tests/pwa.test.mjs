import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import vm from "node:vm";

const dist=name=>readFileSync("dist/"+name);
test("desktop manifest uses standalone launch and correctly sized icons",()=>{
  const manifest=JSON.parse(dist("manifest.webmanifest"));
  assert.equal(manifest.display,"standalone");
  assert.equal(manifest.start_url,"./");
  for(const icon of manifest.icons){
    const file=dist(icon.src);
    assert.equal(icon.sizes,file.readUInt32BE(16)+"x"+file.readUInt32BE(20));
  }
});

test("installed app serves the complete build offline, including PDF worker, without caching documents",async()=>{
  const scope="https://example.test/pdf-expand/";
  const data=new Map(), events={};
  let online=true;
  const self={registration:{scope},clients:{claim:async()=>{}},addEventListener:(key,fn)=>events[key]=fn};
  const cache={put:(key,value)=>data.set(key,value),match:key=>data.get(key),keys:()=>[...data.keys()].map(url=>({url}))};
  const caches={open:async()=>cache,keys:async()=>["other-app"],delete:()=>assert.fail("Unexpected removal")};
  const fetch=async url=>{
    assert.ok(online,"Unexpected network request "+url);
    return new Response(dist(url.slice(scope.length)));
  };
  vm.runInNewContext(dist("sw.js").toString(),{self,caches,URL,Response,fetch});
  function dispatch(name,props={}){
    let result;
    const capture=value=>{result=value;};
    events[name]({...props,waitUntil:capture,respondWith:capture});
    return result;
  }
  await dispatch("install");
  await dispatch("activate");
  online=false;
  const request=(path,mode="cors")=>dispatch("fetch",{request:{method:"GET",url:scope+path,mode}});
  const launch=await request("","navigate");
  assert.equal(await launch.text(),dist("index.html").toString());
  for(const asset of readdirSync("dist/assets")){
    const response=await request("assets/"+asset);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()),dist("assets/"+asset));
  }
  assert.equal(request("notes.pdf"),undefined);
  assert.equal(request("login","navigate"),undefined);
  let ready;
  const check=()=>dispatch("message",{data:"check-offline",ports:[{postMessage:v=>{ready=v;}}]});
  await check();
  assert.equal(ready,true);
  data.delete(scope+"index.html");
  await check();
  assert.equal(ready,false);
});
