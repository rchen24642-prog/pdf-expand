import { paperLayout, rules } from "./paper";
import {
  PDFDocument,
  rgb,
  setDashPattern,
  pushGraphicsState,
  popGraphicsState,
} from "pdf-lib";
import type { AppearanceConfig, ExpansionConfig, PdfOutline } from "../types";
import { remapOutline, writeOutline } from "./pdfOutline";
import { getBorderDash } from "./appearance";
import { getFitFrameLayout, getKeepContentLayout } from "./expansion";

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

  for (const pageNumber of pageNumbers) {
    const sourcePage = sourcePages[pageNumber - 1];
    const metrics = {
      width: sourcePage.getWidth(),
      height: sourcePage.getHeight(),
    };

    const layout =
      config.paper ? paperLayout(metrics, config) : config.mode === "fit-frame"
        ? getFitFrameLayout(metrics.width, metrics.height, metrics, config)
        : getKeepContentLayout(metrics.width, metrics, config);

    const totalWidth =
      layout.mode === "fit-frame" ? layout.frameWidth : layout.totalWidth;
    const totalHeight =
      layout.mode === "fit-frame" ? layout.frameHeight : layout.totalHeight;
    const contentX = layout.expansion.left;
    const contentY = totalHeight - layout.expansion.top - layout.renderedPdfHeight;
    const contentRight = contentX + layout.renderedPdfWidth;

    const page = outputPdf.addPage([totalWidth, totalHeight]);
    const { red, green, blue } = hexToRgb(appearance.whitespaceColor);

    page.drawRectangle({
      x: 0,
      y: 0,
      width: totalWidth,
      height: totalHeight,
      color: rgb(red, green, blue),
      opacity: appearance.whitespaceOpacity / 100,
    });

    if (appearance.whitespacePattern !== "none") {
      if (layout.expansion.top > 0) {
        drawWhitespacePattern(
          page,
          0,
          totalHeight - layout.expansion.top,
          totalWidth,
          layout.expansion.top,
          appearance,
        );
      }

      if (layout.expansion.bottom > 0) {
        drawWhitespacePattern(
          page,
          0,
          0,
          totalWidth,
          layout.expansion.bottom,
          appearance,
        );
      }

      if (layout.expansion.left > 0) {
        drawWhitespacePattern(
          page,
          0,
          contentY,
          layout.expansion.left,
          layout.renderedPdfHeight,
          appearance,
        );
      }

      if (layout.expansion.right > 0) {
        drawWhitespacePattern(
          page,
          contentRight,
          contentY,
          layout.expansion.right,
          layout.renderedPdfHeight,
          appearance,
        );
      }
    }

    if (config.paper && layout.mode === "fit-frame") {
      for (const [x1,y1,x2,y2] of rules(layout,config.note)) {
        page.drawLine({ start:{x:x1,y:totalHeight-y1}, end:{x:x2,y:totalHeight-y2},
          color:rgb(.37,.42,.56), thickness:1, opacity:.75 });
      }
    }
    if (!sourcePage.node.Contents()) continue;
    const embeddedPage = await outputPdf.embedPage(sourcePage);

    page.drawRectangle({
      x: contentX,
      y: contentY,
      width: layout.renderedPdfWidth,
      height: layout.renderedPdfHeight,
      color: rgb(1, 1, 1),
      opacity: 1,
    });

    page.drawPage(embeddedPage, {
      x: contentX,
      y: contentY,
      width: layout.renderedPdfWidth,
      height: layout.renderedPdfHeight,
    });

    if (appearance.borderEnabled && appearance.borderWidth > 0) {
      const borderRgb = hexToRgb(appearance.borderColor);
      const restore = applyDashPattern(
        page,
        getBorderDash(appearance.borderStyle),
      );

      page.drawRectangle({
        x: contentX,
        y: contentY,
        width: layout.renderedPdfWidth,
        height: layout.renderedPdfHeight,
        borderColor: rgb(borderRgb.red, borderRgb.green, borderRgb.blue),
        borderOpacity: appearance.borderOpacity / 100,
        borderWidth: appearance.borderWidth,
        opacity: 0,
      });

      restore();
    }
  }

  writeOutline(outputPdf, remapOutline(outline, pageNumbers));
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
