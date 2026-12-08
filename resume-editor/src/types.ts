export type TextPart = { text: string; italic?: boolean };

export type Bullet = { id: string; parts: TextPart[] };

export type Entry = {
  id: string;
  title: string;
  dates: string;
  org: string;
  loc: string;
  bullets: Bullet[];
  enabled: boolean;
};

export type SkillLine = { id: string; label: string; text: string };

export type Headings = {
  summary: string;
  education: string;
  experience: string;
  activities: string;
  skills: string;
};

export type Contact = {
  location: string;
  phone: string;
  email: string;
  portfolioLabel: string;
  portfolioUrl: string;
  linkedinLabel: string;
  linkedinUrl: string;
};

export type Education = {
  school: string;
  schoolLoc: string;
  degree: string;
  degreeSuffix: string;
  grad: string;
  coursework: string;
};

export type PresetKey = "uxc" | "marketing" | "graphic-design" | "event-planning";

export type ResumeVersion = {
  id: string;
  name: string;
  presetKey: PresetKey;
  fileBase: string;
  personName: string;
  showPortfolio: boolean;
  contact: Contact;
  summary: string;
  headings: Headings;
  education: Education;
  experience: Entry[];
  activities: Entry[];
  skills: SkillLine[];
};

export type Store = {
  activeId: string;
  versions: ResumeVersion[];
};

export type ContentIssue = {
  id: string;
  message: string;
  fix?: "tech-title" | "grad" | "designathon";
};

export type DriveLink = { href: string; label: string };

export type StatusMessage = {
  kind: "info" | "ok" | "error";
  text: string;
  links?: DriveLink[];
};
