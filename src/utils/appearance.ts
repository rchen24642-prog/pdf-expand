import type { CSSProperties } from "react";
import type { AppearanceConfig, BorderStyle, ExpansionPattern } from "../types";

export function colorWithOpacity(hex: string, opacityPercent: number): string {
  const normalized = hex.replace("#", "");
  const safe =
    normalized.length === 3
      ? normalized
          .split("")
          .map((char) => `${char}${char}`)
          .join("")
      : normalized.padEnd(6, "0").slice(0, 6);

  const red = Number.parseInt(safe.slice(0, 2), 16);
  const green = Number.parseInt(safe.slice(2, 4), 16);
  const blue = Number.parseInt(safe.slice(4, 6), 16);
  const alpha = Math.max(0, Math.min(100, opacityPercent)) / 100;

  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

export function getPatternBackground(
  pattern: ExpansionPattern,
  color: string,
): string | undefined {
  if (pattern === "grid") {
    return `linear-gradient(${color} 1px, transparent 1px), linear-gradient(90deg, ${color} 1px, transparent 1px)`;
  }

  if (pattern === "lines") {
    return `linear-gradient(${color} 1px, transparent 1px)`;
  }

  return undefined;
}

export function getPatternSize(
  pattern: ExpansionPattern,
  appearance: AppearanceConfig,
): string | undefined {
  if (pattern === "grid") {
    return `${appearance.gridSize}px ${appearance.gridSize}px`;
  }

  if (pattern === "lines") {
    return `100% ${appearance.lineSpacing}px`;
  }

  return undefined;
}

export function getBorderDash(style: BorderStyle): number[] | undefined {
  if (style === "dashed") {
    return [8, 6];
  }

  if (style === "dotted") {
    return [2, 4];
  }

  return undefined;
}

export function getCanvasAppearanceStyle(appearance: AppearanceConfig) {
  const fill = colorWithOpacity(
    appearance.whitespaceColor,
    appearance.whitespaceOpacity,
  );
  const patternColor = "rgba(19, 34, 56, 0.16)";

  return {
    "--whitespace-fill": fill,
    "--whitespace-pattern-image":
      getPatternBackground(appearance.whitespacePattern, patternColor) ?? "none",
    "--whitespace-pattern-size":
      getPatternSize(appearance.whitespacePattern, appearance) ?? "auto",
    "--pdf-border-color": colorWithOpacity(
      appearance.borderColor,
      appearance.borderOpacity,
    ),
    "--pdf-border-width": `${appearance.borderWidth}px`,
  } as CSSProperties;
}

export function getExpansionAreaStyle(
  appearance: AppearanceConfig,
): CSSProperties {
  const patternColor = "rgba(19, 34, 56, 0.16)";

  return {
    backgroundColor: colorWithOpacity(
      appearance.whitespaceColor,
      appearance.whitespaceOpacity,
    ),
    backgroundImage:
      getPatternBackground(appearance.whitespacePattern, patternColor) ?? "none",
    backgroundSize:
      getPatternSize(appearance.whitespacePattern, appearance) ?? "auto",
    backgroundRepeat: "repeat",
  };
}

export function getPdfBorderStyle(
  appearance: AppearanceConfig,
): CSSProperties {
  return {
    borderColor: colorWithOpacity(
      appearance.borderColor,
      appearance.borderOpacity,
    ),
    borderWidth: `${appearance.borderEnabled ? appearance.borderWidth : 0}px`,
    borderStyle: appearance.borderStyle,
  };
}
