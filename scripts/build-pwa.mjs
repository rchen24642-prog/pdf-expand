import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";

const worker=readFileSync("src/sw.js","utf8");
const paths=["index.html","manifest.webmanifest","icon.svg","icon-192.png","icon-512.png",
  ...readdirSync("dist/assets").map(name=>"assets/"+name)].sort();
if(!paths.some(path=>path.endsWith(".mjs") && path.includes("pdf.worker"))) {
  throw Error("Missing PDF worker");
}
const hash=createHash("sha256").update(worker);
for(const path of paths) hash.update(path).update(readFileSync("dist/"+path));
const version=hash.digest("hex").slice(0,16);
writeFileSync("dist/sw.js", "const VERSION="+JSON.stringify(version)+";\nconst FILES="+JSON.stringify(paths)+";\nconst INDEX="+JSON.stringify(readFileSync("dist/index.html","utf8"))+";\n"+worker);
