import type { ExpansionConfig, PageMetrics } from "../types";

export type ResolvedExpansion = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

export type FitFrameLayout = {
  mode: "fit-frame";
  frameWidth: number;
  frameHeight: number;
  contentWidth: number;
  contentHeight: number;
  renderedPdfWidth: number;
  renderedPdfHeight: number;
  scale: number;
  expansion: ResolvedExpansion;
};

export type KeepContentLayout = {
  mode: "keep-content";
  totalWidth: number;
  totalHeight: number;
  renderedPdfWidth: number;
  renderedPdfHeight: number;
  expansion: ResolvedExpansion;
};

export type PageLayout = FitFrameLayout | KeepContentLayout;

export const pointsPerPixel = 72 / 96;

const clamp = (value: number) => Math.max(0, value);

export function resolveExpansion(
  config: ExpansionConfig,
  metrics: PageMetrics,
): ResolvedExpansion {
  if (config.unit === "px") {
    return {
      top: clamp(config.top) * pointsPerPixel,
      right: clamp(config.right) * pointsPerPixel,
      bottom: clamp(config.bottom) * pointsPerPixel,
      left: clamp(config.left) * pointsPerPixel,
    };
  }

  return {
    top: clamp((config.top / 100) * metrics.height),
    right: clamp((config.right / 100) * metrics.width),
    bottom: clamp((config.bottom / 100) * metrics.height),
    left: clamp((config.left / 100) * metrics.width),
  };
}

export function getFitFrameLayout(
  baseFrameWidth: number,
  baseFrameHeight: number,
  metrics: PageMetrics,
  config: ExpansionConfig,
): FitFrameLayout {
  const expansion = resolveExpansion(config, metrics);
  const baseScale = Math.min(
    baseFrameWidth / metrics.width,
    baseFrameHeight / metrics.height,
  );
  const baseRenderedWidth = metrics.width * baseScale;
  const baseRenderedHeight = metrics.height * baseScale;
  const widthLimitedScale =
    expansion.left > 0 || expansion.right > 0
      ? Math.max(48, baseRenderedWidth - expansion.left - expansion.right) /
        metrics.width
      : Number.POSITIVE_INFINITY;
  const heightLimitedScale =
    expansion.top > 0 || expansion.bottom > 0
      ? Math.max(48, baseRenderedHeight - expansion.top - expansion.bottom) /
        metrics.height
      : Number.POSITIVE_INFINITY;

  const scale = Math.min(baseScale, widthLimitedScale, heightLimitedScale);
  const renderedPdfWidth = metrics.width * scale;
  const renderedPdfHeight = metrics.height * scale;
  const contentWidth = renderedPdfWidth;
  const contentHeight = renderedPdfHeight;
  const frameWidth = renderedPdfWidth + expansion.left + expansion.right;
  const frameHeight = renderedPdfHeight + expansion.top + expansion.bottom;

  return {
    mode: "fit-frame",
    frameWidth,
    frameHeight,
    contentWidth,
    contentHeight,
    renderedPdfWidth,
    renderedPdfHeight,
    scale,
    expansion,
  };
}

export function getKeepContentLayout(
  baseRenderWidth: number,
  metrics: PageMetrics,
  config: ExpansionConfig,
): KeepContentLayout {
  const expansion = resolveExpansion(config, metrics);
  const scale = baseRenderWidth / metrics.width;
  const renderedPdfWidth = baseRenderWidth;
  const renderedPdfHeight = metrics.height * scale;

  return {
    mode: "keep-content",
    totalWidth: renderedPdfWidth + expansion.left + expansion.right,
    totalHeight: renderedPdfHeight + expansion.top + expansion.bottom,
    renderedPdfWidth,
    renderedPdfHeight,
    expansion,
  };
}
