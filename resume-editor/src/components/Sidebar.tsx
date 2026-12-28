import { useRef, useState } from "react";
import { partsText } from "../model";
import { PRESET_KEYS } from "../presets";
import { googleClientId } from "../drive";
import type { ContentIssue, Entry, ResumeVersion, StatusMessage } from "../types";

type Section = "experience" | "activities";

export type PanelProps = {
  versions: ResumeVersion[];
  version: ResumeVersion;
  selectedId: string | null;
  overflowIn: number;
  issues: ContentIssue[];
  status: StatusMessage | null;
  busy: string | null;
  onSelectVersion: (id: string) => void;
  onRename: (name: string) => void;
  onDuplicate: () => void;
  onReset: () => void;
  onDeleteVersion: () => void;
  onChange: (version: ResumeVersion) => void;
  onSelectEntry: (id: string) => void;
  onMoveEntry: (section: Section, index: number, dir: -1 | 1) => void;
  onToggleEntry: (id: string, enabled: boolean) => void;
  onDeleteEntry: (section: Section, id: string) => void;
  onAddEntry: (section: Section) => void;
  onMoveBullet: (entryId: string, index: number, dir: -1 | 1) => void;
  onDeleteBullet: (entryId: string, bulletId: string) => void;
  onAddBullet: (entryId: string) => void;
  onMoveSkill: (index: number, dir: -1 | 1) => void;
  onDeleteSkill: (id: string) => void;
  onAddSkill: () => void;
  onFix: (fix: NonNullable<ContentIssue["fix"]>) => void;
  onDownloadPdf: () => void;
  onDownloadDocx: () => void;
  onDrive: (opts: { pdf: boolean; docx: boolean; convert: boolean }) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
};

function EntryList({
  title,
  entries,
  selectedId,
  onSelect,
  onMove,
  onToggle,
  onDelete,
  onAdd,
}: {
  title: string;
  entries: Entry[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onMove: (index: number, dir: -1 | 1) => void;
  onToggle: (id: string, enabled: boolean) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
}) {
  return (
    <section className="panel-card">
      <div className="side-label-row">
        <h2 className="side-label">{title}</h2>
        <button type="button" className="text-btn" onClick={onAdd}>
          Add
        </button>
      </div>
      <ul className="entry-list">
        {entries.map((entry, index) => (
          <li key={entry.id} id={`side-${entry.id}`} className={`entry-item${entry.enabled ? "" : " off"}${selectedId === entry.id ? " selected" : ""}`}>
            <label className="check">
              <input type="checkbox" checked={entry.enabled} onChange={(event) => onToggle(entry.id, event.target.checked)} aria-label={`Include ${entry.org || entry.title}`} />
            </label>
            <button type="button" className="entry-name" onClick={() => onSelect(entry.id)}>
              <strong>{entry.title || "Untitled"}</strong>
              <span>{entry.org || "Organization"}</span>
            </button>
            <span className="icon-row">
              <button type="button" aria-label="Move up" disabled={index === 0} onClick={() => onMove(index, -1)}>
                ↑
              </button>
              <button type="button" aria-label="Move down" disabled={index === entries.length - 1} onClick={() => onMove(index, 1)}>
                ↓
              </button>
              <button type="button" aria-label={`Delete ${entry.title}`} onClick={() => onDelete(entry.id)}>
                ×
              </button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function LeftPanel(props: PanelProps) {
  const { version } = props;
  const fileRef = useRef<HTMLInputElement>(null);
  const [pdf, setPdf] = useState(true);
  const [docx, setDocx] = useState(true);
  const [convert, setConvert] = useState(false);
  const protectedVersion = (PRESET_KEYS as string[]).includes(version.id);
  const clientReady = googleClientId().length > 0;

  return (
    <aside className="panel panel-left">
      <header className="brand">
        <p className="eyebrow">Resume editor</p>
        <h1>Angela Lau</h1>
      </header>

      <section className="panel-card">
        <h2 className="side-label">Versions</h2>
        <div className="version-list" role="tablist" aria-label="Resume versions">
          {props.versions.map((item) => (
            <button key={item.id} type="button" role="tab" aria-selected={item.id === version.id} className={`version-btn${item.id === version.id ? " active" : ""}`} onClick={() => props.onSelectVersion(item.id)}>
              {item.name}
            </button>
          ))}
        </div>
        <label className="field">
          <span>Version name</span>
          <input value={version.name} onChange={(event) => props.onRename(event.target.value)} />
        </label>
        <div className="btn-row">
          <button type="button" onClick={props.onDuplicate}>
            Duplicate version
          </button>
          <button type="button" onClick={props.onReset}>
            Reset to preset
          </button>
          <button type="button" onClick={props.onDeleteVersion} disabled={protectedVersion || props.versions.length < 2}>
            Delete version
          </button>
        </div>
      </section>

      <p className={`page-flag${props.overflowIn > 0 ? " bad" : " good"}`} role="status">
        {props.overflowIn > 0 ? `Over one page by ${props.overflowIn.toFixed(2)} in` : "Fits on one page"}
      </p>

      <section className="panel-card check-box">
        <h2 className="side-label">Content check</h2>
        {props.issues.length === 0 ? (
          <p className="quiet good-text">Clear. Tech@NYU title, graduation line, and Designathon are in place.</p>
        ) : (
          <ul className="issues">
            {props.issues.map((issue) => (
              <li key={issue.id}>
                <span>{issue.message}</span>
                {issue.fix && (
                  <button type="button" className="text-btn" onClick={() => props.onFix(issue.fix!)}>
                    Fix
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel-card">
        <h2 className="side-label">Contact links</h2>
        <label className="check-line">
          <input type="checkbox" checked={version.showPortfolio} onChange={(event) => props.onChange({ ...version, showPortfolio: event.target.checked })} />
          Show portfolio link
        </label>
        <label className="field">
          <span>Portfolio URL</span>
          <textarea rows={2} value={version.contact.portfolioUrl} onChange={(event) => props.onChange({ ...version, contact: { ...version.contact, portfolioUrl: event.target.value } })} />
        </label>
        <label className="field">
          <span>LinkedIn URL</span>
          <textarea rows={2} value={version.contact.linkedinUrl} onChange={(event) => props.onChange({ ...version, contact: { ...version.contact, linkedinUrl: event.target.value } })} />
        </label>
      </section>

      <section className="panel-card">
        <h2 className="side-label">Export</h2>
        <label className="field">
          <span>File name</span>
          <input value={version.fileBase} onChange={(event) => props.onChange({ ...version, fileBase: event.target.value })} />
        </label>
        <p className="quiet file-preview">
          {version.fileBase || "Angela_Lau_Resume"}.pdf / .docx
        </p>
        <div className="btn-row">
          <button type="button" className="primary" disabled={!!props.busy} onClick={props.onDownloadPdf}>
            {props.busy === "pdf" ? "Making PDF…" : "Download PDF"}
          </button>
          <button type="button" className="primary" disabled={!!props.busy} onClick={props.onDownloadDocx}>
            {props.busy === "docx" ? "Making Word…" : "Download Word"}
          </button>
        </div>

        <fieldset className="drive-box">
          <legend>Google Drive</legend>
          <label className="check-line">
            <input type="checkbox" checked={pdf} onChange={(event) => setPdf(event.target.checked)} /> PDF
          </label>
          <label className="check-line">
            <input type="checkbox" checked={docx} onChange={(event) => setDocx(event.target.checked)} /> Word .docx
          </label>
          <label className="check-line">
            <input type="checkbox" checked={convert} onChange={(event) => setConvert(event.target.checked)} disabled={!docx} /> Convert Word to a Google Doc
          </label>
          <button type="button" disabled={!!props.busy || (!pdf && !docx)} onClick={() => props.onDrive({ pdf, docx, convert })}>
            {props.busy === "drive" ? "Uploading…" : "Save to Google Drive"}
          </button>
          {!clientReady && <p className="quiet">Set VITE_GOOGLE_CLIENT_ID before uploading. Steps are in the README.</p>}
        </fieldset>

        <div className="btn-row">
          <button type="button" onClick={props.onExportJson}>
            Export JSON
          </button>
          <button type="button" onClick={() => fileRef.current?.click()}>
            Import JSON
          </button>
          <input
            ref={fileRef}
            className="hidden-file"
            type="file"
            accept="application/json,.json"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) props.onImportJson(file);
            }}
          />
        </div>
        {props.status && (
          <p className={`status ${props.status.kind}`} role="status">
            {props.status.text}{" "}
            {props.status.links?.map((link) => (
              <a key={link.href} href={link.href} target="_blank" rel="noreferrer">
                {link.label}
              </a>
            ))}
          </p>
        )}
        <p className="quiet foot">Edits save in this browser for each version. Export JSON before clearing site data.</p>
      </section>
    </aside>
  );
}

export function RightPanel(props: PanelProps) {
  const { version, selectedId } = props;
  const selected = [...version.experience, ...version.activities].find((e) => e.id === selectedId) ?? null;

  return (
    <aside className="panel panel-right">
      <header className="brand compact">
        <p className="eyebrow">This version</p>
        <h1>{version.name}</h1>
      </header>

      <EntryList
        title="Experience"
        entries={version.experience}
        selectedId={selectedId}
        onSelect={props.onSelectEntry}
        onMove={(index, dir) => props.onMoveEntry("experience", index, dir)}
        onToggle={props.onToggleEntry}
        onDelete={(id) => props.onDeleteEntry("experience", id)}
        onAdd={() => props.onAddEntry("experience")}
      />
      <EntryList
        title="Activities & awards"
        entries={version.activities}
        selectedId={selectedId}
        onSelect={props.onSelectEntry}
        onMove={(index, dir) => props.onMoveEntry("activities", index, dir)}
        onToggle={props.onToggleEntry}
        onDelete={(id) => props.onDeleteEntry("activities", id)}
        onAdd={() => props.onAddEntry("activities")}
      />

      {selected && (
        <section className="panel-card">
          <div className="side-label-row">
            <h2 className="side-label">Bullets</h2>
            <button type="button" className="text-btn" onClick={() => props.onAddBullet(selected.id)}>
              Add
            </button>
          </div>
          <p className="quiet">{selected.org || selected.title}. Select words on the page, then Italic or Ctrl+I.</p>
          <button
            type="button"
            className="italic-btn"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              document.execCommand("italic");
              const el = document.activeElement;
              if (el instanceof HTMLElement) el.dispatchEvent(new Event("input", { bubbles: true }));
            }}
          >
            Italic
          </button>
          <ul className="bullet-list">
            {selected.bullets.map((bullet, index) => (
              <li key={bullet.id}>
                <button
                  type="button"
                  className="bullet-preview"
                  onClick={() => document.querySelector<HTMLElement>(`[data-bullet-id="${bullet.id}"] .edit`)?.focus()}
                >
                  {partsText(bullet.parts).trim() || "Empty bullet"}
                </button>
                <span className="icon-row">
                  <button type="button" aria-label="Move bullet up" disabled={index === 0} onClick={() => props.onMoveBullet(selected.id, index, -1)}>
                    ↑
                  </button>
                  <button type="button" aria-label="Move bullet down" disabled={index === selected.bullets.length - 1} onClick={() => props.onMoveBullet(selected.id, index, 1)}>
                    ↓
                  </button>
                  <button type="button" aria-label="Delete bullet" onClick={() => props.onDeleteBullet(selected.id, bullet.id)}>
                    ×
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="panel-card">
        <div className="side-label-row">
          <h2 className="side-label">Skills</h2>
          <button type="button" className="text-btn" onClick={props.onAddSkill}>
            Add
          </button>
        </div>
        <ul className="bullet-list">
          {version.skills.map((skill, index) => (
            <li key={skill.id}>
              <span className="bullet-preview static">{skill.label}</span>
              <span className="icon-row">
                <button type="button" aria-label="Move skill up" disabled={index === 0} onClick={() => props.onMoveSkill(index, -1)}>
                  ↑
                </button>
                <button type="button" aria-label="Move skill down" disabled={index === version.skills.length - 1} onClick={() => props.onMoveSkill(index, 1)}>
                  ↓
                </button>
                <button type="button" aria-label="Delete skill" onClick={() => props.onDeleteSkill(skill.id)}>
                  ×
                </button>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}
