'use client';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  API_VARIABLES, ApiVariableName, OPERATING_SYSTEMS, OperatingSystem, defaultVariableValues, isApiVariable,
} from "./apiDocsConfig";
import { useCodeVariables } from "./CodeVariables";
import { PLACEHOLDER, TOKEN_CLASS, TokenKind, highlight } from "./highlight";
import { useDismiss } from "./useDismiss";

// shell: written for bash/zsh with values inside double quotes, and converted
// to PowerShell for Windows; python/javascript: values inside "string" literals
export type CodeLanguage = "shell" | "python" | "javascript" | "json" | "text";

type Segment = { text: string } | { variable: ApiVariableName };
type TokenRun = { text: string; kind: TokenKind | null };
type HighlightedSegment = { runs: TokenRun[] } | { variable: ApiVariableName };

const VARIABLE_PATTERN = /\{\{(\w+)\}\}/g;

function parseLine(line: string): Segment[] {
  const segments: Segment[] = [];
  let last = 0;
  for (const match of line.matchAll(VARIABLE_PATTERN)) {
    const name = match[1];
    if (!isApiVariable(name)) continue;
    if (match.index > last) segments.push({ text: line.slice(last, match.index) });
    segments.push({ variable: name });
    last = match.index + match[0].length;
  }
  if (last < line.length) segments.push({ text: line.slice(last) });
  return segments;
}

// PowerShell aliases plain `curl` to Invoke-WebRequest, so call curl.exe, and
// continue lines with a backtick instead of a backslash
function toPowerShell(lines: Segment[][]): Segment[][] {
  return lines.map((line) => line.map((segment, i) => {
    if (!("text" in segment)) return segment;
    let text = segment.text;
    if (i === 0) text = text.replace(/^curl /, "curl.exe ");
    if (i === line.length - 1) text = text.replace(/ \\$/, " `");
    return { text };
  }));
}

// Visitors can type anything, so escape values for the string literal they
// land in; otherwise a quote or $ would break the copied command
function escapeValue(value: string, language: CodeLanguage, os: OperatingSystem): string {
  switch (language) {
    case "shell": return os === "windows" ? value.replace(/[`"$]/g, "`$&") : value.replace(/[\\"$`]/g, "\\$&");
    case "python":
    case "javascript": return value.replace(/[\\"]/g, "\\$&");
    default: return value;
  }
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Clipboard API is unavailable on insecure origins; fall back to a hidden textarea
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  }
}

function EditableValue({ name }: { name: ApiVariableName }) {
  const { values, setValue } = useCodeVariables();
  const value = values[name];
  const ref = useRef<HTMLSpanElement>(null);
  // React renders the first value only; later changes (typed here or in another
  // block using the same variable) are synced into the DOM below, so React
  // never rewrites the text under the visitor's caret
  const [initialValue] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (el && el.textContent !== value) el.textContent = value;
  }, [value]);

  return (
    <span
      ref={ref}
      role="textbox"
      aria-label={`${API_VARIABLES[name].label} (editable)`}
      title={`Edit ${API_VARIABLES[name].label.toLowerCase()}`}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck={false}
      autoCapitalize="off"
      autoCorrect="off"
      data-placeholder={name}
      onInput={(e) => setValue(name, (e.currentTarget.textContent ?? "").replace(/[\r\n]+/g, ""))}
      onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
      className="inline-block align-baseline leading-[20px] min-w-[2ch] px-[2px] -mx-[2px] rounded-[3px] bg-[#A349A440] text-[#F6D3F7] border-b border-dashed border-orchid-500 cursor-text hover:bg-[#A349A466] focus:bg-[#A349A466] focus:outline-2 focus:outline-orchid-500 empty:before:content-[attr(data-placeholder)] empty:before:text-[#FFFFFF66]"
    >
      {initialValue}
    </span>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="10" height="6" viewBox="0 0 12 7" aria-hidden="true"
      className={`transition-transform ${open ? "rotate-180" : ""}`}
    >
      <path d="M0 0h12L6 7z" fill="currentColor" />
    </svg>
  );
}

// On small screens the three-way toggle collapses into a button showing the
// current choice, which opens a short menu
function OsMenu({ title }: { title: string }) {
  const { os, setOs } = useCodeVariables();
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, container, trigger);
  const current = OPERATING_SYSTEMS.find((option) => option.id === os) ?? OPERATING_SYSTEMS[0];

  return (
    <div ref={container} className="relative sm:hidden">
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Operating system for ${title}: ${current.label}`}
        onClick={() => setOpen((value) => !value)}
        className="flex flex-row items-center gap-2 rounded-[6px] border border-[#8A8A8A] px-3 py-1.5 ASML_Text Paragraph Bold !text-[14px] !leading-[20px] cursor-pointer hover:bg-[#FFFFFF33] focus-visible:outline-2 focus-visible:outline-orchid-500"
      >
        {current.label}
        <ChevronIcon open={open} />
      </button>
      {open && (
        <ul
          id={menuId}
          className="absolute right-0 top-full mt-1 z-30 min-w-[140px] py-1 rounded-[6px] border border-[#8A8A8A] bg-[#262727] shadow-[0_6px_16px_rgba(0,0,0,0.5)]"
        >
          {OPERATING_SYSTEMS.map((option) => {
            const selected = option.id === os;
            return (
              <li key={option.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => { setOs(option.id); setOpen(false); trigger.current?.focus(); }}
                  className={`flex w-full flex-row items-center justify-between gap-3 px-3 min-h-[40px] ASML_Text Paragraph !text-[14px] text-left cursor-pointer hover:bg-[#FFFFFF1F] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-orchid-500 ${selected ? "Bold" : ""}`}
                >
                  {option.label}
                  {selected && (
                    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17Z" fill="currentColor" />
                    </svg>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function OsToggle({ title }: { title: string }) {
  const { os, setOs } = useCodeVariables();
  return (
    <div
      role="group"
      aria-label={`Operating system for ${title}`}
      className="hidden sm:flex flex-row rounded-[6px] border border-[#8A8A8A] overflow-hidden"
    >
      {OPERATING_SYSTEMS.map((option) => {
        const selected = option.id === os;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={selected}
            onClick={() => setOs(option.id)}
            className={`ASML_Text Paragraph Bold !text-[14px] !leading-[20px] px-3 py-1.5 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-orchid-500 ${selected ? "bg-[#FFFFFF] !text-text-black" : "hover:bg-[#FFFFFF33]"}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function CopyIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1Zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2Zm0 16H8V7h11v14Z" fill="currentColor" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17Z" fill="currentColor" />
    </svg>
  );
}

export default function CodeBlock({
  title,
  code,
  language = "shell",
}: {
  title: string;
  // Use {{name}} (a key of API_VARIABLES) to make a value editable
  code: string;
  language?: CodeLanguage;
}) {
  const { values, resetValues, os } = useCodeVariables();
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const isShell = language === "shell";

  const lines = useMemo(() => {
    const parsed = code.replace(/^\n+|\s+$/g, "").split("\n").map(parseLine);
    return isShell && os === "windows" ? toPowerShell(parsed) : parsed;
  }, [code, isShell, os]);
  // Color the whole sample at once (so strings and comments are recognized
  // across segments), with each editable value standing in as one placeholder
  // character, then split the colors back onto each line's text segments
  const highlighted = useMemo(() => {
    const text = lines.map((line) => line.map((s) => ("variable" in s ? PLACEHOLDER : s.text)).join("")).join("\n");
    const kinds = highlight(text, language);
    let offset = 0;
    return lines.map((line) => {
      const segments = line.map((segment): HighlightedSegment => {
        if ("variable" in segment) {
          offset += 1;
          return segment;
        }
        const runs: TokenRun[] = [];
        let start = 0;
        for (let k = 1; k <= segment.text.length; k++) {
          if (k === segment.text.length || kinds[offset + k] !== kinds[offset + start]) {
            runs.push({ text: segment.text.slice(start, k), kind: kinds[offset + start] });
            start = k;
          }
        }
        offset += segment.text.length;
        return { runs };
      });
      offset += 1; // the newline
      return segments;
    });
  }, [lines, language]);

  const variables = useMemo(() => {
    const names = new Set<ApiVariableName>();
    lines.forEach((line) => line.forEach((s) => { if ("variable" in s) names.add(s.variable); }));
    return [...names];
  }, [lines]);

  const defaults = useMemo(defaultVariableValues, []);
  const edited = variables.some((name) => values[name] !== defaults[name]);

  useEffect(() => {
    if (copyState === "idle") return;
    const timer = setTimeout(() => setCopyState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [copyState]);

  async function handleCopy() {
    const text = lines
      .map((line) => line.map((s) => ("variable" in s ? escapeValue(values[s.variable], language, os) : s.text)).join(""))
      .join("\n");
    setCopyState((await copyText(text)) ? "copied" : "failed");
  }

  const numberWidth = `${String(lines.length).length}ch`;

  return (
    // No overflow-hidden here: the mobile OS menu has to extend past the block,
    // so the scroll area below rounds its own corners instead
    <figure className="w-full min-w-0 rounded-[8px] border border-[#8A8A8A] bg-[#1A1B1B]">
      <figcaption className="flex flex-row flex-wrap items-center justify-between gap-x-4 gap-y-2 pl-6 pr-4 py-2 min-h-[56px] border-b border-[#8A8A8A]">
        <span className="ASML_Text Paragraph Bold">{title}</span>
        <div className="flex flex-row flex-wrap items-center justify-end gap-3 ml-auto">
          {isShell && <OsToggle title={title} />}
          {isShell && <OsMenu title={title} />}
          {edited && (
            <button
              type="button"
              onClick={() => resetValues(variables)}
              className="ASML_Text Paragraph !text-[14px] underline cursor-pointer hover:text-[#FFFFFFB3]"
            >
              Reset values
            </button>
          )}
          <span className={`ASML_Text Paragraph !text-[14px] ${copyState === "idle" ? "sr-only" : ""}`} aria-live="polite">
            {copyState === "copied" ? "Copied" : copyState === "failed" ? "Copy failed" : ""}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            aria-label={`Copy code: ${title}`}
            title="Copy code"
            className="p-2 rounded-[4px] text-white cursor-pointer hover:bg-[#FFFFFF33] focus-visible:outline-2 focus-visible:outline-white"
          >
            {copyState === "copied" ? <CheckIcon /> : <CopyIcon />}
          </button>
        </div>
      </figcaption>
      <div className="overflow-x-auto code-scrollbar rounded-b-[8px]">
        <pre className="ASML_Code text-[16px] leading-[24px] text-white px-6 py-5 w-max min-w-full" translate="no">
          <code>
            {highlighted.map((line, i) => (
              <span key={i} className="flex flex-row">
                <span
                  aria-hidden="true"
                  className="select-none text-right text-[#FFFFFFB3] mr-[1ch] shrink-0"
                  style={{ width: numberWidth }}
                >
                  {i + 1}
                </span>
                <span className="whitespace-pre">
                  {line.length === 0 ? " " : line.map((segment, j) =>
                    "variable" in segment
                      ? <EditableValue key={j} name={segment.variable} />
                      : segment.runs.map((run, r) => (
                        <span key={`${j}-${r}`} className={run.kind ? TOKEN_CLASS[run.kind] : undefined}>{run.text}</span>
                      ))
                  )}
                </span>
              </span>
            ))}
          </code>
        </pre>
      </div>
    </figure>
  );
}
