// Pages of the API documentation, in side-nav order. `title` is the page's
// subtitle, nav label and final breadcrumb; `endpoint` is the route a page
// documents, shown beside the title in the mobile page menu.
export const API_DOCS_ROOT = "/about/researchers/api";

export const API_DOC_PAGES: readonly { title: string; href: string; endpoint?: string }[] = [
  { title: "Introduction", href: API_DOCS_ROOT },
  { title: "Conventions & Errors", href: `${API_DOCS_ROOT}/conventions` },
  { title: "Archive Stats", href: `${API_DOCS_ROOT}/stats`, endpoint: "/stats" },
  { title: "List Platforms", href: `${API_DOCS_ROOT}/platforms`, endpoint: "/platforms" },
  { title: "Platform Details", href: `${API_DOCS_ROOT}/platform`, endpoint: "/platform" },
  { title: "Captures", href: `${API_DOCS_ROOT}/captures`, endpoint: "/captures" },
  { title: "Capture Content", href: `${API_DOCS_ROOT}/content`, endpoint: "/content" },
  { title: "Change Feed", href: `${API_DOCS_ROOT}/changes`, endpoint: "/changes" },
  { title: "Diffs", href: `${API_DOCS_ROOT}/diff`, endpoint: "/diff" },
];

export const API_BASE_URL = "https://hub.transparency.berkmancenter.org/api/v1";

// Values a visitor can edit inside code samples, written as {{name}} in a
// CodeBlock's code. Edits are shared by every sample that uses the same name
// and persist while the visitor moves between API docs pages.
export const API_VARIABLES = {
  platform: { label: "Platform name", default: "Signal" },
  policy: { label: "Policy type", default: "privacy_policy" },
  policies: { label: "Comma-separated policy types", default: "privacy_policy,terms_of_service" },
  since: { label: "Start date (YYYY-MM-DD)", default: "2024-01-01" },
  until: { label: "End date (YYYY-MM-DD)", default: "2026-12-31" },
  date: { label: "Target date (YYYY-MM-DD)", default: "2025-01-01" },
  from: { label: "Older capture date (YYYY-MM-DD)", default: "2024-01-01" },
  to: { label: "Newer capture date (YYYY-MM-DD)", default: "2026-01-01" },
  limit: { label: "Page size", default: "10" },
  offset: { label: "Results to skip", default: "0" },
  order: { label: "Sort order (asc or desc)", default: "asc" },
  q: { label: "Name search words", default: "chat" },
  sns_type: { label: "Platform category", default: "ai chat" },
  provider: { label: "Provider (company)", default: "meta platforms" },
  capture_format: { label: "File format", default: "wacz" },
  content_format: { label: "Content format (txt or html)", default: "txt" },
  raw: { label: "Raw text (true or false)", default: "true" },
  change_id: { label: "Change id", default: "6a206760dfe42d7fbcaf4ff9" },
  include_diff: { label: "Include diff (true or false)", default: "false" },
} as const;

// Shell samples are written for Linux and macOS (bash/zsh) and converted for
// Windows, where they target PowerShell
export const OPERATING_SYSTEMS = [
  { id: "linux", label: "Linux" },
  { id: "windows", label: "Windows" },
  { id: "mac", label: "Mac" },
] as const;

export type OperatingSystem = (typeof OPERATING_SYSTEMS)[number]["id"];

export type ApiVariableName = keyof typeof API_VARIABLES;

export function isApiVariable(name: string): name is ApiVariableName {
  return Object.prototype.hasOwnProperty.call(API_VARIABLES, name);
}

export function defaultVariableValues(): Record<ApiVariableName, string> {
  return Object.fromEntries(
    Object.entries(API_VARIABLES).map(([name, v]) => [name, v.default])
  ) as Record<ApiVariableName, string>;
}
