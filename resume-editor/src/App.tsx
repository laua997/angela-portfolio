import { useCallback, useEffect, useState } from "react";
import { ResumeSheet } from "./components/ResumeSheet";
import { LeftPanel, RightPanel } from "./components/Sidebar";
import { applyFix, contentIssues } from "./contentRules";
import { saveToDrive, type DriveUpload } from "./drive";
import { triggerDownload } from "./download";
import {
  addBullet,
  addEntry,
  addSkill,
  deleteBullet,
  deleteEntry,
  deleteSkill,
  findEntry,
  moveBullet,
  moveEntry,
  moveSkill,
  newId,
  safeFileBase,
  updateEntry,
} from "./model";
import { createPreset, isPresetKey } from "./presets";
import { backupPayload, loadStore, parseBackup, saveStore } from "./storage";
import type { ContentIssue, ResumeVersion, StatusMessage, Store } from "./types";

export function App() {
  const [store, setStore] = useState<Store>(() => loadStore());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [overflowIn, setOverflowIn] = useState(0);
  const [status, setStatus] = useState<StatusMessage | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [focusBullet, setFocusBullet] = useState<string | null>(null);

  useEffect(() => {
    saveStore(store);
  }, [store]);

  const version = store.versions.find((item) => item.id === store.activeId) ?? store.versions[0];
  const issues = contentIssues(version);

  const onOverflow = useCallback((inches: number) => {
    setOverflowIn((prev) => (Math.abs(prev - inches) < 0.01 ? prev : inches));
  }, []);

  const replaceVersion = useCallback((next: ResumeVersion) => {
    setStore((current) => ({
      ...current,
      versions: current.versions.map((item) => (item.id === next.id ? next : item)),
    }));
  }, []);

  useEffect(() => {
    if (!focusBullet) return;
    document.querySelector<HTMLElement>(`[data-bullet-id="${focusBullet}"] .edit`)?.focus();
    setFocusBullet(null);
  }, [focusBullet, version]);

  function selectVersion(id: string) {
    setStore((current) => ({ ...current, activeId: id }));
    setStatus(null);
  }

  function duplicate() {
    const copy = structuredClone(version);
    copy.id = newId("version");
    const base = `${version.name} copy`;
    let name = base;
    let n = 2;
    const names = new Set(store.versions.map((item) => item.name));
    while (names.has(name)) {
      name = `${base} ${n}`;
      n += 1;
    }
    copy.name = name;
    setStore((current) => ({ activeId: copy.id, versions: [...current.versions, copy] }));
  }

  function reset() {
    const fresh = createPreset(isPresetKey(version.presetKey) ? version.presetKey : "marketing");
    if (!window.confirm(`Reset “${version.name}” back to the ${fresh.name} preset? Edits in this version will be replaced.`)) return;
    replaceVersion({ ...fresh, id: version.id, name: version.name });
    setStatus({ kind: "ok", text: `Restored the ${fresh.name} preset.` });
  }

  function deleteVersion() {
    if (store.versions.length < 2) return;
    if (!window.confirm(`Delete the “${version.name}” version?`)) return;
    const versions = store.versions.filter((item) => item.id !== version.id);
    setStore({ activeId: versions[0].id, versions });
  }

  function selectEntry(id: string) {
    setSelectedId(id);
    document.querySelector(`[data-entry-id="${id}"]`)?.scrollIntoView({ block: "nearest" });
  }

  async function onDownloadPdf() {
    const page = document.getElementById("resume-sheet");
    if (!(page instanceof HTMLElement)) return;
    setBusy("pdf");
    setStatus(null);
    try {
      const { downloadPdf } = await import("./exportPdf");
      await downloadPdf(page, safeFileBase(version.fileBase));
      setStatus({ kind: "ok", text: "PDF downloaded." });
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : "PDF failed." });
    } finally {
      setBusy(null);
    }
  }

  async function onDownloadDocx() {
    setBusy("docx");
    setStatus(null);
    try {
      const { downloadDocx } = await import("./exportDocx");
      await downloadDocx(version, safeFileBase(version.fileBase));
      setStatus({ kind: "ok", text: "Word file downloaded." });
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : "Word export failed." });
    } finally {
      setBusy(null);
    }
  }

  async function onDrive(opts: { pdf: boolean; docx: boolean; convert: boolean }) {
    const page = document.getElementById("resume-sheet");
    if (!(page instanceof HTMLElement)) return;
    setBusy("drive");
    setStatus({ kind: "info", text: "Waiting for Google sign-in…" });
    try {
      const base = safeFileBase(version.fileBase);
      const files: DriveUpload[] = [];
      if (opts.pdf) {
        const { makePdfBlob } = await import("./exportPdf");
        files.push({ blob: await makePdfBlob(page), filename: `${base}.pdf`, mimeType: "application/pdf" });
      }
      if (opts.docx || opts.convert) {
        const { makeDocxBlob } = await import("./exportDocx");
        const blob = await makeDocxBlob(version);
        if (opts.docx) files.push({ blob, filename: `${base}.docx`, mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
        if (opts.convert) {
          files.push({
            blob,
            filename: `${base}.docx`,
            mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            convertToGoogleDoc: true,
          });
        }
      }
      const links = await saveToDrive(files);
      setStatus({ kind: "ok", text: "Saved to Google Drive:", links });
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : "Drive upload failed." });
    } finally {
      setBusy(null);
    }
  }

  function onExportJson() {
    const blob = new Blob([JSON.stringify(backupPayload(store), null, 2)], { type: "application/json" });
    triggerDownload(blob, "Angela_Lau_Resume_backup.json");
    setStatus({ kind: "ok", text: "JSON backup downloaded." });
  }

  function onImportJson(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const next = parseBackup(String(reader.result ?? ""));
        if (!window.confirm("Replace every saved version with this backup?")) return;
        setStore(next);
        setStatus({ kind: "ok", text: "Backup imported." });
      } catch (error) {
        setStatus({ kind: "error", text: error instanceof Error ? error.message : "Import failed." });
      }
    };
    reader.readAsText(file);
  }

  function onFix(fix: NonNullable<ContentIssue["fix"]>) {
    replaceVersion(applyFix(version, fix));
  }

  function onAddBullet(entryId: string) {
    const next = addBullet(version, entryId);
    replaceVersion(next);
    const added = findEntry(next, entryId)?.entry.bullets.at(-1);
    if (added) setFocusBullet(added.id);
  }

  const panelProps = {
    versions: store.versions,
    version,
    selectedId,
    overflowIn,
    issues,
    status,
    busy,
    onSelectVersion: selectVersion,
    onRename: (name: string) => replaceVersion({ ...version, name }),
    onDuplicate: duplicate,
    onReset: reset,
    onDeleteVersion: deleteVersion,
    onChange: replaceVersion,
    onSelectEntry: selectEntry,
    onMoveEntry: (section: "experience" | "activities", index: number, dir: -1 | 1) => replaceVersion(moveEntry(version, section, index, dir)),
    onToggleEntry: (id: string, enabled: boolean) => replaceVersion(updateEntry(version, id, { enabled })),
    onDeleteEntry: (section: "experience" | "activities", id: string) => {
      const entry = findEntry(version, id)?.entry;
      if (entry && !window.confirm(`Remove “${entry.title || "this entry"}” from this version?`)) return;
      replaceVersion(deleteEntry(version, section, id));
      if (selectedId === id) setSelectedId(null);
    },
    onAddEntry: (section: "experience" | "activities") => {
      const next = addEntry(version, section);
      replaceVersion(next);
      const added = next[section].at(-1);
      if (added) setSelectedId(added.id);
    },
    onMoveBullet: (entryId: string, index: number, dir: -1 | 1) => replaceVersion(moveBullet(version, entryId, index, dir)),
    onDeleteBullet: (entryId: string, bulletId: string) => replaceVersion(deleteBullet(version, entryId, bulletId)),
    onAddBullet,
    onMoveSkill: (index: number, dir: -1 | 1) => replaceVersion(moveSkill(version, index, dir)),
    onDeleteSkill: (id: string) => replaceVersion(deleteSkill(version, id)),
    onAddSkill: () => replaceVersion(addSkill(version)),
    onFix,
    onDownloadPdf,
    onDownloadDocx,
    onDrive,
    onExportJson,
    onImportJson,
  };

  return (
    <div className="app">
      <LeftPanel {...panelProps} />
      <main className="stage">
        <div className="stage-bar no-print">
          <div>
            <strong>{version.name}</strong>
            <span className={overflowIn > 0 ? "bad" : "good"}>{overflowIn > 0 ? "Over one page" : "One page"}</span>
          </div>
          <p>Click any text on the page to edit. This version keeps its own summary, order, and bullets.</p>
        </div>
        <ResumeSheet version={version} selectedId={selectedId} onChange={replaceVersion} onSelect={setSelectedId} onOverflow={onOverflow} />
      </main>
      <RightPanel {...panelProps} />
    </div>
  );
}
