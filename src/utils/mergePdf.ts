import { PDFDocument } from "pdf-lib";
import type { MergedPdf, PdfOutline, PdfSource } from "../types";
import { writeOutline } from "./pdfOutline";

export async function mergePdfSources(sources: PdfSource[]): Promise<MergedPdf> {
  const output = await PDFDocument.create();
  const outline: PdfOutline[] = [];
  let offset = 0;
  for (const source of sources) {
    const document = await PDFDocument.load(await source.file.arrayBuffer());
    const pages = await output.copyPages(document, document.getPageIndices());
    pages.forEach((page) => output.addPage(page));
    const shift = (nodes: PdfOutline[]): PdfOutline[] => nodes.map((node) => ({
      ...node,
      pageNumber: node.pageNumber === null ? null : node.pageNumber + offset,
      children: shift(node.children),
    }));
    outline.push({
      title: source.file.name.replace(/\.pdf$/i, ""),
      pageNumber: offset + 1,
      endPageNumber: offset + pages.length,
      children: shift(source.outline),
    });
    offset += pages.length;
  }
  writeOutline(output, outline);
  const bytes = await output.save();
  return {
    file: new File([new Uint8Array(bytes)], sources.length === 1 ? sources[0].file.name : "merged.pdf", { type: "application/pdf" }),
    pageCount: offset,
    outline,
  };
}

export function parsePageSelection(value: string, pageCount: number): number[] | null {
  if (!value.trim()) return null;
  const selected = new Set<number>();
  for (const token of value.split(/[,，]/)) {
    const match = token.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!match) return null;
    const start = Number(match[1]);
    const end = match[2] ? Number(match[2]) : start;
    if (start < 1 || end > pageCount || start > end) return null;
    for (let page = start; page <= end; page++) selected.add(page);
  }
  return [...selected].sort((a, b) => a - b);
}
