import { createInitialVersions } from "./presets";
import type { ResumeVersion, Store } from "./types";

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
    return { activeId, versions: parsed.versions };
  } catch {
    return emptyStore();
  }
}

export function saveStore(store: Store) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function backupPayload(store: Store): BackupFile {
  return { kind: "angela-lau-resume", exportedAt: new Date().toISOString(), store };
}

export function parseBackup(text: string): Store {
  const parsed = JSON.parse(text) as BackupFile | Store;
  const store = parsed && typeof parsed === "object" && "store" in parsed ? (parsed as BackupFile).store : (parsed as Store);
  if (!store || !Array.isArray(store.versions) || !store.versions.every(isVersion)) {
    throw new Error("That file isn’t a resume backup.");
  }
  const activeId = store.versions.some((v) => v.id === store.activeId) ? store.activeId : store.versions[0].id;
  return { activeId, versions: store.versions };
}
