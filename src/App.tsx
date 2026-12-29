import { Desktop } from "./components/Desktop";
import { SettingsMenu, Rail, PaperOptions, NoteCards } from "./components/Tools";
import { Convert } from "./components/Convert";
import { noteConfig } from "./utils/paper";
import type { Note } from "./types";
import { useEffect, useMemo, useState } from "react";
import { getSources, listEntries, removeEntry, saveEntry, type Entry } from "./utils/library";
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
  const [language, setLanguage] = useState<Language>("zh");
  const [readingFlow, setReadingFlow] = useState<ReadingFlow>("vertical");

  const presetId = useMemo(() => getPresetId(config), [config]);
  const copy = messages[language];
  const file = merged?.file ?? null;
  const [tab,setTab]=useState(2);
  const [convert,setConvert]=useState(false);
  function applyNote(note:Note){
    setConfig(noteConfig(note,config));
    setAppearance({...DEFAULT_APPEARANCE,whitespacePattern:note==="grid"?"grid":"lines",
      whitespaceColor:note==="grid"?"#f6f4ff":"#fbfcff",whitespaceOpacity:100,lineSpacing:20,gridSize:14});
    setLinkAllSides(false);
    setTab(2);
    setHome(false);
    setNotice("");
  }
  const [home, setHome] = useState(true);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [draftName, setDraftName] = useState("");
  const busy = importing || merging || saving;
  const zh = language === "zh";
  const storageError = zh ? "无法读写本地存储，请检查浏览器权限和剩余空间。" : "Check browser storage permissions and available space.";

  useEffect(() => {
    listEntries().then(setEntries).catch(() => setNotice(storageError));
  }, []);

  useEffect(() => {
    document.documentElement.lang = zh ? "zh-CN" : "en";
  }, [zh]);

  const startNew = () => {
    if (sources.length && !confirm(zh ? "新建工作区将清空当前编辑内容。已暂存的文件会保留。继续？" : "Clear the workspace? Saved drafts will be kept.")) return;
    setSources([]);
    setMerged(null);
    setDocumentError(false);
    setNotice("");
    setDraftName("");
    handleReset();
    setConfig(DEFAULT_CONFIG);
    setHome(false);
  };

  const save = async (kind: Entry["kind"]) => {
    const draft = kind === "draft";
    const name = window.prompt(draft
      ? (zh ? "暂存原文件、顺序和布局到此浏览器" : "Save originals, order and layout in this browser")
      : (zh ? "模板名称（只保存布局和样式）" : "Template name (layout and style only)"),
      draft ? draftName || sources[0]?.file.name.replace(/\.pdf$/i, "") : "")?.trim();
    if (!name) return;
    if (entries.some(e => e.kind === kind && e.name === name) &&
        !confirm(zh ? "覆盖已有的「" + name + "」？" : "Overwrite " + name + "?")) return;
    setSaving(true);
    try {
      const canvas = document.querySelector<HTMLCanvasElement>(".pdf-surface canvas,.grid-thumb-canvas canvas");
      let cover: string | undefined;
      if (draft && canvas?.width && canvas.height) {
        const thumbnail = document.createElement("canvas");
        const scale = Math.min(400/canvas.width,280/canvas.height);
        thumbnail.width = canvas.width*scale;
        thumbnail.height = canvas.height*scale;
        thumbnail.getContext("2d")?.drawImage(canvas,0,0,thumbnail.width,thumbnail.height);
        cover = thumbnail.toDataURL("image/jpeg",.85);
      }
      await saveEntry({ cover, kind, name, updated: Date.now(), config, appearance, linkAllSides,
        pages: draft ? merged!.pageCount : 0 }, sources);
      if (draft) setDraftName(name);
      setEntries(await listEntries());
      setNotice((zh ? "已保存到此浏览器 · " : "Saved locally · ") + name);
    } catch { setNotice(storageError); }
    finally { setSaving(false); }
  };

  const open = async (entry: Entry) => {
    if (busy) return;
    setSaving(true);
    try {
      if (entry.kind === "draft") {
        if (sources.length && !confirm(zh ? "打开暂存将替换当前工作区，未保存的修改会丢失。继续？" : "Replace the current workspace and discard unsaved changes?")) return;
        const restored = await getSources(entry.name);
        if (!restored?.length) throw new Error();
        setSources(restored);
        setMerging(true);
        setDraftName(entry.name);
      }
      setConfig(entry.config);
      setAppearance(entry.appearance);
      setLinkAllSides(entry.linkAllSides);
      setHome(false);
      setNotice((zh ? "已载入 · " : "Loaded · ") + entry.name);
    } catch { setNotice(storageError); }
    finally { setSaving(false); }
  };

  const discard = async (entry: Entry) => {
    if (!confirm(zh ? "删除本地保存的「" + entry.name + "」？" : "Delete " + entry.name + "?")) return;
    setSaving(true);
    try {
      await removeEntry(entry);
      setEntries(await listEntries());
      if (entry.kind === "draft" && entry.name === draftName) setDraftName("");
      setNotice("");
    } catch { setNotice(storageError); }
    finally { setSaving(false); }
  };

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

  const handleFileChange = async (files: File[], replaceId?: string) => {
    if (!files.length || busy) return;
    setImporting(true);
    setDocumentError(false);
    try {
      // Import as a batch so a failed file cannot silently change the document.
      const additions = await Promise.all(files.map(loadPdfSource));
      setMerging(true);
      setSources(current => replaceId
        ? current.map(source => source.id === replaceId ? additions[0] : source)
        : [...current, ...additions]);
      setHome(false);
      setNotice("");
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
    setConfig({...config,...PRESETS[nextPresetId],mode:config.mode,note:undefined});
    setLinkAllSides(false);
  };

  const handleReset = () => {
    setConfig({...DEFAULT_CONFIG,paper:config.paper,orientation:config.orientation});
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
      [key]: key==="gridSize" || key==="lineSpacing" ? Math.max(4,value) : value,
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
      <header className="mast">
        <strong className="brand"><svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="currentColor"/><rect x="8" y="7" width="16" height="18" rx="2" fill="white"/><path d="M18 7v18" stroke="currentColor" strokeWidth="2" strokeDasharray="3 2"/></svg>pdfexpand</strong>
        <nav className="segmented-control">
          <button className={home ? "is-active" : ""} onClick={() => setHome(true)}>{zh ? "文件库" : "Library"}</button>
          <button className={!home ? "is-active" : ""} onClick={() => setHome(false)}>{zh ? "工作区" : "Workspace"} <small>{sources.length}</small></button>
        </nav>
        <div className="mast-actions">
          <button className="text-button" onClick={() => setLanguage(zh ? "en" : "zh")}>{zh ? "EN" : "中文"}</button>
          {home && !!sources.length && <button className="secondary-button" disabled={busy} onClick={startNew}>{zh ? "新建工作区" : "New workspace"}</button>}
          {!home && <>
            <button className="secondary-button" disabled={busy} onClick={() => save("template")}>{zh ? "保存模板" : "Save template"}</button>
            <button className="primary-button" disabled={busy || !merged} onClick={() => save("draft")}>{zh ? "暂存" : "Save draft"}</button>
          </>}
          <Desktop zh={zh}/>
          <SettingsMenu zh={zh}/>
        </div>
      </header>
      {convert && <Convert layout={{config,appearance,linkAllSides}} current={file} zh={zh} close={()=>setConvert(false)}/>}
      {(notice || (documentError && tab!==0) || (home && (documentError || busy))) && <div role="status" className="notice">
        {home && busy ? copy.processing : documentError ? copy.importError : notice}
        <button className="text-button" onClick={() => { setNotice(""); setDocumentError(false); }}>×</button>
      </div>}
      {home && <EmptyState zh={zh} busy={busy} entries={entries} hasFiles={!!sources.length}
        onOpen={open} onDelete={discard} onFileChange={handleFileChange}
        convert={()=>setConvert(true)} applyNote={applyNote} onPreset={id => { handlePresetChange(id); setHome(false); setNotice(""); }} />}
      <main className={"app-layout"+(tab===-1?" collapsed":"")} hidden={home}>
        <Rail tab={tab} setTab={setTab} zh={zh} convert={()=>setConvert(true)}/>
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
            <div className="empty-state">
              <label className="primary-upload">{copy.addPdfs}
                <input type="file" accept=".pdf,application/pdf" multiple disabled={busy}
                  onChange={e => { handleFileChange(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
              </label>
            </div>
          )}
        </section>

        <aside className="panel-pane" hidden={tab===-1}>
          {tab===1 && <div className="templates"><h2>{zh?"笔记模板":"Note templates"}</h2>
            <NoteCards zh={zh} apply={applyNote}/>
            <h2>{zh?"我的模板":"My templates"}</h2>
            {entries.filter(e=>e.kind==="template").map(e=><button className="secondary-button" key={e.name} onClick={()=>open(e)}>{e.name}</button>)}
          </div>}
          <ControlPanel
            tab={tab}
            paperControls={<PaperOptions zh={zh} c={config} change={setConfig}/>}
            language={language}
            documentControls={<SourceList sources={sources} language={language} busy={busy}
              error={documentError ? copy.importError : ""} onAdd={handleFileChange} onReplace={(id, file) => handleFileChange([file], id)}
              onChange={(next) => { if (!next.length) setDraftName(""); setMerging(next.length > 0); setSources(next); }} />}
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
