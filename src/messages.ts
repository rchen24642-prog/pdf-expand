import type { Language, PresetId } from "./types";

type Messages = {
  addPdfs: string;
  documents: string;
  sortHint: string;
  remove: string;
  moveUp: string;
  moveDown: string;
  processing: string;
  importError: string;
  allPages: string;
  selectedPages: string;
  selectAll: string;
  clearSelection: string;
  rangeHint: string;
  invalidRange: string;
  apply: string;
  selectPage: string;
  appName: string;
  appTitle: string;
  appDescription: string;
  pdfFile: string;
  noFileSelected: string;
  expansionMode: string;
  modeDescription: string;
  fitFrame: string;
  keepContent: string;
  preset: string;
  unit: string;
  linkAllSides: string;
  reset: string;
  viewer: string;
  previewReady: string;
  selectPdf: string;
  focusedMvp: string;
  emptyTitle: string;
  emptyDescription: string;
  language: string;
  english: string;
  chinese: string;
  readingFlow: string;
  verticalFlow: string;
  horizontalFlow: string;
  previewMode: string;
  gridMode: string;
  readingMode: string;
  toggleDirectory: string;
  page: string;
  pageSuffix: string;
  loadingPdf: string;
  loadPdfError: string;
  renderingPage: string;
  exportPdf: string;
  exportReady: string;
  exportInProgress: string;
  exportDescription: string;
  exportError: string;
  exportSuccess: string;
  top: string;
  right: string;
  bottom: string;
  left: string;
  fitFrameSummary: string;
  keepContentSummary: string;
  appearance: string;
  whitespaceStyle: string;
  whitespaceColor: string;
  whitespaceOpacity: string;
  whitespacePattern: string;
  gridSize: string;
  lineSpacing: string;
  patternNone: string;
  patternGrid: string;
  patternLines: string;
  pdfBorder: string;
  enableBorder: string;
  borderColor: string;
  borderOpacity: string;
  borderWidth: string;
  borderStyle: string;
  solid: string;
  dashed: string;
  dotted: string;
  thumbnails: string;
  currentPage: string;
  quickJump: string;
  jumpToPage: string;
  zoom: string;
  previousPage: string;
  nextPage: string;
  presetLabels: Record<PresetId, string>;
};

export const messages: Record<Language, Messages> = {
  en: {
    addPdfs: "Add PDFs",
    documents: "Documents",
    sortHint: "Drag to reorder. Files merge in this order.",
    remove: "Remove",
    moveUp: "Move up",
    moveDown: "Move down",
    processing: "Preparing document…",
    importError: "Unable to import or merge PDF. Check that files are valid and not password protected.",
    allPages: "All pages",
    selectedPages: "Selected pages",
    selectAll: "Select all",
    clearSelection: "Clear",
    rangeHint: "Page numbers, e.g. 1-3, 5",
    invalidRange: "Enter valid page numbers or ranges within the document.",
    apply: "Apply",
    selectPage: "Select page",
    appName: "PDF Expansion Tool",
    appTitle: "Whitespace expansion",
    appDescription: "Make room for your ideas. Arrange, expand, and export your PDFs.",
    pdfFile: "PDF file",
    noFileSelected: "No PDF selected yet",
    expansionMode: "Expansion mode",
    modeDescription:
      "Fit-frame shrinks the PDF while keeping every adjusted side exact. Keep-content preserves content size and grows the page outward.",
    fitFrame: "Fit-frame",
    keepContent: "Keep-content",
    preset: "Preset",
    unit: "Unit",
    linkAllSides: "Link all sides",
    reset: "Reset",
    viewer: "Viewer",
    previewReady:
      "Preview updates instantly as you change the global whitespace settings.",
    selectPdf: "Select PDF",
    focusedMvp: "Focused MVP",
    emptyTitle: "A little more room.",
    emptyDescription:
      "Choose one or more PDFs. Arrange their order, add whitespace, and export the pages you need.",
    language: "Language",
    english: "English",
    chinese: "Chinese",
    readingFlow: "Reading flow",
    verticalFlow: "Vertical",
    horizontalFlow: "Horizontal",
    previewMode: "Preview mode",
    gridMode: "Grid",
    readingMode: "Reading",
    toggleDirectory: "Directory",
    page: "Page",
    pageSuffix: "",
    loadingPdf: "Loading PDF...",
    loadPdfError: "Unable to load this PDF.",
    renderingPage: "Rendering page...",
    exportPdf: "Download adjusted PDF",
    exportReady: "Export all pages or your selected pages with the current settings.",
    exportInProgress: "Preparing export...",
    exportDescription:
      "The export uses the current global expansion settings for the whole document.",
    exportError: "Export failed. Please try again.",
    exportSuccess: "Adjusted PDF downloaded.",
    top: "Top",
    right: "Right",
    bottom: "Bottom",
    left: "Left",
    fitFrameSummary: "Precise margins",
    keepContentSummary: "Growing page",
    appearance: "Appearance",
    whitespaceStyle: "Whitespace area",
    whitespaceColor: "Color",
    whitespaceOpacity: "Opacity",
    whitespacePattern: "Pattern",
    gridSize: "Grid size",
    lineSpacing: "Line spacing",
    patternNone: "None",
    patternGrid: "Grid",
    patternLines: "Horizontal lines",
    pdfBorder: "PDF border",
    enableBorder: "Enable border",
    borderColor: "Border color",
    borderOpacity: "Border opacity",
    borderWidth: "Border width",
    borderStyle: "Border style",
    solid: "Solid",
    dashed: "Dashed",
    dotted: "Dotted",
    thumbnails: "Thumbnails",
    currentPage: "Current page",
    quickJump: "Quick jump",
    jumpToPage: "Jump to page",
    zoom: "Zoom",
    previousPage: "Previous",
    nextPage: "Next",
    presetLabels: {
      none: "None",
      "right-20": "Right 20%",
      "left-right-15": "Left + Right 15%",
      "all-10": "All sides 10%",
    },
  },
  zh: {
    addPdfs: "添加 PDF",
    documents: "文件列表",
    sortHint: "拖动调整顺序，文件将按此顺序合并。",
    remove: "移除",
    moveUp: "上移",
    moveDown: "下移",
    processing: "正在整理文档…",
    importError: "无法导入或合并 PDF，请确认文件有效且未设置密码保护。",
    allPages: "全部页面",
    selectedPages: "选定页面",
    selectAll: "全选",
    clearSelection: "清空",
    rangeHint: "输入页码，例如 1-3, 5",
    invalidRange: "请输入文档范围内的有效页码或页码区间。",
    apply: "应用",
    selectPage: "选择页面",
    appName: "PDF留白扩展",
    appTitle: "笔记文件留白工具",
    appDescription: "整理 PDF，为想法留出更多空间。",
    pdfFile: "PDF 文件",
    noFileSelected: "尚未选择 PDF",
    expansionMode: "扩展模式",
    modeDescription:
      "固定视口会缩小 PDF 内容，但每个已调整方向的留白值都保持精确对应；保持内容会维持内容大小并让页面向外扩展。",
    fitFrame: "固定视口",
    keepContent: "保持内容",
    preset: "预设",
    unit: "单位",
    linkAllSides: "四边联动",
    reset: "重置",
    viewer: "预览区",
    previewReady: "右侧设置修改后，这里会实时更新页面留白效果。",
    selectPdf: "选择 PDF",
    focusedMvp: "聚焦 MVP",
    emptyTitle: "给想法，多一点空间。",
    emptyDescription:
      "选择一个或多个 PDF，调整顺序与页面留白，导出你需要的页面。",
    language: "语言",
    english: "English",
    chinese: "中文",
    readingFlow: "阅读流向",
    verticalFlow: "纵向",
    horizontalFlow: "横向",
    previewMode: "预览模式",
    gridMode: "网格",
    readingMode: "阅读",
    toggleDirectory: "目录",
    page: "第",
    pageSuffix: "页",
    loadingPdf: "正在加载 PDF...",
    loadPdfError: "无法加载该 PDF。",
    renderingPage: "正在渲染页面...",
    exportPdf: "下载调整后的 PDF",
    exportReady: "按当前留白设置导出全部或选定页面。",
    exportInProgress: "正在准备导出...",
    exportDescription: "导出会对整个文档应用当前的全局留白设置。",
    exportError: "导出失败，请重试。",
    exportSuccess: "已下载调整后的 PDF。",
    top: "上",
    right: "右",
    bottom: "下",
    left: "左",
    fitFrameSummary: "精确留白",
    keepContentSummary: "页面外扩",
    appearance: "外观",
    whitespaceStyle: "外扩区域",
    whitespaceColor: "颜色",
    whitespaceOpacity: "透明度",
    whitespacePattern: "底纹",
    gridSize: "格子大小",
    lineSpacing: "横线间距",
    patternNone: "无",
    patternGrid: "格子",
    patternLines: "横线",
    pdfBorder: "PDF 边框",
    enableBorder: "启用边框",
    borderColor: "边框颜色",
    borderOpacity: "边框透明度",
    borderWidth: "边框宽度",
    borderStyle: "线条类型",
    solid: "实线",
    dashed: "虚线",
    dotted: "点线",
    thumbnails: "缩略页",
    currentPage: "当前页",
    quickJump: "快速跳转",
    jumpToPage: "跳转到页面",
    zoom: "缩放",
    previousPage: "上一页",
    nextPage: "下一页",
    presetLabels: {
      none: "无",
      "right-20": "右侧 20%",
      "left-right-15": "左右各 15%",
      "all-10": "四边 10%",
    },
  },
};
