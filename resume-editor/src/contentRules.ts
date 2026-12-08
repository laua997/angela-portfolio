import { presetDesignathon, GRAD_LINE, TECH_TITLE } from "./presets";
import type { ContentIssue, Entry, ResumeVersion } from "./types";

const FORBIDDEN: { re: RegExp; message: string }[] = [
  {
    re: /miya deco atelier/i,
    message: "Don’t use “miya deco atelier”. If that work belongs on the resume, call it an independent Etsy storefront.",
  },
  { re: /\billustrator\b/i, message: "Don’t list Illustrator. Skills stay on Photoshop, InDesign, Figma, Procreate, Canva, Clip Studio Paint, and CapCut." },
  { re: /premiere pro/i, message: "Don’t list Premiere Pro." },
  { re: /spacexai/i, message: "Don’t write SpaceXAI. The sponsor line is ElevenLabs and SpaceX." },
];

function techEntries(version: ResumeVersion): Entry[] {
  return version.experience.filter((e) => e.id === "tech" || e.org === "Tech@NYU");
}

export function collectStrings(version: ResumeVersion): string[] {
  const bits: string[] = [
    version.name,
    version.personName,
    version.summary,
    version.fileBase,
    version.contact.location,
    version.contact.phone,
    version.contact.email,
    version.contact.portfolioLabel,
    version.contact.linkedinLabel,
    version.education.school,
    version.education.schoolLoc,
    version.education.degree,
    version.education.degreeSuffix,
    version.education.grad,
    version.education.coursework,
    ...Object.values(version.headings),
  ];
  for (const entry of [...version.experience, ...version.activities]) {
    bits.push(entry.title, entry.dates, entry.org, entry.loc);
    for (const bullet of entry.bullets) for (const part of bullet.parts) bits.push(part.text);
  }
  for (const skill of version.skills) bits.push(skill.label, skill.text);
  return bits;
}

export function contentIssues(version: ResumeVersion): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const tech = techEntries(version);
  if (tech.length === 0 || tech.some((e) => e.title !== TECH_TITLE)) {
    issues.push({
      id: "tech-title",
      fix: "tech-title",
      message: `The Tech@NYU title has to stay exactly “${TECH_TITLE}”.`,
    });
  }
  if (version.education.grad !== GRAD_LINE) {
    issues.push({
      id: "grad",
      fix: "grad",
      message: `The graduation line has to stay “${GRAD_LINE}”.`,
    });
  }
  const award = version.activities.find((e) => e.id === "designathon");
  const awardOk =
    !!award &&
    award.enabled &&
    award.org === "UXC NYU x Base44 Designathon" &&
    award.dates.includes("11/2026") &&
    /1st Place/i.test(award.title) &&
    /Tangents/.test(award.title);
  if (!awardOk) {
    issues.push({
      id: "designathon",
      fix: "designathon",
      message: "Activities & Awards needs the UXC NYU x Base44 Designathon 1st Place ($1,000, Tangents, 11/2026).",
    });
  }
  const blob = collectStrings(version).join("\n");
  for (const rule of FORBIDDEN) {
    if (rule.re.test(blob)) issues.push({ id: rule.re.source, message: rule.message });
  }
  return issues;
}

export function applyFix(version: ResumeVersion, fix: NonNullable<ContentIssue["fix"]>): ResumeVersion {
  if (fix === "grad") {
    return { ...version, education: { ...version.education, grad: GRAD_LINE } };
  }
  if (fix === "tech-title") {
    return {
      ...version,
      experience: version.experience.map((e) => (e.id === "tech" || e.org === "Tech@NYU" ? { ...e, title: TECH_TITLE } : e)),
    };
  }
  const restored = presetDesignathon();
  const without = version.activities.filter((e) => e.id !== "designathon");
  return { ...version, activities: [restored, ...without] };
}
