// A small syntax highlighter for the API docs' own code samples (shell, Python,
// JavaScript and JSON), colored like VS Code's Dark+ theme. It only needs to
// handle the short, simple snippets written for these pages, not arbitrary code.
//
// Editable values are passed in as PLACEHOLDER characters, so a value inside a
// string literal is still part of that string when the surrounding text is
// colored, while the value itself keeps its own editable styling.
import type { CodeLanguage } from "./CodeBlock";

export const PLACEHOLDER = "";

export type TokenKind =
  | "keyword"   // flow and imports: import, return, for, await
  | "storage"   // declarations and constants: const, def, true, None
  | "string"
  | "number"
  | "comment"
  | "function"  // called functions and shell commands
  | "property"  // object keys, attributes and command-line flags
  | "type";     // classes and built-in objects

// Dark+ colors; each passes WCAG AA contrast on the code block background
export const TOKEN_CLASS: Record<TokenKind, string> = {
  keyword: "text-[#C586C0]",
  storage: "text-[#569CD6]",
  string: "text-[#CE9178]",
  number: "text-[#B5CEA8]",
  comment: "text-[#6A9955]",
  function: "text-[#DCDCAA]",
  property: "text-[#9CDCFE]",
  type: "text-[#4EC9B0]",
};

type Rule = {
  kind: TokenKind | null;   // null consumes the match without coloring it
  pattern: RegExp;          // must be sticky (y)
  // Extra condition on the text before the match on the same line
  when?: (lineBefore: string) => boolean;
};

const words = (list: string) => `\\b(?:${list.split(" ").join("|")})\\b`;
const sticky = (source: string, flags = "") => new RegExp(source, `y${flags}`);

const DOUBLE_QUOTED = String.raw`"(?:[^"\\\n]|\\.)*"?`;
const SINGLE_QUOTED = String.raw`'(?:[^'\\\n]|\\.)*'?`;
const NUMBER = String.raw`\b\d+(?:\.\d+)?\b`;
const CALL = String.raw`[A-Za-z_$][\w$]*(?=\s*\()`;
const AFTER_DOT = String.raw`(?<=\.)[A-Za-z_$][\w$]*`;
const IDENTIFIER = String.raw`[A-Za-z_$][\w$]*`;
// Capitalized names with a lowercase letter (URLSearchParams, Exception), so
// ALL_CAPS constants like BASE stay plain
const TYPE_NAME = String.raw`\b[A-Z][A-Za-z0-9]*[a-z][A-Za-z0-9]*\b`;

const RULES: Record<Exclude<CodeLanguage, "text">, Rule[]> = {
  shell: [
    { kind: "comment", pattern: sticky(String.raw`#[^\n]*`), when: (before) => before === "" || /\s$/.test(before) },
    { kind: "string", pattern: sticky(DOUBLE_QUOTED) },
    { kind: "string", pattern: sticky(String.raw`'[^'\n]*'?`) },
    { kind: "property", pattern: sticky(String.raw`--?[A-Za-z][\w-]*`), when: (before) => /\s$/.test(before) },
    { kind: "property", pattern: sticky(String.raw`\$(?:env:)?\w+|\$\{[^}\n]*\}`) },
    // The first word of a command, at the start of a line or after a pipe
    { kind: "function", pattern: sticky(String.raw`[A-Za-z][\w.-]*`), when: (before) => /^\s*$|\|\s*$/.test(before) },
    { kind: null, pattern: sticky(String.raw`[\w.-]+`) },
  ],
  python: [
    { kind: "comment", pattern: sticky(String.raw`#[^\n]*`) },
    { kind: "string", pattern: sticky(String.raw`[rbfu]{0,2}("""|''')[\s\S]*?(?:\1|$)`, "i") },
    { kind: "string", pattern: sticky(`[rbfu]{0,2}${DOUBLE_QUOTED}`, "i") },
    { kind: "string", pattern: sticky(`[rbfu]{0,2}${SINGLE_QUOTED}`, "i") },
    { kind: "keyword", pattern: sticky(words("import from as return for in if elif else while break continue try except finally with raise pass yield not and or is")) },
    { kind: "storage", pattern: sticky(words("def class lambda global True False None")) },
    { kind: "number", pattern: sticky(NUMBER) },
    { kind: "function", pattern: sticky(CALL) },
    { kind: "property", pattern: sticky(AFTER_DOT) },
    { kind: "type", pattern: sticky(TYPE_NAME) },
    { kind: null, pattern: sticky(IDENTIFIER) },
  ],
  javascript: [
    { kind: "comment", pattern: sticky(String.raw`\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)`) },
    { kind: "string", pattern: sticky(String.raw`\x60(?:[^\x60\\]|\\.)*\x60?`) },
    { kind: "string", pattern: sticky(DOUBLE_QUOTED) },
    { kind: "string", pattern: sticky(SINGLE_QUOTED) },
    { kind: "keyword", pattern: sticky(words("import from export default return if else for of in while break continue try catch finally throw await")) },
    { kind: "storage", pattern: sticky(words("const let var function async new class true false null undefined this typeof")) },
    { kind: "number", pattern: sticky(NUMBER) },
    { kind: "type", pattern: sticky(TYPE_NAME) },
    { kind: "function", pattern: sticky(CALL) },
    { kind: "property", pattern: sticky(AFTER_DOT) },
    { kind: null, pattern: sticky(IDENTIFIER) },
  ],
  json: [
    { kind: "property", pattern: sticky(String.raw`"(?:[^"\\\n]|\\.)*"(?=\s*:)`) },
    { kind: "string", pattern: sticky(DOUBLE_QUOTED) },
    { kind: "number", pattern: sticky(String.raw`-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?`) },
    { kind: "storage", pattern: sticky(words("true false null")) },
  ],
};

// One entry per character of `code`: the kind of token it belongs to, or null
export function highlight(code: string, language: CodeLanguage): (TokenKind | null)[] {
  const kinds: (TokenKind | null)[] = new Array(code.length).fill(null);
  if (language === "text") return kinds;
  const rules = RULES[language];

  let i = 0;
  while (i < code.length) {
    const lineStart = code.lastIndexOf("\n", i - 1) + 1;
    let matched = 0;
    for (const rule of rules) {
      if (rule.when && !rule.when(code.slice(lineStart, i))) continue;
      rule.pattern.lastIndex = i;
      const match = rule.pattern.exec(code);
      if (!match || match[0].length === 0) continue;
      matched = match[0].length;
      if (rule.kind) kinds.fill(rule.kind, i, i + matched);
      break;
    }
    i += matched || 1;
  }
  return kinds;
}
