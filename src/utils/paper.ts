import type { ExpansionConfig, Note, Paper } from "../types";


export const papers: Record<Paper, [number,number]> = {
  A4: [210,297], A5: [148,210], B5: [176,250], "JIS B5": [182,257],
  A3: [297,420], Letter: [215.9,279.4],
};
export const notes = {
  cornell: ["康奈尔笔记","Cornell"],
  binder: ["活页纸","Loose leaf"],
  grid: ["方格批注","Grid notes"],
  ruled: ["下方横线","Ruled notes"],
};
export const mm = 72 / 25.4;

export function noteConfig(note: Note, config: ExpansionConfig): ExpansionConfig {
  const [top,right,bottom,left] = {
    cornell: [5,5,47,26], binder: [5,5,35,10], grid: [3,30,3,3], ruled: [4,4,38,4],
  }[note];
  return { ...config, mode:"fit-frame", unit:"%", paper:config.paper ?? "A4",
    orientation:config.orientation ?? "portrait", note, top,right,bottom,left };
}

export type Rule = [number,number,number,number];
export function rules(l:{frameWidth:number;frameHeight:number;expansion:{left:number;bottom:number}}, note?:Note): Rule[] {
  const w=l.frameWidth, h=l.frameHeight, lines: Rule[]=[];
  if(note==="binder") lines.push([15*mm,0,15*mm,h]);
  if(note==="cornell") {
    const divider = Math.min(l.expansion.left,w*.26);
    const summary = Math.max(h*.82,h-l.expansion.bottom);
    lines.push([divider,0,divider,summary],[0,summary,w,summary]);
  }
  return lines;
}
