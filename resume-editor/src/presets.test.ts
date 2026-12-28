import { Packer } from "docx";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { applyFix, collectStrings, contentIssues } from "./contentRules";
import { buildResumeDocument } from "./exportDocx";
import { enabledEntries } from "./model";
import { GRAD_LINE, PRESET_KEYS, SHAO_TITLE, TECH_TITLE, createInitialVersions, createPreset } from "./presets";
import { backupPayload, parseBackup, sanitizeStore } from "./storage";
import type { ResumeVersion, Store } from "./types";

const versions = createInitialVersions();

function enabledIds(version: ResumeVersion) {
  return enabledEntries(version.experience).map((entry) => entry.id);
}

async function docxParts(version: ResumeVersion) {
  const buffer = await Packer.toBuffer(buildResumeDocument(version));
  const zip = await JSZip.loadAsync(buffer);
  const read = async (path: string) => {
    const xml = await zip.file(path)?.async("string");
    if (!xml) throw new Error(`missing ${path}`);
    return xml;
  };
  return { document: await read("word/document.xml"), rels: await read("word/_rels/document.xml.rels"), numbering: await read("word/numbering.xml") };
}

function experienceBlock(xml: string) {
  const start = xml.indexOf("EXPERIENCE");
  const end = xml.indexOf("ACTIVITIES");
  return xml.slice(start, end);
}

function fakeUxc(base: ResumeVersion): ResumeVersion {
  return {
    ...structuredClone(base),
    id: "uxc",
    name: "UXC",
    presetKey: "uxc" as ResumeVersion["presetKey"],
    fileBase: "Angela_Lau_Resume_UXC",
    summary: "Saved UXC summary that should not come back.",
  };
}

describe("presets", () => {
  it("ships Marketing, Graphic Design, and Event Planning without UXC", () => {
    expect(PRESET_KEYS).toEqual(["marketing", "graphic-design", "event-planning"]);
    expect(versions.map((version) => version.id)).toEqual(PRESET_KEYS);
    expect(versions.map((version) => version.name)).toEqual(["Marketing", "Graphic Design", "Event Planning"]);
    expect(versions.some((version) => version.id === "uxc" || version.name === "UXC")).toBe(false);
  });

  it("keeps the hard content rules on every preset", () => {
    for (const version of versions) {
      expect(contentIssues(version), version.name).toEqual([]);
      expect(version.education.grad).toBe(GRAD_LINE);
      const tech = version.experience.find((entry) => entry.id === "tech");
      expect(tech?.title).toBe(TECH_TITLE);
      const award = version.activities.find((entry) => entry.id === "designathon");
      expect(award?.enabled).toBe(true);
      expect(award?.org).toBe("UXC NYU x Base44 Designathon");
      expect(award?.dates).toBe("11/2026");
      expect(award?.title).toContain("1st Place");
      expect(award?.title).toContain("Tangents");
      const blob = collectStrings(version).join("\n");
      expect(blob).not.toMatch(/miya deco atelier/i);
      expect(blob).not.toMatch(/\billustrator\b/i);
      expect(blob).not.toMatch(/premiere pro/i);
      expect(blob).not.toMatch(/spacexai/i);
    }
  });

  it("orders the tailored presets from the existing configs", () => {
    expect(enabledIds(createPreset("marketing"))).toEqual(["shao", "lost", "nyufba", "tech", "flow"]);
    expect(enabledIds(createPreset("graphic-design"))).toEqual(["nyufba", "vv", "lost", "flow", "shao"]);
    expect(enabledIds(createPreset("event-planning"))).toEqual(["tech", "shao", "nyufba", "lost"]);
    expect(createPreset("marketing").experience.find((entry) => entry.id === "shao")?.title).toBe(SHAO_TITLE);
    expect(createPreset("graphic-design").experience.find((entry) => entry.id === "shao")?.title).toBe(SHAO_TITLE);
    expect(createPreset("event-planning").experience.find((entry) => entry.id === "shao")?.title).toBe(SHAO_TITLE);
    expect(createPreset("event-planning").summary).toContain("hands-on event operations");
    expect(createPreset("graphic-design").summary).toContain("Violet Vault");
    expect(createPreset("event-planning").experience.find((entry) => entry.id === "tech")?.bullets[1].parts.map((part) => part.text).join("")).toContain("ElevenLabs and SpaceX");
  });

  it("restores a broken graduation line and designathon", () => {
    const broken = structuredClone(createPreset("marketing"));
    broken.education.grad = "Expected 12/2028";
    broken.activities = broken.activities.filter((entry) => entry.id !== "designathon");
    const tech = broken.experience.find((entry) => entry.id === "tech");
    if (tech) tech.title = "Intern";
    const issues = contentIssues(broken).map((issue) => issue.fix);
    expect(issues).toContain("grad");
    expect(issues).toContain("tech-title");
    expect(issues).toContain("designathon");
    let fixed = broken;
    for (const fix of ["grad", "tech-title", "designathon"] as const) fixed = applyFix(fixed, fix);
    expect(contentIssues(fixed)).toEqual([]);
  });

  it("round-trips a JSON backup", () => {
    const store = { activeId: "marketing", versions };
    const again = parseBackup(JSON.stringify(backupPayload(store)));
    expect(again.activeId).toBe("marketing");
    expect(again.versions.map((version) => version.id)).toEqual(PRESET_KEYS);
  });

  it("drops a saved UXC version and keeps the other versions and edits", () => {
    const marketing = structuredClone(createPreset("marketing"));
    marketing.summary = "Edited marketing summary";
    const graphic = structuredClone(createPreset("graphic-design"));
    graphic.summary = "Edited design summary";
    const eventPlanning = structuredClone(createPreset("event-planning"));
    const custom = structuredClone(createPreset("marketing"));
    custom.id = "version-custom";
    custom.name = "Recruiter copy";
    custom.summary = "Keep this custom edit";
    const saved: Store = {
      activeId: "uxc",
      versions: [fakeUxc(marketing), marketing, graphic, eventPlanning, custom],
    };
    const cleaned = sanitizeStore(saved);
    expect(cleaned.versions.map((version) => version.id)).toEqual(["marketing", "graphic-design", "event-planning", "version-custom"]);
    expect(cleaned.versions.map((version) => version.name)).not.toContain("UXC");
    expect(cleaned.activeId).toBe("marketing");
    expect(cleaned.versions.find((version) => version.id === "marketing")?.summary).toBe("Edited marketing summary");
    expect(cleaned.versions.find((version) => version.id === "graphic-design")?.summary).toBe("Edited design summary");
    expect(cleaned.versions.find((version) => version.id === "version-custom")?.summary).toBe("Keep this custom edit");
  });

  it("rewrites older SHAO intern titles without resetting other saved edits", () => {
    const marketing = structuredClone(createPreset("marketing"));
    marketing.summary = "Edited marketing summary";
    const shao = marketing.experience.find((entry) => entry.id === "shao");
    if (!shao) throw new Error("missing SHAO");
    shao.title = "NYFW Intern";
    shao.bullets[0].parts = [{ text: "Keep this SHAO bullet" }];
    const graphic = structuredClone(createPreset("graphic-design"));
    const graphicShao = graphic.experience.find((entry) => entry.id === "shao");
    if (!graphicShao) throw new Error("missing SHAO");
    graphicShao.title = "Marketing Intern";
    graphic.summary = "Edited design summary";
    const custom = structuredClone(createPreset("event-planning"));
    custom.id = "version-custom";
    custom.name = "Recruiter copy";
    const customShao = custom.experience.find((entry) => entry.id === "shao");
    if (!customShao) throw new Error("missing SHAO");
    customShao.title = "Show Intern";
    const cleaned = sanitizeStore({ activeId: "marketing", versions: [marketing, graphic, custom] });
    expect(cleaned.versions.find((version) => version.id === "marketing")?.experience.find((entry) => entry.id === "shao")?.title).toBe(SHAO_TITLE);
    expect(cleaned.versions.find((version) => version.id === "marketing")?.experience.find((entry) => entry.id === "shao")?.bullets[0].parts[0].text).toBe("Keep this SHAO bullet");
    expect(cleaned.versions.find((version) => version.id === "marketing")?.summary).toBe("Edited marketing summary");
    expect(cleaned.versions.find((version) => version.id === "graphic-design")?.experience.find((entry) => entry.id === "shao")?.title).toBe(SHAO_TITLE);
    expect(cleaned.versions.find((version) => version.id === "graphic-design")?.summary).toBe("Edited design summary");
    expect(cleaned.versions.find((version) => version.id === "version-custom")?.experience.find((entry) => entry.id === "shao")?.title).toBe("Show Intern");
  });

  it("strips UXC from an imported backup without replacing the other versions", () => {
    const marketing = structuredClone(createPreset("marketing"));
    marketing.summary = "Imported marketing edit";
    const backup = {
      kind: "angela-lau-resume" as const,
      exportedAt: "2026-12-01T00:00:00.000Z",
      store: { activeId: "uxc", versions: [fakeUxc(marketing), marketing, createPreset("event-planning")] },
    };
    const imported = parseBackup(JSON.stringify(backup));
    expect(imported.versions.map((version) => version.id)).toEqual(["marketing", "event-planning"]);
    expect(imported.activeId).toBe("marketing");
    expect(imported.versions[0].summary).toBe("Imported marketing edit");
  });
});

describe("docx", () => {
  it("writes Tahoma, a right tab, a section rule, and real bullets", async () => {
    const { document: xml, rels, numbering } = await docxParts(createPreset("event-planning"));
    expect(xml).toContain("Tahoma");
    expect(xml).toContain('w:val="right"');
    expect(xml).toContain('w:pos="10800"');
    expect(xml).toContain("w:bottom");
    expect(xml).toContain("Angela Lau");
    expect(xml).toContain(TECH_TITLE);
    expect(xml).toContain(SHAO_TITLE);
    expect(xml).toContain("ElevenLabs and SpaceX");
    expect(xml).toContain("Expected 05/2029");
    expect(xml).toContain("Portfolio");
    expect(rels).toContain("https://www.linkedin.com/in/angela-lau-636969212/");
    expect(rels).toContain("mailto:angela.lau@nyu.edu");
    expect(rels).toContain("https://angelalau.framer.website/");
    expect(numbering).toContain('w:val="bullet"');
    expect(numbering).toContain('w:left="1440"');
    expect(numbering).toContain('w:hanging="360"');
    expect(xml).not.toMatch(/SpaceXAI/i);
    expect(xml).not.toMatch(/Illustrator/);
    expect(xml).not.toMatch(/Premiere Pro/);
  });

  it("leaves toggled-off entries out and keeps preset order", async () => {
    const { document: eventXml } = await docxParts(createPreset("event-planning"));
    expect(eventXml).not.toContain("Violet Vault");
    const eventExperience = experienceBlock(eventXml);
    expect(eventExperience.indexOf(TECH_TITLE)).toBeLessThan(eventExperience.indexOf(SHAO_TITLE));
    const { document: designXml, rels } = await docxParts(createPreset("graphic-design"));
    const designExperience = experienceBlock(designXml);
    expect(designExperience.indexOf("NYU Fashion Business Association")).toBeLessThan(designExperience.indexOf("Violet Vault"));
    expect(designExperience.indexOf("Violet Vault")).toBeLessThan(designExperience.indexOf("The Lost Enzyme Project"));
    expect(rels).toContain("https://angelalau.framer.website/");
  });
});
