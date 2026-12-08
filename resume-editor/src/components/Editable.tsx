import { useEffect, useRef } from "react";
import type { TextPart } from "../types";

type EditableProps = {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  ariaLabel: string;
  placeholder?: string;
  spellCheck?: boolean;
};

export function Editable({ value, onChange, className, ariaLabel, placeholder, spellCheck = false }: EditableProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || document.activeElement === el) return;
    if (el.textContent !== value) el.textContent = value;
  }, [value]);

  return (
    <span
      ref={(el) => {
        ref.current = el;
        if (el && el.dataset.ready !== "1") {
          el.textContent = value;
          el.dataset.ready = "1";
        }
      }}
      className={`edit ${className ?? ""}`}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-label={ariaLabel}
      spellCheck={spellCheck}
      data-placeholder={placeholder}
      onPaste={(event) => {
        event.preventDefault();
        const text = event.clipboardData.getData("text/plain").replace(/\r?\n/g, " ");
        document.execCommand("insertText", false, text);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.preventDefault();
      }}
      onInput={(event) => onChange(event.currentTarget.textContent ?? "")}
    />
  );
}

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function partsToHtml(parts: TextPart[]) {
  return parts.map((part) => (part.italic ? `<em>${escapeHtml(part.text)}</em>` : escapeHtml(part.text))).join("");
}

export function htmlToParts(root: HTMLElement): TextPart[] {
  const parts: TextPart[] = [];
  const push = (text: string, italic: boolean) => {
    if (!text) return;
    const prev = parts[parts.length - 1];
    if (prev && !!prev.italic === italic) prev.text += text;
    else parts.push(italic ? { text, italic: true } : { text });
  };
  const walk = (node: Node, italic: boolean) => {
    if (node.nodeType === Node.TEXT_NODE) {
      push(node.textContent ?? "", italic);
      return;
    }
    if (!(node instanceof HTMLElement)) return;
    if (node.tagName === "BR") {
      push(" ", italic);
      return;
    }
    const style = node.style.fontStyle;
    const next = italic || node.tagName === "EM" || node.tagName === "I" || style === "italic";
    node.childNodes.forEach((child) => walk(child, next));
  };
  root.childNodes.forEach((child) => walk(child, false));
  return parts.length ? parts : [{ text: "" }];
}

function sameParts(a: TextPart[], b: TextPart[]) {
  return a.length === b.length && a.every((part, i) => part.text === b[i].text && !!part.italic === !!b[i].italic);
}

type RichProps = {
  parts: TextPart[];
  onChange: (parts: TextPart[]) => void;
  ariaLabel: string;
  placeholder?: string;
};

export function RichEditable({ parts, onChange, ariaLabel, placeholder }: RichProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || document.activeElement === el) return;
    if (!sameParts(htmlToParts(el), parts)) el.innerHTML = partsToHtml(parts);
  }, [parts]);

  return (
    <span
      ref={(el) => {
        ref.current = el;
        if (el && el.dataset.ready !== "1") {
          el.innerHTML = partsToHtml(parts);
          el.dataset.ready = "1";
        }
      }}
      className="edit"
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-label={ariaLabel}
      spellCheck
      data-placeholder={placeholder}
      onPaste={(event) => {
        event.preventDefault();
        const text = event.clipboardData.getData("text/plain").replace(/\r?\n/g, " ");
        document.execCommand("insertText", false, text);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.preventDefault();
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "i") {
          event.preventDefault();
          document.execCommand("italic");
        }
      }}
      onInput={(event) => onChange(htmlToParts(event.currentTarget))}
    />
  );
}
