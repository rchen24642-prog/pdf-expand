import type { ExpansionConfig, PageMetrics } from "../types";
import { getFitFrameLayout, getKeepContentLayout } from "./expansion";
import { mm, papers, rules, type Rule } from "./paper";

export function capacity(c:Pick<ExpansionConfig,"perSheet">) {
  return Math.max(1,Math.min(4,Math.round(c.perSheet || 1)));
}

export function groups(numbers:number[], c:Pick<ExpansionConfig,"perSheet">) {
  const n=capacity(c);
  return Array.from({length:Math.ceil(numbers.length/n)},(_,i)=>numbers.slice(i*n,(i+1)*n));
}

type Box = PageMetrics & {x:number; y:number};
type Sheet = PageMetrics & {boxes:Box[]; lines:Rule[]};
const footer=9*mm;

// Coordinates use a top-left origin, in points, for the preview and PDF alike.
export function sheetLayout(metrics:PageMetrics[], c:ExpansionConfig):Sheet {
  const n=capacity(c);
  const first=metrics[0];
  const scale=Math.min(100,Math.max(10,c.scalePercent??100))/100;
  const foot=c.numberPages?footer:0;
  if(!c.paper && n===1) {
    const l=c.mode==="fit-frame"
      ? getFitFrameLayout(first.width,first.height,first,c)
      : getKeepContentLayout(first.width,first,c);
    const width=l.mode==="fit-frame"?l.frameWidth:l.totalWidth;
    const height=l.mode==="fit-frame"?l.frameHeight:l.totalHeight;
    return {width,height:height+Math.max(0,foot-l.expansion.bottom),lines:[],boxes:[{
      x:l.expansion.left+l.renderedPdfWidth*(1-scale)/2,
      y:l.expansion.top+l.renderedPdfHeight*(1-scale)/2,
      width:l.renderedPdfWidth*scale,height:l.renderedPdfHeight*scale,
    }]};
  }
  const [short,long]=papers[c.paper??"A4"];
  const wide=c.orientation==="landscape" || (c.orientation==="auto" && first.width>first.height);
  const width=(wide?long:short)*mm, height=(wide?short:long)*mm;
  const margin=(value:number,length:number)=>c.unit==="%"?value*length/100:value*.75;
  const left=Math.max(c.note==="binder"?15*mm:0,margin(c.left,width));
  const top=margin(c.top,height);
  const bottom=Math.max(foot,margin(c.bottom,height));
  const cols=n===4?2:wide?n:1;
  const rows=n/cols;
  const gap=(c.gapMm??5)*mm;
  const cw=(width-left-margin(c.right,width)-(cols-1)*gap)/cols;
  const ch=(height-top-bottom-(rows-1)*gap)/rows;
  if(cw<1 || ch<1) throw new RangeError("Margins or gaps exceed paper");

  // Reserve empty slots at the same size as the first page. For mixed
  // aspect ratios, align facing edges to keep the specified gutter exact.
  const sizes=Array.from({length:n},(_,i)=>{
    const m=metrics[i]??first;
    const factor=Math.min(cw/m.width,ch/m.height)*scale;
    return {width:m.width*factor,height:m.height*factor};
  });
  const unusedX=cols*cw-sizes.reduce((sum,m)=>sum+m.width,0);
  const unusedY=rows*ch-sizes.reduce((sum,m)=>sum+m.height,0);
  const offsetX=c.note==="grid"?0:0.5;
  const offsetY=c.note && c.note!=="grid"?0:0.5;
  const boxes=sizes.slice(0,metrics.length).map((m,i)=>{
    const col=i%cols,row=Math.floor(i/cols);
    let x=left+(cw-m.width)*offsetX;
    let y=top+(ch-m.height)*offsetY;
    if(n===4) {
      x=left+cw+(col===0?-m.width:gap);
      y=top+ch+(row===0?-m.height:gap);
    } else if(cols>1) {
      x=left+unusedX*offsetX+sizes.slice(0,i).reduce((sum,item)=>sum+item.width+gap,0);
    } else if(rows>1) {
      y=top+unusedY*offsetY+sizes.slice(0,i).reduce((sum,item)=>sum+item.height+gap,0);
    }
    return {x,y,...m};
  });
  const lines=rules({frameWidth:width,frameHeight:height,expansion:{left,bottom}},c.note);
  return {width,height,boxes,lines};
}

export function pageLabel(c:ExpansionConfig,index:number,sheet:PageMetrics) {
  const align=c.numberPosition??"center";
  const inset=Math.min(10*mm,sheet.width/4);
  return {text:String((c.numberStart??1)+index),align,
    x:align==="left"?inset:align==="right"?sheet.width-inset:sheet.width/2,
    y:sheet.height-footer/2};
}
