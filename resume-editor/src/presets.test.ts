import { Packer } from "docx";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { applyFix, collectStrings, contentIssues } from "./contentRules";
import { buildResumeDocument } from "./exportDocx";
import { contactLine, enabledEntries } from "./model";
import { GRAD_LINE, PRESET_KEYS, TECH_TITLE, createInitialVersions, createPreset } from "./presets";
import { backupPayload, parseBackup } from "./storage";
import type { ResumeVersion } from "./types";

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

describe("presets", () => {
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

  it("matches the UXC contact line, title, and sponsor wording", () => {
    const uxc = createPreset("uxc");
    expect(uxc.showPortfolio).toBe(false);
    expect(contactLine(uxc)).toBe("New York, NY  |  (808) 628-8967  |  angela.lau@nyu.edu  |  LinkedIn");
    expect(uxc.experience.find((entry) => entry.id === "shao")?.title).toBe("Marketing Intern");
    expect(enabledIds(uxc)).toEqual(["tech", "shao", "lost", "vv", "nyufba"]);
    const blob = collectStrings(uxc).join("\n");
    expect(blob).toContain("ElevenLabs and SpaceX");
    expect(blob).toContain("Violet Vault");
    expect(uxc.summary.endsWith("Aspiring to build creative campaigns and experiences at the intersection of design, fashion, and games.")).toBe(true);
    const shao = uxc.experience.find((entry) => entry.id === "shao");
    expect(shao?.bullets[0].parts.map((part) => part.text).join("")).toBe(
      "Supported day-to-day operations, client fittings, and production for SHAO's Underworld Royale SS27 NYFW show, and proposed a ticketing system, VIP wristbands, and gifting logistics",
    );
    expect(shao?.bullets[0].parts.some((part) => part.italic && part.text === "Underworld Royale SS27")).toBe(true);
  });

  it("orders the tailored presets from the existing configs", () => {
    expect(enabledIds(createPreset("marketing"))).toEqual(["shao", "lost", "nyufba", "tech", "flow"]);
    expect(enabledIds(createPreset("graphic-design"))).toEqual(["nyufba", "vv", "lost", "flow", "shao"]);
    expect(enabledIds(createPreset("event-planning"))).toEqual(["tech", "shao", "nyufba", "lost"]);
    expect(createPreset("marketing").experience.find((entry) => entry.id === "shao")?.title).toBe("NYFW Intern");
    expect(createPreset("event-planning").summary).toContain("hands-on event operations");
    expect(createPreset("graphic-design").summary).toContain("Violet Vault");
  });

  it("restores a broken graduation line and designathon", () => {
    const broken = structuredClone(createPreset("uxc"));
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
});

describe("docx", () => {
  it("writes Tahoma, a right tab, a section rule, and real bullets", async () => {
    const { document: xml, rels, numbering } = await docxParts(createPreset("uxc"));
    expect(xml).toContain("Tahoma");
    expect(xml).toContain('w:val="right"');
    expect(xml).toContain('w:pos="10800"');
    expect(xml).toContain("w:bottom");
    expect(xml).toContain("Angela Lau");
    expect(xml).toContain(TECH_TITLE);
    expect(xml).toContain("Marketing Intern");
    expect(xml).toContain("ElevenLabs and SpaceX");
    expect(xml).toContain("Expected 05/2029");
    expect(xml).not.toContain("angelalau.framer.website");
    expect(rels).toContain("https://www.linkedin.com/in/angela-lau-636969212/");
    expect(rels).toContain("mailto:angela.lau@nyu.edu");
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
    expect(eventExperience.indexOf(TECH_TITLE)).toBeLessThan(eventExperience.indexOf("NYFW Intern"));
    const { document: designXml, rels } = await docxParts(createPreset("graphic-design"));
    const designExperience = experienceBlock(designXml);
    expect(designExperience.indexOf("NYU Fashion Business Association")).toBeLessThan(designExperience.indexOf("Violet Vault"));
    expect(designExperience.indexOf("Violet Vault")).toBeLessThan(designExperience.indexOf("The Lost Enzyme Project"));
    expect(rels).toContain("https://angelalau.framer.website/");
  });
});
