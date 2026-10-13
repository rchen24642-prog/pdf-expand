import { useEffect, useMemo, useState } from "react";
import { ControlPanel } from "./components/ControlPanel";
import { EmptyState } from "./components/EmptyState";
import { PdfWorkspace } from "./components/PdfWorkspace";
import { DEFAULT_APPEARANCE, DEFAULT_CONFIG, PRESETS } from "./constants";
import { messages } from "./messages";
import { SourceList } from "./components/SourceList";
import { loadPdfSource } from "./utils/loadPdfSource";
import { mergePdfSources } from "./utils/mergePdf";
import type {
  AppearanceConfig,
  ExpansionConfig,
  ExpansionUnit,
  Language,
  PresetId,
  ReadingFlow,
  BorderStyle,
  ExpansionPattern,
  PdfSource,
  MergedPdf,
} from "./types";

function matchesPreset(config: ExpansionConfig, presetId: PresetId): boolean {
  const preset = PRESETS[presetId];

  return (
    config.mode === preset.mode &&
    config.unit === preset.unit &&
    config.top === preset.top &&
    config.right === preset.right &&
    config.bottom === preset.bottom &&
    config.left === preset.left
  );
}

function getPresetId(config: ExpansionConfig): PresetId {
  const presetIds = Object.keys(PRESETS) as PresetId[];
  const matched = presetIds.find((presetId) => matchesPreset(config, presetId));
  return matched ?? "none";
}

export default function App() {
  const [sources, setSources] = useState<PdfSource[]>([]);
  const [merged, setMerged] = useState<MergedPdf | null>(null);
  const [importing, setImporting] = useState(false);
  const [merging, setMerging] = useState(false);
  const [documentError, setDocumentError] = useState(false);
  const [config, setConfig] = useState<ExpansionConfig>(DEFAULT_CONFIG);
  const [appearance, setAppearance] =
    useState<AppearanceConfig>(DEFAULT_APPEARANCE);
  const [linkAllSides, setLinkAllSides] = useState(false);
  const [language, setLanguage] = useState<Language>("en");
  const [readingFlow, setReadingFlow] = useState<ReadingFlow>("vertical");

  const presetId = useMemo(() => getPresetId(config), [config]);
  const copy = messages[language];
  const file = merged?.file ?? null;
  const busy = importing || merging;

  useEffect(() => {
    let cancelled = false;
    if (!sources.length) { setMerged(null); setMerging(false); return; }
    setMerging(true);
    mergePdfSources(sources).then((result) => {
      if (!cancelled) { setMerged(result); setDocumentError(false); }
    }).catch(() => {
      if (!cancelled) { setMerged(null); setDocumentError(true); }
    }).finally(() => { if (!cancelled) setMerging(false); });
    return () => { cancelled = true; };
  }, [sources]);

  const handleFileChange = async (files: File[]) => {
    if (!files.length || busy) return;
    setImporting(true);
    setDocumentError(false);
    try {
      // Import as a batch so a failed file cannot silently change the document.
      const additions = await Promise.all(files.map(loadPdfSource));
      setMerging(true);
      setSources((current) => [...current, ...additions]);
    } catch { setDocumentError(true); }
    finally { setImporting(false); }
  };

  const handleModeChange = (mode: ExpansionConfig["mode"]) => {
    setConfig((current) => ({ ...current, mode }));
  };

  const handleUnitChange = (unit: ExpansionUnit) => {
    setConfig((current) => ({ ...current, unit }));
  };

  const handleSideChange = (
    side: "top" | "right" | "bottom" | "left",
    value: number,
  ) => {
    setConfig((current) => {
      if (!linkAllSides) {
        return {
          ...current,
          [side]: value,
        };
      }

      return {
        ...current,
        top: value,
        right: value,
        bottom: value,
        left: value,
      };
    });
  };

  const handlePresetChange = (nextPresetId: PresetId) => {
    setConfig(PRESETS[nextPresetId]);
  };

  const handleReset = () => {
    setConfig(DEFAULT_CONFIG);
    setAppearance(DEFAULT_APPEARANCE);
    setLinkAllSides(false);
  };

  const handleAppearanceNumberChange = (
    key:
      | "whitespaceOpacity"
      | "gridSize"
      | "lineSpacing"
      | "borderOpacity"
      | "borderWidth",
    value: number,
  ) => {
    setAppearance((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const handleAppearanceColorChange = (
    key: "whitespaceColor" | "borderColor",
    value: string,
  ) => {
    setAppearance((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const handlePatternChange = (whitespacePattern: ExpansionPattern) => {
    setAppearance((current) => ({
      ...current,
      whitespacePattern,
    }));
  };

  const handleBorderEnabledChange = (borderEnabled: boolean) => {
    setAppearance((current) => ({
      ...current,
      borderEnabled,
    }));
  };

  const handleBorderStyleChange = (borderStyle: BorderStyle) => {
    setAppearance((current) => ({
      ...current,
      borderStyle,
    }));
  };

  return (
    <div className="app-shell">
      <main className="app-layout">
        <section className="viewer-pane" aria-label="PDF viewer">
          {file && merged ? (
            <PdfWorkspace
              key={sources.map((source) => source.id).join(":") + file.lastModified}
              file={file}
              outline={merged.outline}
              pageCount={merged.pageCount}
              busy={busy}
              config={config}
              appearance={appearance}
              readingFlow={readingFlow}
              onReadingFlowChange={setReadingFlow}
              language={language}
            />
          ) : (
            <EmptyState onFileChange={handleFileChange} copy={copy} />
          )}
        </section>

        <aside className="panel-pane">
          <ControlPanel
            language={language}
            readingFlow={readingFlow}
            documentControls={<SourceList sources={sources} language={language} busy={busy}
              error={documentError ? copy.importError : ""} onAdd={handleFileChange}
              onChange={(next) => { setMerging(next.length > 0); setSources(next); }} />}
            config={config}
            appearance={appearance}
            linkAllSides={linkAllSides}
            presetId={presetId}
            copy={copy}
            onModeChange={handleModeChange}
            onUnitChange={handleUnitChange}
            onSideChange={handleSideChange}
            onPresetChange={handlePresetChange}
            onLinkAllSidesChange={setLinkAllSides}
            onLanguageChange={setLanguage}
            onReadingFlowChange={setReadingFlow}
            onAppearanceNumberChange={handleAppearanceNumberChange}
            onAppearanceColorChange={handleAppearanceColorChange}
            onPatternChange={handlePatternChange}
            onBorderEnabledChange={handleBorderEnabledChange}
            onBorderStyleChange={handleBorderStyleChange}
            onReset={handleReset}
          />
        </aside>
      </main>
    </div>
  );
}
