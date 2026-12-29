export type ExpansionMode = "fit-frame" | "keep-content";
export type ExpansionUnit = "px" | "%";
export type Language = "en" | "zh";
export type ReadingFlow = "vertical" | "horizontal";
export type PreviewMode = "grid" | "reading";
export type ExpansionPattern = "none" | "grid" | "lines";
export type BorderStyle = "solid" | "dashed" | "dotted";

export type PdfOutline = {
  title: string;
  pageNumber: number | null;
  endPageNumber?: number;
  children: PdfOutline[];
};

export type PdfSource = {
  id: string;
  file: File;
  pageCount: number;
  outline: PdfOutline[];
};

export type MergedPdf = {
  file: File;
  pageCount: number;
  outline: PdfOutline[];
};

export type ExpansionConfig = {
  perSheet?: number;
  gapMm?: number;
  scalePercent?: number;
  numberPages?: boolean;
  numberStart?: number;
  numberPosition?: "left" | "center" | "right";
  paper?: Paper;
  orientation?: "portrait" | "landscape" | "auto";
  note?: Note;
  mode: ExpansionMode;
  unit: ExpansionUnit;
  top: number;
  right: number;
  bottom: number;
  left: number;
};

export type PageExpansionState = {
  pageNumber: number;
  override?: Partial<ExpansionConfig>;
};

export type PresetId = "none" | "right-20" | "left-right-15" | "all-10";

export type PageMetrics = {
  width: number;
  height: number;
};

export type AppearanceConfig = {
  whitespaceColor: string;
  whitespaceOpacity: number;
  whitespacePattern: ExpansionPattern;
  gridSize: number;
  lineSpacing: number;
  borderEnabled: boolean;
  borderColor: string;
  borderOpacity: number;
  borderWidth: number;
  borderStyle: BorderStyle;
};


export type Paper = "A3" | "A4" | "A5" | "B5" | "JIS B5" | "Letter";
export type Note = "cornell" | "binder" | "grid" | "ruled";
