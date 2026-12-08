import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  LevelFormat,
  LineRuleType,
  Packer,
  Paragraph,
  TabStopType,
  TextRun,
  UnderlineType,
  convertInchesToTwip,
} from "docx";
import { triggerDownload } from "./download";
import { enabledEntries, visibleBullets } from "./model";
import type { ResumeVersion, TextPart } from "./types";

const FONT = "Tahoma";
const SIZE = 20;
const NAME = 28;
const RIGHT = convertInchesToTwip(7.5);

function run(text: string, opts: { bold?: boolean; italics?: boolean; size?: number; color?: string; underline?: boolean } = {}) {
  return new TextRun({
    text,
    font: FONT,
    size: opts.size ?? SIZE,
    bold: opts.bold,
    italics: opts.italics,
    color: opts.color,
    underline: opts.underline ? { type: UnderlineType.SINGLE, color: opts.color ?? "1155CC" } : undefined,
  });
}

function linkRun(text: string, url: string) {
  return new ExternalHyperlink({
    link: url,
    children: [run(text, { color: "1155CC", underline: true })],
  });
}

function partsToRuns(parts: TextPart[]) {
  return parts.filter((p) => p.text.length > 0).map((p) => run(p.text, { italics: !!p.italic }));
}

function section(title: string) {
  return new Paragraph({
    spacing: { before: 120, after: 40 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "000000", space: 1 } },
    children: [run(title, { bold: true })],
  });
}

function gap() {
  return new Paragraph({
    spacing: { before: 0, after: 0, line: 80, lineRule: LineRuleType.EXACT },
    children: [run("")],
  });
}

function row(left: TextRun[], right: string) {
  return new Paragraph({
    tabStops: [{ type: TabStopType.RIGHT, position: RIGHT }],
    indent: { left: convertInchesToTwip(0.5) },
    spacing: { before: 0, after: 0 },
    children: right ? [...left, run(`\t${right}`)] : left,
  });
}

function bulletParagraph(parts: TextPart[]) {
  return new Paragraph({
    numbering: { reference: "resume-bullets", level: 0 },
    spacing: { before: 0, after: 0 },
    children: partsToRuns(parts),
  });
}

function contactParagraph(version: ResumeVersion) {
  const c = version.contact;
  const children = [
    run(`${c.location}  |  ${c.phone}  |  `),
    linkRun(c.email, c.email.includes("@") ? `mailto:${c.email}` : c.email),
  ];
  if (version.showPortfolio && c.portfolioLabel.trim()) {
    children.push(run("  |  "));
    children.push(linkRun(c.portfolioLabel, c.portfolioUrl));
  }
  children.push(run("  |  "));
  children.push(linkRun(c.linkedinLabel, c.linkedinUrl));
  return new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0 }, children });
}

export function buildResumeDocument(version: ResumeVersion): Document {
  const edu = version.education;
  const children: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 0 },
      children: [run(version.personName, { bold: true, size: NAME })],
    }),
    contactParagraph(version),
    section(version.headings.summary),
    new Paragraph({ spacing: { before: 0, after: 0 }, children: [run(version.summary)] }),
    section(version.headings.education),
    row([run(edu.school, { bold: true })], edu.schoolLoc),
    row([run(edu.degree, { italics: true }), run(edu.degreeSuffix)], edu.grad),
    row([run(edu.coursework)], ""),
    section(version.headings.experience),
  ];

  enabledEntries(version.experience).forEach((entry, index) => {
    if (index > 0) children.push(gap());
    children.push(row([run(entry.title, { bold: true })], entry.dates));
    children.push(row([run(entry.org, { italics: true })], entry.loc));
    for (const bullet of visibleBullets(entry)) children.push(bulletParagraph(bullet.parts));
  });

  children.push(section(version.headings.activities));
  enabledEntries(version.activities).forEach((entry, index) => {
    if (index > 0) children.push(gap());
    children.push(row([run(entry.title, { bold: true })], entry.dates));
    children.push(row([run(entry.org, { italics: true })], entry.loc));
    for (const bullet of visibleBullets(entry)) children.push(bulletParagraph(bullet.parts));
  });

  children.push(section(version.headings.skills));
  for (const skill of version.skills) {
    const trimmed = skill.label.trim();
    const label = trimmed.endsWith(":") ? `${trimmed} ` : `${trimmed}: `;
    children.push(new Paragraph({ spacing: { before: 0, after: 0 }, children: [run(label, { bold: true }), run(skill.text)] }));
  }

  return new Document({
    creator: "Angela Lau",
    title: version.fileBase,
    styles: {
      default: {
        document: {
          run: { font: FONT, size: SIZE },
          paragraph: { spacing: { before: 0, after: 0, line: 240, lineRule: LineRuleType.AUTO } },
        },
      },
    },
    numbering: {
      config: [
        {
          reference: "resume-bullets",
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: "•",
              alignment: AlignmentType.LEFT,
              style: {
                run: { font: FONT, size: SIZE },
                paragraph: {
                  indent: { left: convertInchesToTwip(1), hanging: convertInchesToTwip(0.25) },
                },
              },
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: convertInchesToTwip(8.5), height: convertInchesToTwip(11) },
            margin: {
              top: convertInchesToTwip(0.5),
              right: convertInchesToTwip(0.5),
              bottom: convertInchesToTwip(0.45),
              left: convertInchesToTwip(0.5),
            },
          },
        },
        children,
      },
    ],
  });
}

export async function makeDocxBlob(version: ResumeVersion): Promise<Blob> {
  return Packer.toBlob(buildResumeDocument(version));
}

export async function downloadDocx(version: ResumeVersion, fileBase: string) {
  const blob = await makeDocxBlob(version);
  triggerDownload(blob, `${fileBase}.docx`);
}
