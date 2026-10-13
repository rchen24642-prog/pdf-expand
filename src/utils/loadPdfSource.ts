import { pdfjs } from "react-pdf";
import type { PdfOutline, PdfSource } from "../types";

export async function loadPdfSource(file: File): Promise<PdfSource> {
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const document = await task.promise;
    const read = async (items: Awaited<ReturnType<typeof document.getOutline>>): Promise<PdfOutline[]> => {
      return Promise.all((items ?? []).map(async (item) => {
        let pageNumber: number | null = null;
        try {
          const destination = typeof item.dest === "string" ? await document.getDestination(item.dest) : item.dest;
          if (destination?.length) {
            const index = typeof destination[0] === "number" ? destination[0] : await document.getPageIndex(destination[0]);
            if (index >= 0 && index < document.numPages) pageNumber = index + 1;
          }
        } catch { /* An unsupported destination should not block importing the file. */ }
        return { title: item.title, pageNumber, children: await read(item.items) };
      }));
    };
    return { id: crypto.randomUUID(), file, pageCount: document.numPages, outline: await read(await document.getOutline()) };
  } finally {
    await task.destroy();
  }
}
