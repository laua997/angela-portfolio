import type { Bullet, Entry, ResumeVersion, SkillLine, TextPart } from "./types";

export function newId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-2)}`;
}

export function partsText(parts: TextPart[]): string {
  return parts.map((p) => p.text).join("");
}

export function isBlankBullet(bullet: Bullet): boolean {
  return partsText(bullet.parts).trim() === "";
}

export function visibleBullets(entry: Entry): Bullet[] {
  return entry.bullets.filter((b) => !isBlankBullet(b));
}

export function enabledEntries(entries: Entry[]): Entry[] {
  return entries.filter((e) => e.enabled);
}

function mapSection(version: ResumeVersion, id: string, fn: (e: Entry) => Entry): ResumeVersion {
  const map = (list: Entry[]) => list.map((e) => (e.id === id ? fn(e) : e));
  return { ...version, experience: map(version.experience), activities: map(version.activities) };
}

export function updateEntry(version: ResumeVersion, id: string, patch: Partial<Entry>): ResumeVersion {
  return mapSection(version, id, (e) => ({ ...e, ...patch }));
}

export function updateBullet(version: ResumeVersion, entryId: string, bulletId: string, parts: TextPart[]): ResumeVersion {
  return mapSection(version, entryId, (e) => ({
    ...e,
    bullets: e.bullets.map((b) => (b.id === bulletId ? { ...b, parts } : b)),
  }));
}

function move<T>(list: T[], index: number, dir: -1 | 1): T[] {
  const next = index + dir;
  if (next < 0 || next >= list.length) return list;
  const copy = list.slice();
  const [item] = copy.splice(index, 1);
  copy.splice(next, 0, item);
  return copy;
}

export function moveEntry(version: ResumeVersion, section: "experience" | "activities", index: number, dir: -1 | 1): ResumeVersion {
  return { ...version, [section]: move(version[section], index, dir) };
}

export function moveBullet(version: ResumeVersion, entryId: string, index: number, dir: -1 | 1): ResumeVersion {
  return mapSection(version, entryId, (e) => ({ ...e, bullets: move(e.bullets, index, dir) }));
}

export function blankEntry(section: "experience" | "activities"): Entry {
  return {
    id: newId(section === "experience" ? "role" : "activity"),
    title: section === "experience" ? "New role" : "New activity",
    dates: "Present",
    org: "Organization",
    loc: "New York, NY",
    bullets: [{ id: newId("b"), parts: [{ text: "" }] }],
    enabled: true,
  };
}

export function addEntry(version: ResumeVersion, section: "experience" | "activities"): ResumeVersion {
  return { ...version, [section]: [...version[section], blankEntry(section)] };
}

export function deleteEntry(version: ResumeVersion, section: "experience" | "activities", id: string): ResumeVersion {
  return { ...version, [section]: version[section].filter((e) => e.id !== id) };
}

export function addBullet(version: ResumeVersion, entryId: string): ResumeVersion {
  const bullet: Bullet = { id: newId("b"), parts: [{ text: "" }] };
  return mapSection(version, entryId, (e) => ({ ...e, bullets: [...e.bullets, bullet] }));
}

export function deleteBullet(version: ResumeVersion, entryId: string, bulletId: string): ResumeVersion {
  return mapSection(version, entryId, (e) => ({ ...e, bullets: e.bullets.filter((b) => b.id !== bulletId) }));
}

export function moveSkill(version: ResumeVersion, index: number, dir: -1 | 1): ResumeVersion {
  return { ...version, skills: move(version.skills, index, dir) };
}

export function addSkill(version: ResumeVersion): ResumeVersion {
  const line: SkillLine = { id: newId("skill"), label: "Skill:", text: "" };
  return { ...version, skills: [...version.skills, line] };
}

export function deleteSkill(version: ResumeVersion, id: string): ResumeVersion {
  return { ...version, skills: version.skills.filter((s) => s.id !== id) };
}

export function updateSkill(version: ResumeVersion, id: string, patch: Partial<SkillLine>): ResumeVersion {
  return { ...version, skills: version.skills.map((s) => (s.id === id ? { ...s, ...patch } : s)) };
}

export function findEntry(version: ResumeVersion, id: string): { entry: Entry; section: "experience" | "activities" } | null {
  const exp = version.experience.find((e) => e.id === id);
  if (exp) return { entry: exp, section: "experience" };
  const act = version.activities.find((e) => e.id === id);
  if (act) return { entry: act, section: "activities" };
  return null;
}

export function safeFileBase(name: string): string {
  const cleaned = name.trim().replace(/[\\/:*?"<>|]+/g, "").replace(/\s+/g, "_");
  return cleaned || "Angela_Lau_Resume";
}

export function contactLine(version: ResumeVersion): string {
  const c = version.contact;
  const parts = [c.location, c.phone, c.email];
  if (version.showPortfolio) parts.push(c.portfolioLabel);
  parts.push(c.linkedinLabel);
  return parts.filter((p) => p.trim() !== "").join("  |  ");
}
