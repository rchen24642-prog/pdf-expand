import { forwardRef, useState } from "react";
import { Page } from "react-pdf";
import type { AppearanceConfig, ExpansionConfig, Language, PageMetrics } from "../types";
import { getExpansionAreaStyle } from "../utils/appearance";
import { mm } from "../utils/paper";
import { outerMargins, pageLabel, sheetLayout } from "../utils/sheets";

type Props = {
  numbers: number[];
  index: number;
  config: ExpansionConfig;
  appearance: AppearanceConfig;
  availableWidth: number;
  availableHeight: number;
  zoom: number;
  language: Language;
};

export const PdfPageFrame = forwardRef<HTMLElement, Props>(function PdfPageFrame(
  { numbers,index,config,appearance,availableWidth,availableHeight,zoom,language }, ref
) {
  const [sizes,setSizes]=useState<Record<number,PageMetrics>>({});
  const zh=language==="zh";
  let sheet;
  try {
    sheet=sheetLayout(numbers.map(n=>sizes[n]??{width:612,height:792}),config);
  } catch {
    return <article ref={ref} className="page-card" role="alert">
      {zh?"空间不足，请减小边距或间距。":"Reduce margins or spacing to fit the sheet."}
    </article>;
  }
  const {width,height}=sheet;
  const ratio=zoom*Math.min(Math.min(860,Math.max(260,availableWidth-62))/width,
    config.paper?Math.max(320,availableHeight-118)/height:Infinity);
  const background=getExpansionAreaStyle({...appearance,
    gridSize:appearance.gridSize*ratio,lineSpacing:appearance.lineSpacing*ratio});
  const edges=outerMargins(sheet);
  const distances=Object.values(edges).map(pt=>(pt/mm).toFixed(1)).join(" / ");
  const label=pageLabel(config,index,sheet);
  return <article ref={ref} className="page-card" data-page-number={numbers[0]}>
    <div className="page-card-header">
      <span>{zh?"第 "+(index+1)+" 张":"Sheet "+(index+1)}</span>
      <span>{zh?"原稿 ":"Source "}{numbers.join(", ")}</span>
    </div>
    {numbers.every(n=>sizes[n]) && <small style={{fontSize:12,color:"var(--muted)",maxWidth:width*ratio}}>
      {zh?"实际边距（上 / 右 / 下 / 左）":"Margins (T / R / B / L) "}{distances} mm
    </small>}
    <div className="expanded-canvas" style={{position:"relative",background:"white",
      width:width*ratio,height:height*ratio,display:"block"}}>
      <div style={{...background,position:"absolute",inset:0,backgroundPosition:"left bottom"}}/>
      <svg aria-hidden="true" viewBox={`0 0 ${width} ${height}`}
        style={{position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none"}}>
        {sheet.lines.map(([x1,y1,x2,y2],i)=>
          <line key={i} x1={x1} x2={x2} y1={y1} y2={y2} stroke="#5e6b8f" opacity=".75"/>)}
        {config.numberPages && <text x={label.x} y={label.y+4} fontSize={11} fill="#363d4f"
          textAnchor={label.align==="left"?"start":label.align==="right"?"end":"middle"}
          fontFamily="Helvetica,Arial,sans-serif">{label.text}</text>}
      </svg>
      {sheet.boxes.map((box,i)=>
        <div key={numbers[i]} className="pdf-surface" style={{position:"absolute",background:"white",
          left:box.x*ratio,top:box.y*ratio,width:box.width*ratio,height:box.height*ratio}}>
          <Page pageNumber={numbers[i]} width={box.width*ratio} renderAnnotationLayer={false}
            renderTextLayer={false} loading={null} onLoadSuccess={page=>{
              const {width,height}=page.getViewport({scale:1});
              setSizes(old=>({...old,[numbers[i]]:{width,height}}));
            }}/>
          {appearance.borderEnabled && <div style={{position:"absolute",inset:0,pointerEvents:"none",
            border:`${appearance.borderWidth*ratio}px ${appearance.borderStyle} ${appearance.borderColor}`,
            opacity:appearance.borderOpacity/100}}/>}
        </div>)}
    </div>
  </article>;
});
