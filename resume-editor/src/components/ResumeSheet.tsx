import { useEffect, useRef } from "react";
import { Editable, RichEditable } from "./Editable";
import { enabledEntries, isBlankBullet, updateBullet, updateEntry, updateSkill } from "../model";
import type { Entry, ResumeVersion } from "../types";

type Props = {
  version: ResumeVersion;
  selectedId: string | null;
  onChange: (version: ResumeVersion) => void;
  onSelect: (id: string) => void;
  onOverflow: (inches: number) => void;
};

export function ResumeSheet({ version, selectedId, onChange, onSelect, onOverflow }: Props) {
  const sheetRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    const measure = () => {
      const pageHeight = sheet.offsetWidth * (11 / 8.5);
      const extra = sheet.scrollHeight - pageHeight;
      const over = extra > 4;
      sheet.classList.toggle("is-over", over);
      onOverflow(over ? extra / 96 : 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(sheet);
    return () => observer.disconnect();
  }, [version, onOverflow]);

  const setEntry = (id: string, patch: Partial<Entry>) => onChange(updateEntry(version, id, patch));

  const renderEntry = (entry: Entry) => (
    <section
      key={entry.id}
      className={`entry${selectedId === entry.id ? " is-selected" : ""}`}
      data-entry-id={entry.id}
      onMouseDown={() => onSelect(entry.id)}
    >
      <div className="row">
        <div className="row-left">
          <Editable className="is-bold" ariaLabel={`${entry.org} title`} value={entry.title} onChange={(title) => setEntry(entry.id, { title })} />
        </div>
        <div className="row-right">
          <Editable ariaLabel={`${entry.org} dates`} value={entry.dates} placeholder="Dates" onChange={(dates) => setEntry(entry.id, { dates })} />
        </div>
      </div>
      <div className="row">
        <div className="row-left">
          <Editable className="is-italic" ariaLabel={`${entry.org} organization`} value={entry.org} placeholder="Organization" onChange={(org) => setEntry(entry.id, { org })} />
        </div>
        <div className="row-right">
          <Editable ariaLabel={`${entry.org} location`} value={entry.loc} placeholder="Location" onChange={(loc) => setEntry(entry.id, { loc })} />
        </div>
      </div>
      {entry.bullets.map((bullet) => (
        <div key={bullet.id} className={`bullet${isBlankBullet(bullet) ? " is-empty" : ""}`} data-bullet-id={bullet.id}>
          <span className="bullet-mark" contentEditable={false}>
            •
          </span>
          <RichEditable
            ariaLabel={`${entry.org} bullet`}
            parts={bullet.parts}
            placeholder="Write a bullet"
            onChange={(parts) => onChange(updateBullet(version, entry.id, bullet.id, parts))}
          />
        </div>
      ))}
    </section>
  );

  const c = version.contact;
  const edu = version.education;
  const sep = "\u00a0\u00a0|\u00a0\u00a0";
  const contactBits = [
    <Editable key="loc" ariaLabel="Location" value={c.location} onChange={(location) => onChange({ ...version, contact: { ...c, location } })} />,
    sep,
    <Editable key="phone" ariaLabel="Phone" value={c.phone} onChange={(phone) => onChange({ ...version, contact: { ...c, phone } })} />,
    sep,
    <Editable key="email" className="sheet-link" ariaLabel="Email" value={c.email} onChange={(email) => onChange({ ...version, contact: { ...c, email } })} />,
  ];
  if (version.showPortfolio) {
    contactBits.push(
      sep,
      <Editable key="portfolio" className="sheet-link" ariaLabel="Portfolio label" value={c.portfolioLabel} onChange={(portfolioLabel) => onChange({ ...version, contact: { ...c, portfolioLabel } })} />,
    );
  }
  contactBits.push(
    sep,
    <Editable key="linkedin" className="sheet-link" ariaLabel="LinkedIn label" value={c.linkedinLabel} onChange={(linkedinLabel) => onChange({ ...version, contact: { ...c, linkedinLabel } })} />,
  );

  return (
    <article className="sheet" id="resume-sheet" ref={sheetRef} translate="no">
      <h1 className="sheet-name">
        <Editable ariaLabel="Name" value={version.personName} onChange={(personName) => onChange({ ...version, personName })} />
      </h1>
      <p className="sheet-contact">{contactBits}</p>

      <div className="section-label">
        <Editable ariaLabel="Summary heading" value={version.headings.summary} onChange={(summary) => onChange({ ...version, headings: { ...version.headings, summary } })} />
      </div>
      <p className="summary">
        <Editable ariaLabel="Professional summary" spellCheck value={version.summary} onChange={(summary) => onChange({ ...version, summary })} />
      </p>

      <div className="section-label">
        <Editable ariaLabel="Education heading" value={version.headings.education} onChange={(education) => onChange({ ...version, headings: { ...version.headings, education } })} />
      </div>
      <div className="row">
        <div className="row-left">
          <Editable className="is-bold" ariaLabel="School" value={edu.school} onChange={(school) => onChange({ ...version, education: { ...edu, school } })} />
        </div>
        <div className="row-right">
          <Editable ariaLabel="School location" value={edu.schoolLoc} onChange={(schoolLoc) => onChange({ ...version, education: { ...edu, schoolLoc } })} />
        </div>
      </div>
      <div className="row">
        <div className="row-left">
          <Editable className="is-italic" ariaLabel="Degree" value={edu.degree} onChange={(degree) => onChange({ ...version, education: { ...edu, degree } })} />
          <Editable ariaLabel="GPA" value={edu.degreeSuffix} onChange={(degreeSuffix) => onChange({ ...version, education: { ...edu, degreeSuffix } })} />
        </div>
        <div className="row-right">
          <Editable ariaLabel="Graduation" value={edu.grad} onChange={(grad) => onChange({ ...version, education: { ...edu, grad } })} />
        </div>
      </div>
      <div className="row">
        <div className="row-left">
          <Editable ariaLabel="Coursework" value={edu.coursework} onChange={(coursework) => onChange({ ...version, education: { ...edu, coursework } })} />
        </div>
      </div>

      <div className="section-label">
        <Editable
          ariaLabel="Experience heading"
          value={version.headings.experience}
          onChange={(experience) => onChange({ ...version, headings: { ...version.headings, experience } })}
        />
      </div>
      {enabledEntries(version.experience).map(renderEntry)}

      <div className="section-label">
        <Editable
          ariaLabel="Activities heading"
          value={version.headings.activities}
          onChange={(activities) => onChange({ ...version, headings: { ...version.headings, activities } })}
        />
      </div>
      {enabledEntries(version.activities).map(renderEntry)}

      <div className="section-label">
        <Editable ariaLabel="Skills heading" value={version.headings.skills} onChange={(skills) => onChange({ ...version, headings: { ...version.headings, skills } })} />
      </div>
      {version.skills.map((skill) => (
        <p className="skill" key={skill.id}>
          <Editable className="is-bold" ariaLabel="Skill label" value={skill.label} onChange={(label) => onChange(updateSkill(version, skill.id, { label }))} />
          <span> </span>
          <Editable ariaLabel="Skill details" spellCheck value={skill.text} onChange={(text) => onChange(updateSkill(version, skill.id, { text }))} />
        </p>
      ))}
      <div className="page-end-mark no-print" aria-hidden="true">
        <span>end of page</span>
      </div>
    </article>
  );
}
