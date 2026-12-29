import type { AppearanceConfig, ExpansionConfig, PresetId } from "./types";

export const DEFAULT_CONFIG: ExpansionConfig = {
  mode: "keep-content",
  unit: "%",
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
};

export const PRESETS: Record<PresetId, ExpansionConfig> = {
  none: {
    ...DEFAULT_CONFIG,
  },
  "right-20": {
    ...DEFAULT_CONFIG,
    right: 20,
  },
  "left-right-15": {
    ...DEFAULT_CONFIG,
    left: 15,
    right: 15,
  },
  "all-10": {
    ...DEFAULT_CONFIG,
    top: 10,
    right: 10,
    bottom: 10,
    left: 10,
  },
};

export const DEFAULT_APPEARANCE: AppearanceConfig = {
  whitespaceColor: "#f3eadc",
  whitespaceOpacity: 85,
  whitespacePattern: "grid",
  gridSize: 18,
  lineSpacing: 16,
  borderEnabled: false,
  borderColor: "#5b6472",
  borderOpacity: 55,
  borderWidth: 1,
  borderStyle: "solid",
};
