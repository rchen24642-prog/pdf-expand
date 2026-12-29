# PDF Expand

## Mac 和 Windows 安装

1. 用桌面 Chrome 打开部署后的 HTTPS 地址，首次需要联网。右上角「安装应用」可查看准备状态和安装入口。若浏览器未提供弹窗，可通过 Chrome 菜单「投放、保存和分享」→「将网页安装为应用」安装。
2. 看到「已可离线使用」后，关闭网页，从应用列表重新启动。可以将它固定到 Mac 程序坞或 Windows 任务栏。用「文件」追加 PDF、拖动排序、替换新版，最后下载合并文件。
3. 需要继续编辑时手动点「暂存」。看到更新提示后先暂存，关闭所有旧窗口和标签页再打开。首次打开和获取更新需要联网。

## 文件与数据

| 位置 | 负责什么 |
| --- | --- |
| index.html、src/main.tsx | 浏览器入口，加载界面和样式 |
| src/App.tsx | 协调当前文件、合并顺序、模板、暂存和语言 |
| src/components/ | EmptyState 是文件库，SourceList 管文件排序与替换，PdfWorkspace 管选页和导出，PdfDocumentView 管阅读和网格，PdfPageFrame 画每张纸 |
| src/components/Tools.tsx、ControlPanel.tsx、Convert.tsx | 纸张、留白、主题和格式转换 |
| src/utils/loadPdfSource.ts、mergePdf.ts、pdfOutline.ts | 读取原稿，合并页序，重建嵌套书签和页码映射 |
| src/utils/paper.ts、sheets.ts、expansion.ts、appearance.ts | 纸型、等间距排版、缩放、留白及样式。预览与导出共用布局计算 |
| src/utils/exportPdf.ts | 将选页、排版、页码、目录写入新 PDF，保留本地原稿 |
| src/utils/library.ts | IndexedDB 保存草稿与模板，entries 存索引和样式，sources 只为暂存保存原文件 |
| public/manifest.webmanifest、public/icon* | 桌面应用名称、启动路径、独立窗口和图标 |
| src/components/Desktop.tsx、src/sw.js、scripts/build-pwa.mjs | 安装入口、离线缓存和版本更新，构建时自动收集资源并生成 dist/sw.js |
| tests/ | PDF 工作流和离线缓存测试 |
| package.json、package-lock.json、vite.config.ts | 命令、锁定的依赖和构建配置 |
| dist/ | 构建输出，部署时使用。不要手改或放入个人 PDF |

原稿由浏览器读取，不随代码部署。应用资源在 Cache Storage，主题偏好在 localStorage，暂存和模板在 IndexedDB。浏览器、电脑、用户配置或网址不同，数据相互独立。单文件离线版的暂存也不会自动迁移。清除站点数据可能移除以上内容。重要的原稿和导出结果请另存到磁盘。

## 本地开发与验证

使用 Node.js 24 和 npm。在仓库根目录执行以下命令。

```sh
npm ci
npm test
npm run build
npm run test:pwa
npm run preview
```

开发可运行 npm run dev。PWA 注册仅在生产构建打开，使用 localhost 或 HTTPS 访问，直接双击 dist/index.html 无法安装。缓存测试使用模拟网络与缓存接口。真实设备验收时请在联网首次启动后检查离线状态，再断网关闭重开，用两份 PDF 测试合并、暂存和导出。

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

### 自由扩展的四边计算

默认「向外加边」。以 PDF 的可见页面边缘为起点，原稿已有的白边仍属于原稿。左右百分比乘原稿宽度，上下百分比乘原稿高度。改变原稿大小时，外框随内容改变，四边不额外分摊缩放产生的空间。「缩小原稿」模式也使用相同的边距基准。设置成品页码时底部最少保留 9 mm。固定纸张仍按最小边距等比排版。实际外边距显示在阅读预览上方，单位为 mm。

### Units

- Both paper modes convert CSS pixels to PDF points at 0.75 pt per px.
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

## 纸张、模板和显示

- 在「留白」中选成品纸张。A3、A4、A5、ISO B5（176 × 250 mm）、JIS B5（182 × 257 mm）和 Letter 支持纵向、横向和逐页随原稿。固定纸张时按成品宽高计算百分比，1 CSS px 按 0.75 PDF pt 换算。先保留最小边距，再等比例放入原稿。边距超出可用范围时应减小数值。选择自由扩展恢复原始两种模式。
- 「模板」可选康奈尔笔记（左侧提示、右侧讲义与笔记、底部总结）、活页纸（左侧至少留出 15 mm，不印孔位）、方格批注和下方横线。先选纸张再套用模板会保留纸张和方向。直接从空白配置选择时默认 A4 纵向。可以另存为个人模板。所有页面共享设置。
- 左栏再次点击可收起。网格用于选页，阅读用于查看实际留白，阅读可切横向和纵向。头像旁的设置可切换六种主题色及白天、黑夜或跟随系统。外观偏好仅保存在当前浏览器，不改变文档颜色。

## 格式转换

| 入口 | 选项 | 结果 |
| --- | --- | --- |
| PDF 转图片 | 从工作区选择合并原稿或含模板的成品，也可单独打开本地 PDF。页码留空为全部，支持 1-3,5 和中文逗号。重复页去重并按原稿页码排序。 | PNG 无损或 JPG（质量 92%），96 / 150 / 300 DPI。每页一图，单页直接下载，多页按原始页码命名打包 ZIP。 |
| HTML 转 PDF | 选择独立的 UTF-8 HTML / HTM 文件，选择纸张、横纵向和 0 / 8 / 12 / 20 mm 页边距。 | 点击打开打印预览，选择另存为 PDF。关闭浏览器页眉页脚，按需启用背景图形。以打印预览的纸张、分页和缩放为准。 |

图片转换逐页栅格化，超出单页 3200 万像素、单边 16000 像素或图片累计 150 MiB 时建议降分辨率或分批。取消操作在当前处理步骤完成后生效。转换窗口关闭不覆盖工作区。

HTML 文件限 12 MiB。支持静态文本、表格、内联样式、内嵌图片及打印样式。预览在受限框架中渲染，禁用脚本和外部资源。网页链接、登录态、动态图表和同目录资源不在本版本范围内。转换不会上传文档。桌面浏览器的打印对话框和可用目标因系统而异。

## 多页合印与页码

在「留白」输入每张 1–4 页，或点击排版图标。自由扩展时切到多页或指定纸张方向会采用 A4，可再更改纸型。纵向 2、3 页上下排，横向 2、3 页左右排，4 页按从左到右、从上到下的顺序排成 2 × 2。「随原稿」按每张的第一份原稿决定方向。底部横向和纵向按钮只控制阅读滚动方向。

间距可设 0–30 mm，原稿大小可在适应可用空间的 10%–100% 之间调整。末张保留未使用的位置。勾选「添加成品页码」后，每张纸印一个页码，可设置起始值及左下、居中或右下位置。页脚至少占 9 mm，固定纸张内缩放原稿，自由扩展时补足页脚。原稿自带的编号会保留。

网格和选页范围使用原稿页码，阅读视图和跳转框使用成品张序。导出时先筛选再合印，目录指向对应的成品张。图片转换选「含留白和模板」按成品张输出，选「合并原稿」仍按原稿单页输出。
