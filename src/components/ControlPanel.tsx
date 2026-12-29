import type { ChangeEvent, ReactNode } from "react";
import { messages } from "../messages";
import type {
  AppearanceConfig,
  BorderStyle,
  ExpansionConfig,
  ExpansionMode,
  ExpansionPattern,
  ExpansionUnit,
  Language,
  PresetId,
} from "../types";

type ControlPanelProps = {
  documentControls: ReactNode;
  tab: number;
  paperControls: ReactNode;
  config: ExpansionConfig;
  appearance: AppearanceConfig;
  linkAllSides: boolean;
  presetId: PresetId;
  language: Language;
  copy: (typeof messages)[Language];
  onModeChange: (mode: ExpansionMode) => void;
  onUnitChange: (unit: ExpansionUnit) => void;
  onSideChange: (
    side: "top" | "right" | "bottom" | "left",
    value: number,
  ) => void;
  onPresetChange: (presetId: PresetId) => void;
  onLinkAllSidesChange: (value: boolean) => void;
  onAppearanceNumberChange: (
    key:
      | "whitespaceOpacity"
      | "gridSize"
      | "lineSpacing"
      | "borderOpacity"
      | "borderWidth",
    value: number,
  ) => void;
  onAppearanceColorChange: (
    key: "whitespaceColor" | "borderColor",
    value: string,
  ) => void;
  onPatternChange: (pattern: ExpansionPattern) => void;
  onBorderEnabledChange: (value: boolean) => void;
  onBorderStyleChange: (style: BorderStyle) => void;
  onReset: () => void;
};

const sideFields: Array<{
  key: "top" | "right" | "bottom" | "left";
}> = [
  { key: "top" },
  { key: "right" },
  { key: "bottom" },
  { key: "left" },
];

function parseNumericValue(event: ChangeEvent<HTMLInputElement>): number {
  const nextValue = Number(event.target.value);

  if (Number.isNaN(nextValue)) {
    return 0;
  }

  return Math.max(0, nextValue);
}

export function ControlPanel({
  documentControls, tab, paperControls,
  config,
  appearance,
  linkAllSides,
  presetId,
  language,
  copy,
  onModeChange,
  onUnitChange,
  onSideChange,
  onPresetChange,
  onLinkAllSidesChange,
  onAppearanceNumberChange,
  onAppearanceColorChange,
  onPatternChange,
  onBorderEnabledChange,
  onBorderStyleChange,
  onReset,
}: ControlPanelProps) {
  const sideLabels = {
    top: copy.top,
    right: copy.right,
    bottom: copy.bottom,
    left: copy.left,
  };

  return (
    <div className="control-panel" hidden={tab===1}>
      {tab===0 && documentControls}
      {tab===2 && <>
      <h2>{language === "zh" ? "留白设置" : "Page layout"}</h2>
      {paperControls}
      <section hidden={!!config.paper} className="panel-card">
        <div className="section-head">
          <span className="label-title">{copy.expansionMode}</span>
          <p className="section-copy">{copy.modeDescription}</p>
        </div>

        <div className="segmented-control" role="tablist" aria-label="Mode">
          <button
            type="button"
            className={config.mode === "fit-frame" ? "is-active" : ""}
            onClick={() => onModeChange("fit-frame")}
          >
            {copy.fitFrame}
          </button>
          <button
            type="button"
            className={config.mode === "keep-content" ? "is-active" : ""}
            onClick={() => onModeChange("keep-content")}
          >
            {copy.keepContent}
          </button>
        </div>
      </section>

      <section className="panel-card">
        <label className="field">
          <span className="label-title">{copy.preset}</span>
          <select
            value={presetId}
            onChange={(event) =>
              onPresetChange(event.target.value as PresetId)
            }
          >
            {(Object.keys(copy.presetLabels) as PresetId[]).map((option) => (
              <option key={option} value={option}>
                {copy.presetLabels[option]}
              </option>
            ))}
          </select>
        </label>

        <div className="field-row">
          <label className="field">
            <span className="label-title">{copy.unit}</span>
            <div className="segmented-control compact">
              <button
                type="button"
                className={config.unit === "px" ? "is-active" : ""}
                onClick={() => onUnitChange("px")}
              >
                px
              </button>
              <button
                type="button"
                className={config.unit === "%" ? "is-active" : ""}
                onClick={() => onUnitChange("%")}
              >
                %
              </button>
            </div>
          </label>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={linkAllSides}
              onChange={(event) => onLinkAllSidesChange(event.target.checked)}
            />
            <span>{copy.linkAllSides}</span>
          </label>
        </div>

        <small className="section-copy">
          {config.paper
            ? (language==="zh"?"固定纸张设置的是最小边距，等比排版可能增加留白。":"Fixed sheets use minimum margins. Fitting can add extra space.")
            : (language==="zh"?"从原稿页面边缘算起。左右按原宽，上下按原高。":"From the page edge. Percentages use the original width or height.")}
          {config.numberPages && (language==="zh"?" 页码要求底边至少 9 mm。":" Numbering reserves at least 9 mm below.")}
        </small>
        <div className="input-grid">
          {sideFields.map((field) => (
            <label className="field" key={field.key}>
              <span className="label-title">{sideLabels[field.key]}</span>
              <div className="numeric-input">
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={config[field.key]}
                  onChange={(event) =>
                    onSideChange(field.key, parseNumericValue(event))
                  }
                />
                <span>{config.unit}</span>
              </div>
            </label>
          ))}
        </div>

        <button type="button" className="secondary-button" onClick={onReset}>
          {copy.reset}
        </button>
      </section>

      </>}
      <section hidden={tab!==3} className="panel-card">
        <div className="section-head">
          <span className="label-title">{copy.appearance}</span>
        </div>

        <label className="field">
          <span className="label-title">{copy.whitespaceStyle}</span>
          <div className="field-row">
            <label className="field">
              <span className="field-inline-label">{copy.whitespaceColor}</span>
              <input
                className="color-input"
                type="color"
                value={appearance.whitespaceColor}
                onChange={(event) =>
                  onAppearanceColorChange("whitespaceColor", event.target.value)
                }
              />
            </label>

            <label className="field">
              <span className="field-inline-label">
                {copy.whitespaceOpacity}
              </span>
              <div className="numeric-input">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  value={appearance.whitespaceOpacity}
                  onChange={(event) =>
                    onAppearanceNumberChange(
                      "whitespaceOpacity",
                      parseNumericValue(event),
                    )
                  }
                />
                <span>%</span>
              </div>
            </label>
          </div>
        </label>

        <label className="field">
          <span className="label-title">{copy.whitespacePattern}</span>
          <select
            value={appearance.whitespacePattern}
            onChange={(event) =>
              onPatternChange(event.target.value as ExpansionPattern)
            }
          >
            <option value="none">{copy.patternNone}</option>
            <option value="grid">{copy.patternGrid}</option>
            <option value="lines">{copy.patternLines}</option>
          </select>
        </label>

        {appearance.whitespacePattern === "grid" ? (
          <label className="field">
            <span className="field-inline-label">{copy.gridSize}</span>
            <div className="numeric-input">
              <input
                type="number"
                min="4"
                step="1"
                value={appearance.gridSize}
                onChange={(event) =>
                  onAppearanceNumberChange("gridSize", parseNumericValue(event))
                }
              />
              <span>px</span>
            </div>
          </label>
        ) : null}

        {appearance.whitespacePattern === "lines" ? (
          <label className="field">
            <span className="field-inline-label">{copy.lineSpacing}</span>
            <div className="numeric-input">
              <input
                type="number"
                min="4"
                step="1"
                value={appearance.lineSpacing}
                onChange={(event) =>
                  onAppearanceNumberChange(
                    "lineSpacing",
                    parseNumericValue(event),
                  )
                }
              />
              <span>px</span>
            </div>
          </label>
        ) : null}
      </section>

      <section hidden={tab!==4} className="panel-card">
        <div className="section-head">
          <span className="label-title">{copy.pdfBorder}</span>
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={appearance.borderEnabled}
            onChange={(event) => onBorderEnabledChange(event.target.checked)}
          />
          <span>{copy.enableBorder}</span>
        </label>

        <div className="field-row">
          <label className="field">
            <span className="field-inline-label">{copy.borderColor}</span>
            <input
              className="color-input"
              type="color"
              value={appearance.borderColor}
              onChange={(event) =>
                onAppearanceColorChange("borderColor", event.target.value)
              }
            />
          </label>

          <label className="field">
            <span className="field-inline-label">{copy.borderOpacity}</span>
            <div className="numeric-input">
              <input
                type="number"
                min="0"
                max="100"
                step="1"
                value={appearance.borderOpacity}
                onChange={(event) =>
                  onAppearanceNumberChange(
                    "borderOpacity",
                    parseNumericValue(event),
                  )
                }
              />
              <span>%</span>
            </div>
          </label>
        </div>

        <div className="field-row">
          <label className="field">
            <span className="field-inline-label">{copy.borderWidth}</span>
            <div className="numeric-input">
              <input
                type="number"
                min="0"
                step="1"
                value={appearance.borderWidth}
                onChange={(event) =>
                  onAppearanceNumberChange(
                    "borderWidth",
                    parseNumericValue(event),
                  )
                }
              />
              <span>px</span>
            </div>
          </label>

          <label className="field">
            <span className="field-inline-label">{copy.borderStyle}</span>
            <select
              value={appearance.borderStyle}
              onChange={(event) =>
                onBorderStyleChange(event.target.value as BorderStyle)
              }
            >
              <option value="solid">{copy.solid}</option>
              <option value="dashed">{copy.dashed}</option>
              <option value="dotted">{copy.dotted}</option>
            </select>
          </label>
        </div>
      </section>
    </div>
  );
}
