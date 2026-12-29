import type { ExpansionConfig, Note, PageMetrics, Paper } from "../types";
import type { FitFrameLayout } from "./expansion";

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
  return { mode:"fit-frame", unit:"%", paper:config.paper ?? "A4",
    orientation:config.orientation ?? "portrait", note, top,right,bottom,left };
}

// All dimensions in PDF points. Reserve margins first, then fit without cropping.
export function paperLayout(metrics: PageMetrics, c: ExpansionConfig): FitFrameLayout {
  const [w,h] = papers[c.paper!];
  const wide = c.orientation === "landscape" || (c.orientation === "auto" && metrics.width > metrics.height);
  const frameWidth = (wide ? h : w) * mm, frameHeight = (wide ? w : h) * mm;
  const margin = (value:number, length:number) => c.unit === "%" ? value * length / 100 : value * .75;
  const left = Math.max(c.note==="binder" ? 15*mm : 0, margin(c.left,frameWidth));
  const top = margin(c.top,frameHeight);
  const width = frameWidth - left - margin(c.right,frameWidth);
  const height = frameHeight - top - margin(c.bottom,frameHeight);
  if (width < 1 || height < 1) throw new RangeError("Margins exceed paper");
  const scale = Math.min(width / metrics.width, height / metrics.height);
  const contentWidth = scale * metrics.width, contentHeight = scale * metrics.height;
  const x = left + (c.note==="grid" ? 0 : (width-contentWidth)/2);
  const y = top + (c.note && c.note!=="grid" ? 0 : (height-contentHeight)/2);
  return { mode:"fit-frame", frameWidth, frameHeight, scale, contentWidth, contentHeight,
    renderedPdfWidth:contentWidth, renderedPdfHeight:contentHeight,
    expansion:{left:x,top:y,right:Math.max(0,frameWidth-x-contentWidth),bottom:Math.max(0,frameHeight-y-contentHeight)} };
}

export type Rule = [number,number,number,number];
export function rules(l:FitFrameLayout, note?:Note): Rule[] {
  const w=l.frameWidth, h=l.frameHeight, lines: Rule[]=[];
  if(note==="binder") lines.push([15*mm,0,15*mm,h]);
  if(note==="cornell") {
    const divider = Math.min(l.expansion.left,w*.26);
    const summary = Math.max(h*.82,h-l.expansion.bottom);
    lines.push([divider,0,divider,summary],[0,summary,w,summary]);
  }
  return lines;
}
