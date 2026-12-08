import type { DriveLink } from "./types";

const SCOPE = "https://www.googleapis.com/auth/drive.file";

type TokenClient = { requestAccessToken: (opts?: { prompt?: string }) => void };

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: { access_token?: string; error?: string }) => void;
          }) => TokenClient;
        };
      };
    };
  }
}

export function googleClientId(): string {
  return (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "").trim();
}

function loadGis(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>("script[data-gis='1']");
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Could not load Google sign-in.")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.dataset.gis = "1";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load Google sign-in."));
    document.head.appendChild(script);
  });
}

function requestToken(clientId: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const google = window.google;
    if (!google?.accounts?.oauth2) {
      reject(new Error("Google sign-in did not load."));
      return;
    }
    const client = google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPE,
      callback: (response) => {
        if (response.error || !response.access_token) reject(new Error(response.error || "Google did not return an access token."));
        else resolve(response.access_token);
      },
    });
    client.requestAccessToken();
  });
}

export type DriveUpload = {
  blob: Blob;
  filename: string;
  mimeType: string;
  convertToGoogleDoc?: boolean;
};

type DriveFile = { id?: string; name?: string; webViewLink?: string; mimeType?: string };

async function uploadMultipart(token: string, file: DriveUpload): Promise<DriveFile> {
  const boundary = `resume_${Date.now().toString(36)}`;
  const metadata: { name: string; mimeType: string } = file.convertToGoogleDoc
    ? { name: file.filename.replace(/\.docx$/i, ""), mimeType: "application/vnd.google-apps.document" }
    : { name: file.filename, mimeType: file.mimeType };
  const head =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\nContent-Type: ${file.mimeType}\r\n\r\n`;
  const tail = `\r\n--${boundary}--`;
  const body = new Blob([head, file.blob, tail]);
  const response = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,mimeType",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body,
    },
  );
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail.slice(0, 280) || `Drive upload failed (${response.status}).`);
  }
  return (await response.json()) as DriveFile;
}

export async function saveToDrive(files: DriveUpload[]): Promise<DriveLink[]> {
  const clientId = googleClientId();
  if (!clientId) {
    throw new Error("Add VITE_GOOGLE_CLIENT_ID to .env and restart the dev server. The README has the Google Cloud steps.");
  }
  if (files.length === 0) throw new Error("Choose a PDF, a Word file, or both.");
  await loadGis();
  const token = await requestToken(clientId);
  const links: DriveLink[] = [];
  for (const file of files) {
    const saved = await uploadMultipart(token, file);
    links.push({
      href: saved.webViewLink || (saved.id ? `https://drive.google.com/file/d/${saved.id}/view` : "https://drive.google.com/drive/my-drive"),
      label: saved.name || file.filename,
    });
  }
  return links;
}
