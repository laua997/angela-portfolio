import { createInitialVersions, isPresetKey, SHAO_TITLE } from "./presets";
import type { Entry, PresetKey, ResumeVersion, Store } from "./types";

export const STORAGE_KEY = "angela-lau-resume-v1";

export type BackupFile = {
  kind: "angela-lau-resume";
  exportedAt: string;
  store: Store;
};

function isVersion(value: unknown): value is ResumeVersion {
  if (!value || typeof value !== "object") return false;
  const v = value as ResumeVersion;
  return typeof v.id === "string" && typeof v.summary === "string" && Array.isArray(v.experience) && Array.isArray(v.activities) && Array.isArray(v.skills) && !!v.education && !!v.contact && !!v.headings;
}

/** Built-in UXC, including a saved copy that was never renamed. */
export function isRemovedUxcVersion(version: Pick<ResumeVersion, "id" | "name" | "presetKey">): boolean {
  const name = version.name.trim().toLowerCase();
  return version.id === "uxc" || name === "uxc";
}

function fallbackPresetKey(version: ResumeVersion): PresetKey {
  if (isPresetKey(version.presetKey)) return version.presetKey;
  if (isPresetKey(version.id)) return version.id;
  return "marketing";
}

const OLD_SHAO_TITLES = new Set(["nyfw intern", "marketing intern"]);

function isShaoEntry(entry: Entry): boolean {
  return entry.id === "shao" || entry.org.trim().toLowerCase() === "shao";
}

function migrateShaoTitle(version: ResumeVersion): ResumeVersion {
  let changed = false;
  const experience = version.experience.map((entry) => {
    if (!isShaoEntry(entry)) return entry;
    if (!OLD_SHAO_TITLES.has(entry.title.trim().toLowerCase())) return entry;
    changed = true;
    return { ...entry, title: SHAO_TITLE };
  });
  return changed ? { ...version, experience } : version;
}

function keepVersion(version: ResumeVersion): ResumeVersion {
  const presetKey = fallbackPresetKey(version);
  const withKey = presetKey === version.presetKey ? version : { ...version, presetKey };
  return migrateShaoTitle(withKey);
}

/**
 * Drop the removed UXC version without touching other saved versions or edits.
 * If UXC was active, open the first remaining version. If nothing remains, load the current presets.
 */
export function sanitizeStore(store: Store): Store {
  const versions = store.versions.filter((version) => !isRemovedUxcVersion(version)).map(keepVersion);
  if (versions.length === 0) return emptyStore();
  const activeId = versions.some((version) => version.id === store.activeId) ? store.activeId : versions[0].id;
  return { activeId, versions };
}

export function emptyStore(): Store {
  const versions = createInitialVersions();
  return { activeId: versions[0].id, versions };
}

export function loadStore(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Store;
    if (!parsed || !Array.isArray(parsed.versions) || parsed.versions.length === 0) return emptyStore();
    if (!parsed.versions.every(isVersion)) return emptyStore();
    const activeId = parsed.versions.some((v) => v.id === parsed.activeId) ? parsed.activeId : parsed.versions[0].id;
    return sanitizeStore({ activeId, versions: parsed.versions });
  } catch {
    return emptyStore();
  }
}

export function saveStore(store: Store) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitizeStore(store)));
}

export function backupPayload(store: Store): BackupFile {
  return { kind: "angela-lau-resume", exportedAt: new Date().toISOString(), store: sanitizeStore(store) };
}

export function parseBackup(text: string): Store {
  const parsed = JSON.parse(text) as BackupFile | Store;
  const store = parsed && typeof parsed === "object" && "store" in parsed ? (parsed as BackupFile).store : (parsed as Store);
  if (!store || !Array.isArray(store.versions) || !store.versions.every(isVersion)) {
    throw new Error("That file isn’t a resume backup.");
  }
  const kept = store.versions.filter((version) => !isRemovedUxcVersion(version));
  if (kept.length === 0) {
    throw new Error("That backup only had the removed UXC version.");
  }
  const activeId = kept.some((v) => v.id === store.activeId) ? store.activeId : kept[0].id;
  return sanitizeStore({ activeId, versions: kept });
}
