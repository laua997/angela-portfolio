import type { Bullet, Contact, Education, Entry, Headings, PresetKey, ResumeVersion, SkillLine, TextPart } from "./types";

/**
 * Copy is taken from base_build.py (shared entries and JOBS) and uxc_build_resume.py.
 * Hard rules baked into every preset:
 * - Tech@NYU title is exactly TECH_TITLE
 * - Graduation line is exactly GRAD_LINE
 * - No Illustrator, Premiere Pro, SpaceXAI, or "miya deco atelier"
 * - Activities include the UXC NYU x Base44 Designathon (1st Place, Tangents, 11/2026)
 */

export const TECH_TITLE = "Operations Coordinator, Tech@NYU Buildathon";
export const GRAD_LINE = "Expected 05/2029";
export const PRESET_KEYS: PresetKey[] = ["uxc", "marketing", "graphic-design", "event-planning"];

const D = "\u2013";

function t(text: string, italic = false): TextPart {
  return italic ? { text, italic: true } : { text };
}

function bullet(id: string, chunks: Array<string | TextPart>): Bullet {
  return { id, parts: chunks.map((c) => (typeof c === "string" ? t(c) : c)) };
}

const CONTACT: Contact = {
  location: "New York, NY",
  phone: "(808) 628-8967",
  email: "angela.lau@nyu.edu",
  portfolioLabel: "Portfolio",
  portfolioUrl: "https://angelalau.framer.website/",
  linkedinLabel: "LinkedIn",
  linkedinUrl: "https://www.linkedin.com/in/angela-lau-636969212/",
};

const HEADINGS: Headings = {
  summary: "PROFESSIONAL SUMMARY",
  education: "EDUCATION",
  experience: "EXPERIENCE",
  activities: "ACTIVITIES & AWARDS",
  skills: "SKILLS",
};

function education(): Education {
  return {
    school: "New York University",
    schoolLoc: "New York, NY",
    degree: "Bachelor of Fine Arts in Interactive Media Arts",
    degreeSuffix: ", GPA: 4.0",
    grad: GRAD_LINE,
    coursework: "Relevant coursework: Design Fundamentals, Design Research, Communications Lab",
  };
}

function skills(): SkillLine[] {
  return [
    {
      id: "design",
      label: "Design & Creative Tools:",
      text: "Adobe Suite (Photoshop, InDesign), Figma, Procreate, Canva, Clip Studio Paint, CapCut",
    },
    {
      id: "prod",
      label: "Productivity:",
      text: "Microsoft Office (Word, Excel, PowerPoint), Google Workspace, Shopify",
    },
    { id: "lang", label: "Language:", text: "Fluent in English and Mandarin" },
  ];
}

const visMajorLong = bullet("nyufba-long", [
  "Designed editorial layouts and visual assets for ",
  t("Vis Major", true),
  ", including the 'Fashion Capitals of the World' spread in Photoshop and InDesign, working with creative directors, stylists, and writers",
]);

const visMajorShort = bullet("nyufba-short", [
  "Designed magazine graphics for ",
  t("Vis Major", true),
  ", incl. the 'Fashion Capitals of the World' spread",
]);

function baseEntries(): Entry[] {
  return [
    {
      id: "tech",
      title: TECH_TITLE,
      dates: `09/2026 ${D} Present`,
      org: "Tech@NYU",
      loc: "New York, NY",
      enabled: true,
      bullets: [
        bullet("tech-default-1", ["Plan operations for student tech events, including a hackathon for 100+ students at Soma Capital"]),
        bullet("tech-default-2", ["Coordinate vendors and day-of logistics, and draft event budgets and supply lists"]),
      ],
    },
    {
      id: "shao",
      title: "NYFW Intern",
      dates: `09/2026 ${D} Present`,
      org: "SHAO",
      loc: "New York, NY",
      enabled: true,
      bullets: [
        bullet("shao-default-1", [
          t("Underworld Royale SS27", true),
          " show: fittings, operations, and outreach to sponsors Stuart Weitzman and Laelia Tequila",
        ]),
        bullet("shao-default-2", ["Proposed a ticketing system, VIP wristbands, and gifting logistics to improve the guest experience"]),
        bullet("shao-default-3", ["Create Instagram content and Shopify blog articles for SHAO, and support KOL outreach for Shanghai Fashion Week"]),
      ],
    },
    {
      id: "lost",
      title: "Graphic Designer",
      dates: `09/2026 ${D} Present`,
      org: "The Lost Enzyme Project",
      loc: "Remote",
      enabled: true,
      bullets: [bullet("lost-default", ["Design social graphics for rare disease campaigns like Newborn Screening Awareness Month"])],
    },
    {
      id: "vv",
      title: "Graphic Designer",
      dates: `09/2026 ${D} Present`,
      org: "Violet Vault",
      loc: "New York, NY",
      enabled: true,
      bullets: [bullet("vv-1", ["Design magazine graphics and social media posts for NYU's student fashion collective"])],
    },
    {
      id: "nyufba",
      title: "Graphic Designer",
      dates: `12/2025 ${D} 06/2026`,
      org: "NYU Fashion Business Association",
      loc: "New York, NY",
      enabled: true,
      bullets: [visMajorShort],
    },
    {
      id: "stein",
      title: "Undergraduate Research Assistant",
      dates: `12/2025 ${D} 06/2026`,
      org: "NYU Steinhardt School of Culture, Education and Human Development",
      loc: "New York, NY",
      enabled: true,
      bullets: [bullet("stein-1", ["Supported Prof. Cyd Cipolla's research on 3D fabrication and accessible physical computing"])],
    },
    {
      id: "flow",
      title: "Freelance Graphic Designer",
      dates: "04/2026",
      org: "Flowstage",
      loc: "",
      enabled: true,
      bullets: [bullet("flow-default", ["Designed 2 production-ready apparel graphics in Procreate across multiple prototype rounds"])],
    },
  ];
}

function baseActivities(): Entry[] {
  return [
    {
      id: "designathon",
      title: "1st Place ($1,000), project Tangents",
      dates: "11/2026",
      org: "UXC NYU x Base44 Designathon",
      loc: "New York, NY",
      bullets: [],
      enabled: true,
    },
    {
      id: "sirovich",
      title: "Volunteer",
      dates: `01/2026 ${D} 05/2026`,
      org: "Sirovich Center for Balanced Living",
      loc: "New York, NY",
      enabled: true,
      bullets: [bullet("sirovich-1", ["Supported elder guests during weekly Tuesday lunch hours"])],
    },
  ];
}

function arrange(entries: Entry[], order: string[], enabled: string[]): Entry[] {
  const map = new Map(entries.map((e) => [e.id, e]));
  const used = new Set<string>();
  const result: Entry[] = [];
  for (const id of order) {
    const entry = map.get(id);
    if (!entry) continue;
    entry.enabled = enabled.includes(id);
    result.push(entry);
    used.add(id);
  }
  for (const entry of entries) {
    if (!used.has(entry.id)) {
      entry.enabled = false;
      result.push(entry);
    }
  }
  return result;
}

function withBullets(entries: Entry[], id: string, bullets: Bullet[]) {
  const entry = entries.find((e) => e.id === id);
  if (entry) entry.bullets = structuredClone(bullets);
}

function withTitle(entries: Entry[], id: string, title: string) {
  const entry = entries.find((e) => e.id === id);
  if (entry) entry.title = title;
}

const uxcTech = [
  bullet("uxc-tech-1", [
    "Plan operations for Shipyard, a one-day hackathon at Soma Capital for 100+ students, and help plan Tech@NYU's flagship spring hackathon, Buildathon 2027",
  ]),
  bullet("uxc-tech-2", [
    "Built the food and supplies plan and a budget of about $1,000 for an 8.5-hour day, including a sponsored Chick-fil-A lunch and a vendor timeline with sponsors such as ElevenLabs and SpaceX",
  ]),
];

const uxcShao = [
  bullet("uxc-shao-1", [
    "Supported day-to-day operations, client fittings, and production for SHAO's ",
    t("Underworld Royale SS27", true),
    " NYFW show, and proposed a ticketing system, VIP wristbands, and gifting logistics",
  ]),
  bullet("uxc-shao-2", [
    "Reached out to sponsors such as Stuart Weitzman, Laelia Tequila, and Seraphim Social Beverage, and supported KOL outreach for Shanghai Fashion Week",
  ]),
  bullet("uxc-shao-3", [
    "Created Instagram posts, stories, and brand intro and promo video edits across SHAO's channels for the SS27 collection, and regularly updated articles on the brand's Shopify blog",
  ]),
];

const lostCampaign = bullet("lost-campaign", [
  "Design social graphics and campaign materials for rare disease awareness efforts such as Newborn Screening Awareness Month, collaborating on messaging and incorporating feedback",
]);

const lostFeedback = bullet("lost-feedback", [
  "Design social graphics and campaign materials for rare disease awareness efforts such as Newborn Screening Awareness Month, collaborating on messaging and refining the work from feedback",
]);

const lostPrint = bullet("lost-print", [
  "Design social graphics and print and digital campaign materials for rare disease awareness efforts such as Newborn Screening Awareness Month, collaborating on messaging and refining visuals from feedback",
]);

const flowPhotoshop = bullet("flow-ps", [
  "Designed 2 production-ready apparel graphics in Procreate and Photoshop across multiple prototype rounds",
]);

const shaoSocialLong = bullet("shao-social-long", [
  "Created Instagram posts, stories, and short-form brand intro and promo video edits across SHAO's channels for the SS27 collection, working in line with the brand's creative direction, and regularly updated articles on the brand's Shopify blog",
]);

const shaoSocial = bullet("shao-social", [
  "Created Instagram posts, stories, and short-form brand intro and promo video edits across SHAO's channels for the SS27 collection, and regularly updated articles on the brand's Shopify blog",
]);

const shaoKol = bullet("shao-kol", [
  "Supported KOL outreach for SHAO's Shanghai Fashion Week show, including researching creators and helping keep outreach organized",
]);

function shell(partial: Pick<ResumeVersion, "id" | "name" | "presetKey" | "fileBase" | "summary" | "showPortfolio" | "experience">): ResumeVersion {
  return {
    ...partial,
    personName: "Angela Lau",
    contact: { ...CONTACT },
    headings: { ...HEADINGS },
    education: education(),
    activities: baseActivities(),
    skills: skills(),
  };
}

export function createPreset(key: PresetKey): ResumeVersion {
  if (key === "uxc") return uxc();
  if (key === "marketing") return marketing();
  if (key === "graphic-design") return graphicDesign();
  return eventPlanning();
}

/** Current tailored resume: uxc_build_resume.py. No portfolio link. SHAO title is Marketing Intern. */
function uxc(): ResumeVersion {
  const entries = baseEntries();
  withTitle(entries, "shao", "Marketing Intern");
  withBullets(entries, "tech", uxcTech);
  withBullets(entries, "shao", uxcShao);
  withBullets(entries, "lost", [lostCampaign]);
  withBullets(entries, "nyufba", [visMajorLong]);
  return shell({
    id: "uxc",
    name: "UXC",
    presetKey: "uxc",
    fileBase: "Angela_Lau_Resume_UXC",
    showPortfolio: false,
    summary:
      "BFA candidate in Interactive Media Arts at NYU (GPA: 4.0) with experience in event operations and social content, from logistics and day-of operations for Tech@NYU's Shipyard hackathon (100+ participants) to Instagram posts and brand intro videos for SHAO's SS27 New York Fashion Week show. Aspiring to build creative campaigns and experiences at the intersection of design, fashion, and games.",
    experience: arrange(entries, ["tech", "shao", "lost", "vv", "nyufba", "flow", "stein"], ["tech", "shao", "lost", "vv", "nyufba"]),
  });
}

/**
 * Social and content configs: david-yurman-social summary and order,
 * element-brooklyn / glowie-by-her bullets, flowstage from proper-cloth and stirista.
 */
function marketing(): ResumeVersion {
  const entries = baseEntries();
  withBullets(entries, "shao", [shaoSocialLong, shaoKol]);
  withBullets(entries, "lost", [lostFeedback]);
  withBullets(entries, "nyufba", [visMajorLong]);
  withBullets(entries, "flow", [flowPhotoshop]);
  return shell({
    id: "marketing",
    name: "Marketing",
    presetKey: "marketing",
    fileBase: "Angela_Lau_Resume_Marketing",
    showPortfolio: true,
    summary:
      "BFA candidate in Interactive Media Arts at NYU (GPA: 4.0) with experience planning and producing social content across Instagram and Shopify, supporting brand campaigns, and coordinating creative operations for SHAO's SS27 New York Fashion Week show. Fluent in English and Mandarin.",
    experience: arrange(
      entries,
      ["shao", "lost", "vv", "nyufba", "tech", "flow", "stein"],
      ["shao", "lost", "nyufba", "tech", "flow"],
    ),
  });
}

/**
 * Design configs: stirista summary, order, and bullets, with Violet Vault
 * placed beside NYUFBA and Lost Enzyme as requested.
 */
function graphicDesign(): ResumeVersion {
  const entries = baseEntries();
  withBullets(entries, "nyufba", [visMajorLong]);
  withBullets(entries, "lost", [lostPrint]);
  withBullets(entries, "flow", [flowPhotoshop]);
  withBullets(entries, "shao", [shaoSocial]);
  return shell({
    id: "graphic-design",
    name: "Graphic Design",
    presetKey: "graphic-design",
    fileBase: "Angela_Lau_Resume_Graphic_Design",
    showPortfolio: true,
    summary:
      "BFA candidate in Interactive Media Arts at NYU (GPA: 4.0) with experience designing social, editorial, and production-ready brand graphics, including magazine layouts for Vis Major, magazine graphics for Violet Vault, campaign assets for The Lost Enzyme Project, and Instagram and Shopify content for SHAO. Placed 1st ($1,000) at the UXC NYU x Base44 Designathon 2026 for Tangents. Proficient in Adobe Suite, Figma, and CapCut. Fluent in English and Mandarin.",
    experience: arrange(
      entries,
      ["nyufba", "vv", "lost", "flow", "shao", "tech", "stein"],
      ["nyufba", "vv", "lost", "flow", "shao"],
    ),
  });
}

/**
 * Events configs: david-yurman-events / dion-events summary, Tech@NYU first,
 * SHAO show-operations bullets from the base entry, and the detailed Shipyard
 * budget bullets from the UXC resume (ElevenLabs and SpaceX).
 */
function eventPlanning(): ResumeVersion {
  const entries = baseEntries();
  withBullets(entries, "tech", uxcTech);
  return shell({
    id: "event-planning",
    name: "Event Planning",
    presetKey: "event-planning",
    fileBase: "Angela_Lau_Resume_Event_Planning",
    showPortfolio: true,
    summary:
      "BFA candidate in Interactive Media Arts at NYU (GPA: 4.0) with hands-on event operations experience, from guest and sponsor logistics at SHAO's SS27 New York Fashion Week show to planning student events on the Tech@NYU operations team. Fluent in English and Mandarin.",
    experience: arrange(
      entries,
      ["tech", "shao", "nyufba", "lost", "flow", "stein", "vv"],
      ["tech", "shao", "nyufba", "lost"],
    ),
  });
}

export function createInitialVersions(): ResumeVersion[] {
  return PRESET_KEYS.map((key) => createPreset(key));
}

export function presetDesignathon(): Entry {
  const found = baseActivities().find((e) => e.id === "designathon");
  if (!found) throw new Error("Missing designathon entry");
  return found;
}
