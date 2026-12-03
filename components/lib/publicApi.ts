// Shared helpers for the public /api/v1 routes: parameter parsing, response
// envelopes, and the name/date conventions every public endpoint follows.
import { Db, ObjectId } from "mongodb";
import { Platform } from "@/components/src/types";

const CACHE_CONTROL = "public, s-maxage=300, stale-while-revalidate=600";
// Client errors are cached briefly so a repeated bad request doesn't reach the
// database each time; server errors are never cached
const CLIENT_ERROR_CACHE_CONTROL = "public, s-maxage=60";

// nosniff stops browsers from rendering a response as HTML, since error
// messages echo parameters and raw content can be a captured web page
const BASE_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "X-Content-Type-Options": "nosniff",
};

// Thrown for bad input; routes turn it into a response with this status
export class ApiError extends Error {
  constructor(message: string, public status: number = 400) {
    super(message);
  }
}

export function apiJson(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...BASE_HEADERS, "Content-Type": "application/json", "Cache-Control": CACHE_CONTROL },
  });
}

export function apiText(body: string): Response {
  return new Response(body, {
    status: 200,
    headers: { ...BASE_HEADERS, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": CACHE_CONTROL },
  });
}

export function apiError(error: unknown, context: string): Response {
  const status = error instanceof ApiError ? error.status : 500;
  if (status >= 500) console.error(`${context}:`, error);
  const message = error instanceof ApiError ? error.message : context;
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      ...BASE_HEADERS,
      "Content-Type": "application/json",
      "Cache-Control": status < 500 ? CLIENT_ERROR_CACHE_CONTROL : "no-store",
    },
  });
}

// ---------- Parameter parsing ----------

export function requireParam(params: URLSearchParams, name: string): string {
  const value = params.get(name)?.trim();
  if (!value) throw new ApiError(`Missing required parameter: ${name}`);
  return value;
}

export function optionalParam(params: URLSearchParams, name: string): string | undefined {
  return params.get(name)?.trim() || undefined;
}

// Comma-separated list, e.g. ?policy=privacy_policy,terms_of_service
export function listParam(params: URLSearchParams, name: string): string[] {
  return (params.get(name) || "").split(",").map((v) => v.trim()).filter(Boolean);
}

export function booleanParam(params: URLSearchParams, name: string, fallback: boolean): boolean {
  const value = params.get(name)?.trim().toLowerCase();
  if (!value) return fallback;
  if (["true", "1", "yes"].includes(value)) return true;
  if (["false", "0", "no"].includes(value)) return false;
  throw new ApiError(`Parameter ${name} must be true or false`);
}

export function enumParam<T extends string>(params: URLSearchParams, name: string, allowed: readonly T[], fallback: T): T {
  const value = params.get(name)?.trim().toLowerCase();
  if (!value) return fallback;
  if (!(allowed as readonly string[]).includes(value)) {
    throw new ApiError(`Parameter ${name} must be one of: ${allowed.join(", ")}`);
  }
  return value as T;
}

export type Pagination = { limit: number; offset: number };

export function paginationParams(params: URLSearchParams, defaultLimit = 50, maxLimit = 500): Pagination {
  const parse = (name: string, fallback: number) => {
    const raw = params.get(name);
    if (raw === null || raw === "") return fallback;
    const value = Number(raw);
    if (!Number.isInteger(value) || value < 0) throw new ApiError(`Parameter ${name} must be a non-negative integer`);
    return value;
  };
  const limit = parse("limit", defaultLimit);
  if (limit < 1 || limit > maxLimit) throw new ApiError(`Parameter limit must be between 1 and ${maxLimit}`);
  return { limit, offset: parse("offset", 0) };
}

// ---------- Dates ----------
// The public API speaks ISO dates (YYYY-MM-DD), interpreted as UTC days.

export function dateParam(params: URLSearchParams, name: string): Date | undefined {
  const raw = params.get(name)?.trim();
  if (!raw) return undefined;
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const date = match ? new Date(Date.UTC(+match[1], +match[2] - 1, +match[3])) : null;
  // Round-trip check rejects impossible dates like 2024-02-31
  if (!date || toIsoDate(date) !== raw) throw new ApiError(`Parameter ${name} must be a date in YYYY-MM-DD format`);
  return date;
}

// Exclusive upper bound so `until` includes the whole named day
export function endOfDay(date: Date): Date {
  return new Date(date.getTime() + 24 * 60 * 60 * 1000);
}

export function toIsoDate(date: Date): string {
  return new Date(date).toISOString().slice(0, 10);
}

// ---------- Platforms and policy names ----------

// Policies are stored as slugs (privacy_policy) but displayed by the keys of a
// platform's doc_urls (Privacy Policy). Accept either form from callers.
// Must match how documents_v2.type is written: lowercase, each run of
// whitespace becomes "_", and everything else (hyphens included) is kept, so
// "Anti-Spam Policy" is stored as "anti-spam_policy".
export function toPolicyKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, "_");
}

// A case-insensitive pattern matching every display name whose toPolicyKey is
// `key`, for queries on doc_urls keys (MongoDB can't apply the replace itself).
// Each "_" in the key may come from a literal underscore or a run of whitespace.
export function policyDisplayNamePattern(key: string): string {
  return `^${key.split("_").map(escapeRegex).join("(?:_|\\s+)")}$`;
}

export function policyNameMap(docUrls: Platform["doc_urls"] | undefined): Record<string, string> {
  const map: Record<string, string> = {};
  Object.keys(docUrls || {}).forEach((displayName) => {
    map[toPolicyKey(displayName)] = displayName;
  });
  return map;
}

export function escapeRegex(text: string): string {
  return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
}

// Case-insensitive exact match on the platform name
export async function findPlatform(database: Db, name: string): Promise<Platform | null> {
  return database
    .collection<Platform>("companies")
    .findOne({ name }, { collation: { locale: "en", strength: 2 } });
}

export async function requirePlatform(database: Db, name: string): Promise<Platform> {
  const platform = await findPlatform(database, name);
  if (!platform) throw new ApiError(`Platform not found: ${name}`, 404);
  return platform;
}

export function toObjectIds(ids: string[]): ObjectId[] {
  return ids.filter((id) => ObjectId.isValid(id)).map((id) => new ObjectId(id));
}

// A capture's formats object is keyed by format name (some contain dots, e.g.
// "warc.json", so dot-notation queries can't reach them). Match on key or extension.
export function hasFormatExpr(format: string) {
  return {
    $expr: {
      $gt: [{
        $size: {
          $filter: {
            // Missing or non-object formats count as having no formats
            input: { $objectToArray: { $cond: [{ $eq: [{ $type: "$formats" }, "object"] }, "$formats", {}] } },
            cond: { $or: [{ $eq: ["$$this.k", format] }, { $eq: ["$$this.v.extension", format] }] },
          },
        },
      }, 0],
    },
  };
}

export function formatParam(params: URLSearchParams, name = "format"): string | undefined {
  const value = optionalParam(params, name)?.toLowerCase();
  if (value && !/^[a-z0-9.]{1,16}$/.test(value)) throw new ApiError(`Invalid ${name}`);
  return value;
}
