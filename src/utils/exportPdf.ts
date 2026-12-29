import { capacity, groups, pageLabel, sheetLayout } from "./sheets";
import {
  PDFDocument, StandardFonts, degrees,
  rgb,
  setDashPattern,
  pushGraphicsState,
  popGraphicsState,
} from "pdf-lib";
import type { AppearanceConfig, ExpansionConfig, PdfOutline } from "../types";
import { remapOutline, writeOutline } from "./pdfOutline";
import { getBorderDash } from "./appearance";


function sanitizeFilename(fileName: string): string {
  const trimmed = fileName.replace(/\.pdf$/i, "");
  return `${trimmed}-expanded.pdf`;
}

function hexToRgb(hex: string) {
  const normalized = hex.replace("#", "");
  const safe =
    normalized.length === 3
      ? normalized
          .split("")
          .map((char) => `${char}${char}`)
          .join("")
      : normalized.padEnd(6, "0").slice(0, 6);

  return {
    red: Number.parseInt(safe.slice(0, 2), 16) / 255,
    green: Number.parseInt(safe.slice(2, 4), 16) / 255,
    blue: Number.parseInt(safe.slice(4, 6), 16) / 255,
  };
}

function drawWhitespacePattern(
  page: import("pdf-lib").PDFPage,
  x: number,
  y: number,
  width: number,
  height: number,
  appearance: AppearanceConfig,
) {
  const { red, green, blue } = hexToRgb("#132238");
  const patternOpacity = 0.16;
  const strokeColor = rgb(red, green, blue);

  if (appearance.whitespacePattern === "grid") {
    for (
      let currentX = x;
      currentX <= x + width;
      currentX += Math.max(4,appearance.gridSize)
    ) {
      page.drawLine({
        start: { x: currentX, y },
        end: { x: currentX, y: y + height },
        thickness: 0.6,
        color: strokeColor,
        opacity: patternOpacity,
      });
    }

    for (
      let currentY = y;
      currentY <= y + height;
      currentY += Math.max(4,appearance.gridSize)
    ) {
      page.drawLine({
        start: { x, y: currentY },
        end: { x: x + width, y: currentY },
        thickness: 0.6,
        color: strokeColor,
        opacity: patternOpacity,
      });
    }
  }

  if (appearance.whitespacePattern === "lines") {
    for (
      let currentY = y;
      currentY <= y + height;
      currentY += Math.max(4,appearance.lineSpacing)
    ) {
      page.drawLine({
        start: { x, y: currentY },
        end: { x: x + width, y: currentY },
        thickness: 0.6,
        color: strokeColor,
        opacity: patternOpacity,
      });
    }
  }
}

function applyDashPattern(
  page: import("pdf-lib").PDFPage,
  dashArray: number[] | undefined,
) {
  if (!dashArray) {
    return () => undefined;
  }

  page.pushOperators(pushGraphicsState(), setDashPattern(dashArray, 0));
  return () => page.pushOperators(popGraphicsState());
}

export async function createAdjustedPdf(
  file: File,
  config: ExpansionConfig,
  appearance: AppearanceConfig,
  selectedPages?: number[],
  outline: PdfOutline[] = [],
): Promise<Uint8Array> {
  const data = await file.arrayBuffer();
  const sourcePdf = await PDFDocument.load(data);
  const outputPdf = await PDFDocument.create();
  const sourcePages = sourcePdf.getPages();
  const pageNumbers = selectedPages ?? sourcePages.map((_, index) => index + 1);
  if (!pageNumbers.length || pageNumbers.some((page) => !Number.isInteger(page) || page < 1 || page > sourcePages.length)) {
    throw new Error("Invalid page selection");
  }

  const font = config.numberPages ? await outputPdf.embedFont(StandardFonts.Helvetica) : null;
  for (const [i, numbers] of groups(pageNumbers,config).entries()) {
    const inputs = numbers.map(number => {
      const source=sourcePages[number-1];
      const angle=(source.getRotation().angle%360+360)%360;
      // PDF.js previews the visible CropBox intersected with the MediaBox.
      const media=source.getMediaBox(), crop=source.getCropBox();
      let left=Math.max(media.x,crop.x), bottom=Math.max(media.y,crop.y);
      let right=Math.min(media.x+media.width,crop.x+crop.width);
      let top=Math.min(media.y+media.height,crop.y+crop.height);
      if(right<=left || top<=bottom){
        left=media.x; bottom=media.y; right=left+media.width; top=bottom+media.height;
      }
      const width=right-left,height=top-bottom;
      const metrics=angle%180 ? {width:height,height:width} : {width,height};
      return {source,angle,metrics,bounds:{left,bottom,right,top}};
    });
    const sheet=sheetLayout(inputs.map(input=>input.metrics),config);
    const {width,height}=sheet;
    const page=outputPdf.addPage([width,height]);
    const fill=hexToRgb(appearance.whitespaceColor);
    page.drawRectangle({x:0,y:0,width,height,color:rgb(fill.red,fill.green,fill.blue),
      opacity:appearance.whitespaceOpacity/100});
    drawWhitespacePattern(page,0,0,width,height,appearance);
    for (const [x1,y1,x2,y2] of sheet.lines) {
      page.drawLine({start:{x:x1,y:height-y1},end:{x:x2,y:height-y2},
        color:rgb(.37,.42,.56),thickness:1,opacity:.75});
    }
    for (const [j,{source,angle,bounds}] of inputs.entries()) {
      const box=sheet.boxes[j];
      const rect={...box,y:height-box.y-box.height};
      page.drawRectangle({...rect,color:rgb(1,1,1)});
      if(source.node.Contents()){
        const embedded=await outputPdf.embedPage(source,bounds);
        page.drawPage(embedded,{
          x:rect.x+([180,270].includes(angle)?rect.width:0),
          y:rect.y+([90,180].includes(angle)?rect.height:0),
          width:angle%180?rect.height:rect.width,
          height:angle%180?rect.width:rect.height,
          rotate:degrees(-angle),
        });
      }
      if(appearance.borderEnabled && appearance.borderWidth>0){
        const color=hexToRgb(appearance.borderColor);
        const restore=applyDashPattern(page,getBorderDash(appearance.borderStyle));
        page.drawRectangle({...rect,borderColor:rgb(color.red,color.green,color.blue),
          borderWidth:appearance.borderWidth,borderOpacity:appearance.borderOpacity/100,opacity:0});
        restore();
      }
    }
    if(font){
      const label=pageLabel(config,i,sheet);
      const length=font.widthOfTextAtSize(label.text,11);
      const x=label.x-length*(label.align==="right"?1:label.align==="center"?.5:0);
      page.drawText(label.text,{x,y:height-label.y-4,font,size:11,color:rgb(.21,.24,.31)});
    }
  }
  writeOutline(outputPdf,remapOutline(outline,pageNumbers,capacity(config)));
  return outputPdf.save();
}

export async function exportAdjustedPdf(
  file: File,
  config: ExpansionConfig,
  appearance: AppearanceConfig,
  selectedPages?: number[],
  outline: PdfOutline[] = [],
): Promise<void> {
  const bytes = await createAdjustedPdf(file, config, appearance, selectedPages, outline);
  const output = new Uint8Array(bytes.byteLength);
  output.set(bytes);
  const blob = new Blob([output], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = sanitizeFilename(file.name);
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
