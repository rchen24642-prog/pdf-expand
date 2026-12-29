import assert from "node:assert/strict";
import { test } from "node:test";
import "./register-typescript.mjs";
import { PDFDocument, PDFDict, PDFName, PDFArray, rgb } from "pdf-lib";

const { mergePdfSources, parsePageSelection } = await import("../src/utils/mergePdf.ts");
const { createAdjustedPdf } = await import("../src/utils/exportPdf.ts");
const { writeOutline, remapOutline } = await import("../src/utils/pdfOutline.ts");
const { DEFAULT_CONFIG, DEFAULT_APPEARANCE } = await import("../src/constants.ts");

async function source(name, widths, outline = []) {
  const pdf = await PDFDocument.create();
  widths.forEach((width, index) => {
    const page = pdf.addPage([width, 400]);
    page.drawText(`${name}-${index + 1}`, { x: 20, y: 300, size: 24, color: rgb(.8, .1, .2) });
  });
  writeOutline(pdf, outline);
  const file = new File([await pdf.save()], `${name}.pdf`, { type: "application/pdf" });
  return { id: name, file, pageCount: widths.length, outline };
}

function outlines(pdf) {
  const root = pdf.catalog.lookup(PDFName.of("Outlines"), PDFDict);
  const read = (parent) => {
    const result = [];
    let entry = parent.lookupMaybe(PDFName.of("First"), PDFDict);
    while (entry) {
      const destination = entry.lookupMaybe(PDFName.of("Dest"), PDFArray);
      result.push({ title: entry.get(PDFName.of("Title")).decodeText(),
        pageNumber: destination ? pdf.getPages().findIndex((page) => page.ref.toString() === destination.get(0).toString()) + 1 : null,
        children: read(entry),
      });
      entry = entry.lookupMaybe(PDFName.of("Next"), PDFDict);
    }
    return result;
  };
  return read(root);
}

const chapter = [{ title: "章节", pageNumber: 2, children: [{ title: "小节", pageNumber: 2, children: [] }] }];
const first = await source("Alpha", [300, 320], chapter);
const second = await source("Beta", [500, 520, 540]);

test("merge and reorder preserve every page and offset nested destinations", async () => {
  const merged = await mergePdfSources([second, first]);
  const pdf = await PDFDocument.load(await merged.file.arrayBuffer());
  assert.equal(pdf.getPageCount(), 5);
  assert.deepEqual(pdf.getPages().map((page) => page.getWidth()), [500, 520, 540, 300, 320]);
  const nodes = outlines(pdf);
  assert.deepEqual(nodes.map((node) => [node.title, node.pageNumber]), [["Beta", 1], ["Alpha", 4]]);
  assert.equal(nodes[1].children[0].title, "章节");
  assert.equal(nodes[1].children[0].pageNumber, 5);
  assert.equal(nodes[1].children[0].children[0].pageNumber, 5);
});

test("page ranges accept Chinese commas, remove duplicates and reject invalid input", () => {
  assert.deepEqual(parsePageSelection("3, 1-2，2, 5", 5), [1, 2, 3, 5]);
  for (const input of ["", "0", "6", "3-1", "1.5", "-1", "1,", "1e1", "1-999999999"]) {
    assert.equal(parsePageSelection(input, 5), null, input);
  }
});

test("selected export retains source headings when the source's first page is omitted", async () => {
  const merged = await mergePdfSources([first, second]);
  const bytes = await createAdjustedPdf(merged.file, { ...DEFAULT_CONFIG, mode: "keep-content", unit: "px", left: 20, top: 10, right: 30, bottom: 40 }, DEFAULT_APPEARANCE, [2, 4], merged.outline);
  const pdf = await PDFDocument.load(bytes);
  assert.deepEqual(pdf.getPages().map((page) => [page.getWidth(), page.getHeight()]), [[370, 450], [570, 450]]);
  const nodes = outlines(pdf);
  assert.deepEqual(nodes.map((node) => [node.title, node.pageNumber]), [["Alpha", 1], ["Beta", 2]]);
  assert.equal(nodes[0].children[0].pageNumber, 1);
  assert.equal(nodes[0].children[0].children[0].pageNumber, 1);
  for (const page of pdf.getPages()) {
    // Embedded vector content is retained, rather than replacing it with an image.
    const objects = page.node.Resources().lookup(PDFName.of("XObject"), PDFDict);
    assert.ok(objects.keys().length > 0);
  }
});

test("fit-frame uses exact margins and exports all pages with patterns and borders", async () => {
  const merged = await mergePdfSources([first, second]);
  const bytes = await createAdjustedPdf(merged.file, { ...DEFAULT_CONFIG, mode: "fit-frame", unit: "px", top: 10, bottom: 20, left: 15, right: 25 }, {
    ...DEFAULT_APPEARANCE, whitespacePattern: "grid", gridSize: 24, borderEnabled: true, borderStyle: "dashed",
  }, undefined, merged.outline);
  const pdf = await PDFDocument.load(bytes);
  assert.equal(pdf.getPageCount(), 5);
  assert.equal(pdf.getPage(0).getWidth(), 300);
  assert.ok(Math.abs(pdf.getPage(0).getHeight() - (400 * (260 / 300) + 30)) < .001);
  assert.equal(outlines(pdf).length, 2);
});

test("empty or out-of-range export is rejected", async () => {
  for (const pages of [[], [0], [3], [1.2]]) {
    await assert.rejects(createAdjustedPdf(first.file, DEFAULT_CONFIG, DEFAULT_APPEARANCE, pages));
  }
});

test("omitted sections are removed, parent headings survive selected descendants", () => {
  assert.deepEqual(remapOutline(chapter, [1]), []);
  const nodes = remapOutline([{ title: "Parent", pageNumber: 1, children: chapter }], [2]);
  assert.equal(nodes[0].pageNumber, 1);
  assert.equal(nodes[0].children[0].pageNumber, 1);
});


const { noteConfig, paperLayout, papers, rules, mm } = await import("../src/utils/paper.ts");

test("paper presets keep physical size, fit the source and reject impossible margins", async () => {
  const original = await source("handout", [640, 280]);
  for (const [paper, [w,h]] of Object.entries(papers)) {
    const config = { ...noteConfig("cornell", DEFAULT_CONFIG), paper, orientation:"auto" };
    const bytes = await createAdjustedPdf(original.file, config, DEFAULT_APPEARANCE);
    const pages = (await PDFDocument.load(bytes)).getPages();
    for (const [i,page] of pages.entries()) {
      assert.ok(Math.abs(page.getWidth()/mm - (i ? w : h)) < .001);
      assert.ok(Math.abs(page.getHeight()/mm - (i ? h : w)) < .001);
    }
    const layout = paperLayout({width:640,height:400}, config);
    assert.ok(Math.abs(layout.contentWidth/layout.contentHeight - 1.6) < .001);
    assert.ok(layout.expansion.bottom >= layout.frameHeight*.47 - .001);
    assert.equal(rules(layout, "cornell").length, 2);
    assert.throws(()=>paperLayout({width:640,height:400}, {...config,right:99}),RangeError);
  }
});

test("loose leaf keeps at least 15 mm of binding space and blank pages can be exported", async () => {
  const config = {...noteConfig("binder",DEFAULT_CONFIG),left:0,paper:"A5"};
  const layout = paperLayout({width:600,height:400},config);
  assert.ok(layout.expansion.left >= 15*mm);
  assert.equal(rules(layout,"binder")[0][0],15*mm);
  const doc=await PDFDocument.create();
  doc.addPage([600,400]);
  const bytes=await createAdjustedPdf(new File([await doc.save()],"blank.pdf"),config,DEFAULT_APPEARANCE);
  assert.equal((await PDFDocument.load(bytes)).getPageCount(),1);
});
