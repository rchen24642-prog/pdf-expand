# PDF Expansion Tool

A focused local MVP for expanding the whitespace around PDF pages.

This app is intentionally narrow in scope. It lets a user:

- upload multiple PDFs and drag to arrange their merge order
- build a file-name directory with each PDF's existing bookmarks nested underneath
- view all pages in a single viewer
- expand whitespace on the top, right, bottom, and left
- switch between `fit-frame` and `keep-content`
- switch the UI between English and Chinese
- switch document reading flow between vertical and horizontal
- zoom the preview with a slider
- browse all pages with thumbnails and quick jump controls
- apply presets and update values in real time
- style the expanded whitespace area with color and patterns
- add an optional border around the original PDF page
- download an adjusted PDF with all pages or a selected subset

It does not include annotation, notes, backend storage, or collaboration features.

## Returning to a document

- **Save draft / 暂存** stores the original PDFs in order, their bookmarks, and the current layout in IndexedDB. Reopen a draft from Library. Save again after edits and confirm the same name to update it.
- **Replace / 替换** swaps one source in place and rebuilds the merged document. Use it for a revised PDF that includes older pages. Use Add PDFs only for separate new material.
- **Save template / 保存模板** stores margins, units, mode, linked sides, background, pattern and border without any files. Choose a template in Library to apply it to the whole workspace, including later additions. Switching tabs retains the current workspace.
- Data is local to this site and browser profile. Clearing site data, private browsing or storage eviction can remove it. Keep original files separately. No file watcher, cloud sync or automatic saving. Exported PDFs have the layout applied permanently. For future edits, start from the draft or original PDF.
- The reading view previews margins. Grid thumbnails show original pages for selection.

## Tech stack

- React
- TypeScript
- Vite
- `react-pdf` / PDF.js for in-browser PDF rendering
- `pdf-lib` for export

## How expansion works

The viewer applies a single global expansion config to every page.

### `fit-frame`

- The PDF shrinks proportionally.
- Each adjusted side keeps its exact whitespace value.
- The final container is derived from the shrunken PDF size plus the configured top/right/bottom/left values.

Formula:

- `containerWidth = renderedPdfWidth + left + right`
- `containerHeight = renderedPdfHeight + top + bottom`

### `keep-content`

- The PDF content keeps the same rendered size.
- Added whitespace increases the total page size.
- The page grows outward inside the scrollable viewer.

Formula:

- `totalWidth = left + pdfWidth + right`
- `totalHeight = top + pdfHeight + bottom`

### Units

- `px` uses the exact pixel values entered in the controls.
- `%` resolves left/right against page width and top/bottom against page height.

## Reading flow

The viewer supports two document-level flow modes:

- `Vertical`: pages are stacked top to bottom and the preview area scrolls vertically.
- `Horizontal`: pages are arranged left to right and the preview area scrolls horizontally.

This only changes how pages are arranged in the preview. It does not change the underlying expansion settings.

## Preview workspace

The preview area now includes:

- a compact bottom toolbar
- a collapsed-by-default directory rail on the left
- `Grid` mode for browsing all page thumbnails
- `Reading` mode for focused page reading
- previous/next arrows and direct page jump in reading mode
- a zoom slider in the bottom toolbar

The page-jump input accepts valid integers from `1` to the total page count and applies on Enter in reading mode.

## Appearance controls

You can style the expanded whitespace area with:

- background color
- opacity
- pattern: none, grid, or horizontal lines
- adjustable grid size
- adjustable line spacing

You can also enable a border around the original PDF page and configure:

- border color
- opacity
- width
- line style: solid, dashed, or dotted

## Language switch

The interface can be switched instantly between:

- English
- Chinese

The language setting applies to visible UI labels, controls, and viewer copy.

## Layout behavior

- The app uses a two-column layout with the preview taking roughly 60% of the width and the settings panel taking roughly 40%.
- The PDF preview and settings panel have independent scroll containers.
- Scrolling inside the preview does not move the settings panel, and vice versa.
- The left directory rail stays collapsed by default and expands on demand.

## Export

Use the export button in the viewer header to download the document with the currently applied global expansion settings. Choose **All pages** or **Selected pages**. In grid view, check the page labels to select pages. Alternatively, enter a range such as `1-3, 5` and press Enter or Apply. Chinese commas are accepted. Duplicate page numbers are removed; pages always export in the document's order. Empty and invalid selections cannot be exported.

Current export behavior:

- `fit-frame` export derives the final page size from the proportionally reduced content plus the exact configured margins.
- `fit-frame` export keeps each configured side exact while shrinking the PDF content proportionally.
- `keep-content` export increases the exported page size outward based on the expansion values.
- Export applies to all pages or only the selected pages.
- Export includes the file-name directory and supported nested bookmarks. Destinations are remapped to the exported page numbers. A file heading is retained if any of its pages is selected; bookmarks pointing to omitted pages are removed unless they have retained children.
- Export also includes the current whitespace color/pattern, pattern sizing, and optional PDF border.

### Export implementation note

This iteration exports by embedding the original PDF pages into a new PDF and drawing the whitespace fills, patterns, and border around them.

## Multiple PDFs and directories

Use **Add PDFs** to choose multiple files at once or append files later. Drag a file row onto another to reorder it; up/down buttons provide the same action for keyboard and touch users. Remove a file with its remove button. The preview is regenerated in the listed order. Page selections reset after adding, removing, or reordering files so they cannot silently refer to different content.

Each file name (without `.pdf`) becomes a top-level bookmark. Its existing PDF bookmarks become nested entries; named and explicit page destinations are resolved and shifted to their new page numbers. In reading mode, open the collapsed directory to navigate these entries. The directory occupies 15% of the left pane. Grid mode shows all page thumbnails and selection checkboxes.

All PDF processing happens locally in your browser. No file uploads to a server are required. The Apple-inspired interface uses neutral surfaces, restrained borders, compact segmented controls, and the existing lemon-green accent.

## Verification

With Node.js 24 or newer, run `npm test` for merge-order, nested-directory, page-selection, vector-export, and expansion regression checks. `npm run build` checks TypeScript and the production build.

`tests/browser-smoke.mjs` performs actual browser checks using Playwright and an installed Edge browser. Start Vite first, then run `node tests/browser-smoke.mjs`; optionally pass a Playwright module path and local Vite URL as its first and second arguments. The script generates sample PDFs, drags files, checks layouts and independent scrolling, switches languages, and downloads and reads a selected-page PDF. Artifacts are written to the ignored `.test-artifacts/` folder.

## Getting started

```bash
npm install --cache .npm-cache
npm run dev
```

For a production build:

```bash
npm run build
```

## MVP limitations

- Expansion settings are global for all pages.
- Password-protected, malformed, or unsupported PDFs cannot be merged. A failed import batch leaves the current file list unchanged.
- PDF directories are bookmarks, not automatically detected headings from page text. External links and unsupported bookmark actions have no page jump target.
- Export preserves page content as vector PDF objects, but does not preserve interactive forms, original annotations, embedded files, or digital signatures.
- There is no per-page override UI yet.
- Export keeps the embedded original PDF page content sharp, while the surrounding whitespace styling is drawn separately.
- Large PDFs may be heavy because the MVP renders all pages in the browser.
- Exporting large PDFs may take noticeable time in the browser.
- Text and annotation layers are disabled to keep rendering simple and stable.

## Future ideas

- per-page override controls
- annotation layer on top of the expanded canvas
- page virtualization for very large documents
