import type { AppearanceConfig, ExpansionConfig, PdfSource } from "../types";

export type Layout = {
  config: ExpansionConfig;
  appearance: AppearanceConfig;
  linkAllSides: boolean;
};
export type Entry = Layout & {
  name: string;
  kind: "draft" | "template";
  updated: number;
  pages: number;
  cover?: string;
};

// Keep the index lightweight. Opening the library never reads the PDF blobs.
async function transaction<T>(mode: IDBTransactionMode, run: (tx: IDBTransaction) => () => T) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("pdf-expand-library", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("entries", { keyPath: ["kind", "name"] });
      request.result.createObjectStore("sources");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(["entries", "sources"], mode);
      tx.onabort = () => reject(tx.error);
      try {
        const result = run(tx);
        tx.oncomplete = () => resolve(result());
      } catch (error) {
        tx.abort();
        reject(error);
      }
    });
  } finally {
    db.close();
  }
}

export const listEntries = () => transaction("readonly", tx => {
  const items = tx.objectStore("entries").getAll();
  return () => (items.result as Entry[]).sort((a, b) => b.updated - a.updated);
});

export const getSources = (name: string) => transaction("readonly", tx => {
  const item = tx.objectStore("sources").get(name);
  return () => item.result as PdfSource[] | undefined;
});

export const saveEntry = (entry: Entry, sources: PdfSource[]) => transaction("readwrite", tx => {
  tx.objectStore("entries").put(entry);
  if (entry.kind === "draft") tx.objectStore("sources").put(sources, entry.name);
  return () => undefined;
});

export const removeEntry = ({ kind, name }: Entry) => transaction("readwrite", tx => {
  tx.objectStore("entries").delete([kind, name]);
  if (kind === "draft") tx.objectStore("sources").delete(name);
  return () => undefined;
});
