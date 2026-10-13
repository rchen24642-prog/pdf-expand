import "./register-typescript.mjs";
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { PDFDocument, PDFDict, PDFName, PDFArray, rgb } from "pdf-lib";

const { writeOutline } = await import("../src/utils/pdfOutline.ts");
const playwright = await import(process.argv[2] ? pathToFileURL(resolve(process.argv[2])).href : "playwright");
const artifacts = resolve(".test-artifacts");
await mkdir(artifacts, { recursive: true });
async function fixture(name, pages, chapters) {
  const pdf = await PDFDocument.create();
  for (let index = 1; index <= pages; index++) {
    const page = pdf.addPage([300, 400]);
    page.drawText(`${name} PAGE ${index}`, { x: 20, y: 200, size: 24, color: rgb(.8, .1, .2) });
  }
  writeOutline(pdf, chapters);
  const path = resolve(artifacts, `${name}.pdf`);
  await writeFile(path, await pdf.save());
  return path;
}
const alpha = await fixture("Alpha", 2, [{ title: "第一章", pageNumber: 2, children: [{ title: "子目录", pageNumber: 2, children: [] }] }]);
const beta = await fixture("Beta", 3, []);
const browser = await playwright.chromium.launch({ headless: true, channel: "msedge" });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
try {
  await page.goto(process.argv[3] ?? "http://127.0.0.1:5173/");
  await page.locator('.source-section input[type="file"]').setInputFiles([alpha, beta]);
  await page.locator(".grid-thumb-card").nth(4).waitFor();
  await page.locator(".grid-thumb-card canvas").nth(4).waitFor();
  assert.equal(await page.locator(".grid-thumb-card").count(), 5);
  await page.waitForFunction(() => !document.querySelector('.source-section input[type="file"]')?.disabled);
  await page.locator(".source-item").nth(1).dragTo(page.locator(".source-item").nth(0));
  await page.waitForFunction(() => document.querySelector(".source-name strong")?.textContent === "Beta.pdf");
  await page.waitForFunction(() => !document.querySelector(".workspace-actions button")?.disabled);
  await page.locator(".grid-thumb-card canvas").nth(4).waitFor();
  await page.getByRole("button", { name: "Reading", exact: true }).click();
  await page.getByRole("button", { name: "Directory", exact: true }).click();
  await page.waitForFunction(() => document.querySelector(".document-workbench").classList.contains("has-directory"));
  await page.locator(".outline-tree").first().waitFor();
  const rootNodes = await page.locator(".directory-rail-scroll > .outline-tree > li > button").allTextContents();
  assert.deepEqual(rootNodes, ["Beta1", "Alpha4"]);
  assert.equal(await page.getByTitle("第一章", { exact: true }).textContent(), "第一章5");
  assert.equal(await page.getByTitle("子目录", { exact: true }).textContent(), "子目录5");
  const widths = await page.evaluate(() => {
    const box = (selector) => document.querySelector(selector).getBoundingClientRect().width;
    return { viewer: box(".viewer-pane"), panel: box(".panel-pane"), rail: box(".directory-rail"), workbench: box(".document-workbench"), stage: box(".document-stage") };
  });
  assert.ok(Math.abs(widths.viewer / (widths.viewer + widths.panel) - .6) < .002);
  assert.ok(Math.abs(widths.rail / widths.workbench - .15) < .002);
  assert.ok(Math.abs(widths.rail + widths.stage - widths.workbench) < 2);
  await page.locator(".document-shell").evaluate((element) => { element.scrollTop = 400; });
  assert.equal(await page.locator(".control-panel").evaluate((element) => element.scrollTop), 0);
  const viewerScroll = await page.locator(".document-shell").evaluate((element) => element.scrollTop);
  await page.locator(".control-panel").evaluate((element) => { element.scrollTop = 200; });
  assert.equal(await page.locator(".document-shell").evaluate((element) => element.scrollTop), viewerScroll);
  await page.locator(".control-panel").evaluate((element) => { element.scrollTop = 0; });
  await page.getByRole("button", { name: "Chinese", exact: true }).click();
  assert.ok((await page.locator(".document-workbench").getAttribute("class")).includes("has-directory"));
  assert.equal(await page.getByRole("button", { name: "目录", exact: true }).count(), 1);
  const toolbarWrapping = await page.locator(".preview-toolbar button").evaluateAll((buttons) => buttons.some((button) => getComputedStyle(button).whiteSpace !== "nowrap"));
  assert.equal(toolbarWrapping, false);
  await page.getByRole("button", { name: "目录", exact: true }).click();
  await page.waitForFunction(() => !document.querySelector(".document-workbench").classList.contains("has-directory"));
  const closed = await page.locator(".document-stage").evaluate((element) => ({ width: element.getBoundingClientRect().width, parent: element.parentElement.getBoundingClientRect().width }));
  assert.ok(Math.abs(closed.width - closed.parent) < 1);
  await page.locator(".preview-toolbar").getByRole("button", { name: "横向", exact: true }).click();
  assert.equal(await page.locator(".page-stack.is-horizontal").count(), 1);
  await page.locator(".toolbar-jump-input").fill("5");
  await page.locator(".toolbar-jump-input").press("Enter");
  await page.waitForFunction(() => document.querySelector(".document-shell").scrollLeft > 100);
  await page.locator(".preview-toolbar").getByRole("button", { name: "网格", exact: true }).click();
  await page.getByRole("checkbox", { name: "选择页面 2", exact: true }).check();
  await page.getByRole("checkbox", { name: "选择页面 5", exact: true }).check();
  assert.match(await page.locator(".export-selection").textContent(), /2\/5/);
  const rangeInput = page.getByRole("textbox", { name: "输入页码，例如 1-3, 5" });
  await rangeInput.fill("0, 8");
  await rangeInput.press("Enter");
  assert.equal(await page.getByRole("button", { name: "下载调整后的 PDF", exact: true }).isDisabled(), true);
  await rangeInput.fill("2, 5");
  await rangeInput.press("Enter");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "下载调整后的 PDF", exact: true }).click();
  const download = await downloadPromise;
  const downloadPath = resolve(artifacts, "selected-export.pdf");
  await download.saveAs(downloadPath);
  const pdf = await PDFDocument.load(await readFile(downloadPath));
  assert.equal(pdf.getPageCount(), 2);
  const root = pdf.catalog.lookup(PDFName.of("Outlines"), PDFDict);
  const firstNode = root.lookup(PDFName.of("First"), PDFDict);
  assert.equal(firstNode.get(PDFName.of("Title")).decodeText(), "Beta");
  const secondNode = firstNode.lookup(PDFName.of("Next"), PDFDict);
  assert.equal(secondNode.get(PDFName.of("Title")).decodeText(), "Alpha");
  const dest = secondNode.lookup(PDFName.of("Dest"), PDFArray);
  assert.equal(dest.get(0).toString(), pdf.getPage(1).ref.toString());
  const extracted = await page.evaluate(async (base64) => {
    const pdfjs = await import("/node_modules/pdfjs-dist/build/pdf.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = "/node_modules/pdfjs-dist/build/pdf.worker.min.mjs";
    const task = pdfjs.getDocument({ data: Uint8Array.from(atob(base64), (char) => char.charCodeAt(0)) });
    const pdfDocument = await task.promise;
    const result = [];
    for (let number = 1; number <= pdfDocument.numPages; number++) {
      const page = await pdfDocument.getPage(number);
      const content = await page.getTextContent();
      const canvas = document.createElement("canvas");
      const viewport = page.getViewport({ scale: 1 });
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const canvasContext = canvas.getContext("2d");
      await page.render({ canvasContext, viewport }).promise;
      const pixels = canvasContext.getImageData(0, 0, canvas.width, canvas.height).data;
      let redPixels = 0;
      for (let pixel = 0; pixel < pixels.length; pixel += 4) {
        if (pixels[pixel] > 150 && pixels[pixel + 1] < 100 && pixels[pixel + 2] < 130) redPixels++;
      }
      result.push({ text: content.items.map((item) => item.str).join(" "), redPixels });
    }
    await task.destroy();
    return result;
  }, (await readFile(downloadPath)).toString("base64"));
  assert.deepEqual(extracted.map((item) => item.text), ["Beta PAGE 2", "Alpha PAGE 2"]);
  assert.ok(extracted.every((item) => item.redPixels > 100), "Original text colors are retained");
  await page.screenshot({ path: resolve(artifacts, "grid-desktop.png") });
  await page.locator(".preview-toolbar").getByRole("button", { name: "阅读", exact: true }).click();
  await page.getByRole("button", { name: "目录", exact: true }).click();
  await page.locator(".directory-thumb canvas").first().waitFor();
  await page.screenshot({ path: resolve(artifacts, "reading-desktop.png") });
  await page.setViewportSize({ width: 900, height: 700 });
  await page.screenshot({ path: resolve(artifacts, "compact.png") });
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ status: "passed", widths, exportedPages: extracted, browserErrors: errors, artifacts }, null, 2));
} catch (error) {
  await page.screenshot({ path: resolve(artifacts, "failure.png") });
  console.error({ browserErrors: errors, workbench: await page.locator(".document-workbench").getAttribute("class") });
  throw error;
} finally {
  await browser.close();
}
