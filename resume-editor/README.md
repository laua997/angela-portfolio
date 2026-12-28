# Angela Lau — resume editor

A single-user resume editor for Angela Lau. There are no accounts. Each version is saved in this browser’s `localStorage`.

The page is US Letter. It follows the resume built by `base_build.py` and the tailored configs: Tahoma, 0.5" side and top margins (0.45" bottom), a centered name, a contact line, section headers with a bottom rule, bold title rows with the date on the right, italic organization rows with the location on the right, and indented bullets. If Tahoma is not installed, the browser falls back to Liberation Sans. The Word file always requests Tahoma, so Word uses it wherever that font is installed.

## Run

```bash
npm install
npm run dev
```

Open http://localhost:5173. `npm test` checks the presets and the Word file. `npm run build` writes a static site to `dist/`, which can be hosted anywhere.

## Editing

Click any text on the page. The summary, name, contact, education, titles, dates, organizations, locations, bullets, and skills all edit in place, and the page updates as you type.

The left panel, per version: switch versions, rename, duplicate, reset, check content, edit contact links, and export. The right panel, per version:

- turn an entry on or off, add one, delete one, or move it up and down
- add, delete, and reorder bullets (select words in a bullet, then Italic or Ctrl+I)
- add, delete, and reorder skill lines

Versions: **Marketing**, **Graphic Design**, and **Event Planning**. Edits stay with the version you made them on. **Duplicate version** copies the one you are looking at. **Reset to preset** puts that version’s text back to the original preset. The three built-in versions can’t be deleted; a duplicate can.

Switching versions, reloading, and closing the tab all keep the text. Export JSON if you want a backup outside the browser. Import JSON replaces what is saved in this browser. If this browser still has a saved **UXC** version from before, the editor drops that version on open and keeps the other saved versions and edits. If a saved SHAO entry still uses an older intern title such as `NYFW Intern` or `Marketing Intern`, the editor updates that title to `NYFW and Marketing Intern` on open and leaves the rest of the version alone.

A line above the page says **One page** or **Over one page**. When the text runs past the bottom of the letter page, the overflow is marked on the sheet.

## Presets

Content is taken from the existing tailored configs.

- **Marketing** — social and content configs (`david-yurman-social`, `element-brooklyn`, `glowie-by-her`). SHAO’s content and KOL work comes first. The SHAO title is `NYFW and Marketing Intern`.
- **Graphic Design** — design configs (`stirista` and the Vis Major bullets), ordered NYUFBA, Violet Vault, Lost Enzyme, then Flowstage and SHAO. The portfolio link is on.
- **Event Planning** — events configs (`david-yurman-events`, `dion-events`). Tech@NYU is first, with the Shipyard budget bullets, then SHAO’s show operations (fittings, ticketing, VIP, gifting, sponsors).

These stay fixed in the presets, and the content check flags them if an edit breaks them:

- Tech@NYU’s title is exactly `Operations Coordinator, Tech@NYU Buildathon`
- the graduation line is exactly `Expected 05/2029`
- Activities & Awards includes 1st Place ($1,000), project Tangents, UXC NYU x Base44 Designathon, 11/2026
- the resume never says “miya deco atelier” (call that work an independent Etsy storefront), Illustrator, Premiere Pro, or SpaceXAI

## Export

The file name field is the base name. Downloads use that name plus `.pdf` or `.docx`. The default looks like `Angela_Lau_Resume_Marketing`.

- **Download PDF** builds a letter-size PDF from the page on screen.
- **Download Word** builds a `.docx` with the `docx` library: Tahoma, a right-aligned tab for dates and locations, bottom borders on the section headers, and bullet paragraphs.
- **Export JSON / Import JSON** backs up every version.

Printing the browser page also uses `@page { size: letter; margin: 0 }`.

## Save to Google Drive

The button uploads the PDF and/or the Word file with Google Identity Services and the Drive v3 multipart upload. The only scope is `https://www.googleapis.com/auth/drive.file`, so the app can only see files it created. Check **Convert Word to a Google Doc** to also upload the `.docx` as a Google Doc (`application/vnd.google-apps.document`).

The client ID is public in the front-end bundle. That is expected for this sign-in flow. Restrict it with JavaScript origins, and do not put any other Google secret in the app.

### Create the OAuth client ID

1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. Create a project, or pick one you already use.
3. **APIs & Services → Library**. Search for **Google Drive API** and enable it.
4. **APIs & Services → OAuth consent screen**.
   - User type: **External** (or Internal, if this is a Workspace account).
   - App name: `Angela Lau Resume Editor`.
   - User support email and developer contact: your email.
   - Add the scope `https://www.googleapis.com/auth/drive.file` (listed as “See, edit, create, and delete only the specific Google Drive files you use with this app”).
   - Add your Google account under **Test users**. Leave the app in **Testing**. A personal app does not need to be published or verified while you are a test user.
5. **APIs & Services → Credentials → Create credentials → OAuth client ID**.
   - Application type: **Web application**.
   - Name: `Resume editor`.
   - **Authorized JavaScript origins** (no path, no trailing slash):
     - `http://localhost:5173`
     - `https://laua997.github.io` for the GitHub Pages site
     - any other origin you deploy to
   - This button uses the Google Identity Services token popup, not a redirect. Leave **Authorized redirect URIs** empty unless the console requires a value; if it does, use the same origin.
6. Copy the client ID. It ends in `.apps.googleusercontent.com`.

### Add the client ID

In the project root, copy the example env file and paste the ID:

```bash
cp .env.example .env
```

```
VITE_GOOGLE_CLIENT_ID=1234567890-abcdef.apps.googleusercontent.com
```

Stop and start `npm run dev`. Vite reads this when the dev server starts. For a deployed site, set the same variable in the host’s build environment and rebuild. `VITE_` variables are baked in at build time.

Click **Save to Google Drive**, choose the Google account you added as a test user, and allow the app to create files. The left panel lists links to the uploaded files.

If Google reports `origin_mismatch` or `redirect_uri_mismatch`, the page’s origin is not in the OAuth client. Add it under Authorized JavaScript origins, including `http` vs `https` and any port, then try again.

## Deploy

The live site is GitHub Pages on the existing `laua997/angela-portfolio` site:

https://laua997.github.io/angela-portfolio/resume-editor/

A new `laua997/resume-editor` GitHub repo could not be created from this environment (the GitHub connection can push to existing repos, not open a new one). The editor is built from the `resume-editor/` directory in `angela-portfolio` with `VITE_BASE=/angela-portfolio/resume-editor/` and copied into that site’s `dist`. Local `npm run dev` stays at `/`.

`.github/workflows/pages.yml` in this repo is the workflow for a dedicated `laua997/resume-editor` Pages site (`VITE_BASE=/resume-editor/`) if that repo is created later.

The Drive button is not configured on the public site. To turn it on, create the OAuth client above, add the Pages origin `https://laua997.github.io` (the origin only, not the `/angela-portfolio/resume-editor` path) under Authorized JavaScript origins, set `VITE_GOOGLE_CLIENT_ID` for the Pages build, and rebuild.

`npm run build` still writes a static `dist/` you can host anywhere. Set `VITE_BASE` when the site is served from a subpath.
