import { PDFDict, PDFDocument, PDFHexString, PDFName } from "pdf-lib";
import type { PdfOutline } from "../types";

export function remapOutline(nodes: PdfOutline[], pageNumbers: number[], perSheet = 1): PdfOutline[] {
  const mapping = new Map(pageNumbers.map((page, index) => [page, Math.floor(index/perSheet) + 1]));
  const visit = (items: PdfOutline[]): PdfOutline[] => items.flatMap((node) => {
    const children = visit(node.children);
    const target = node.endPageNumber !== undefined && node.pageNumber !== null
      ? pageNumbers.find((page) => page >= node.pageNumber! && page <= node.endPageNumber!)
      : node.pageNumber;
    const pageNumber = target === null || target === undefined ? undefined : mapping.get(target);
    if (pageNumber === undefined && children.length === 0) return [];
    return [{ ...node, pageNumber: pageNumber ?? children[0].pageNumber, children }];
  });
  return visit(nodes);
}

// PDF outline entries use linked siblings and explicit page destinations.
export function writeOutline(document: PDFDocument, nodes: PdfOutline[]) {
  if (!nodes.length) return;
  const context = document.context;
  const root = context.obj({ Type: "Outlines" });
  const rootRef = context.register(root);
  const write = (items: PdfOutline[], parent: import("pdf-lib").PDFRef): number => {
    const dictionaries = items.map(() => context.obj({}));
    const refs = dictionaries.map((dictionary) => context.register(dictionary));
    let count = 0;
    items.forEach((node, index) => {
      const dictionary = dictionaries[index];
      dictionary.set(PDFName.of("Title"), PDFHexString.fromText(node.title));
      dictionary.set(PDFName.of("Parent"), parent);
      if (index > 0) dictionary.set(PDFName.of("Prev"), refs[index - 1]);
      if (index < refs.length - 1) dictionary.set(PDFName.of("Next"), refs[index + 1]);
      if (node.pageNumber !== null && document.getPage(node.pageNumber - 1)) {
        dictionary.set(PDFName.of("Dest"), context.obj([document.getPage(node.pageNumber - 1).ref, "Fit"]));
      }
      const childCount = write(node.children, refs[index]);
      if (childCount) dictionary.set(PDFName.of("Count"), context.obj(childCount));
      count += childCount + 1;
    });
    if (refs.length) {
      const parentDictionary = context.lookup(parent, PDFDict);
      parentDictionary.set(PDFName.of("First"), refs[0]);
      parentDictionary.set(PDFName.of("Last"), refs[refs.length - 1]);
    }
    return count;
  };
  root.set(PDFName.of("Count"), context.obj(write(nodes, rootRef)));
  document.catalog.set(PDFName.of("Outlines"), rootRef);
}
