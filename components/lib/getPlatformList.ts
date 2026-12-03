import { Filter } from "mongodb";
import { connectToDatabase } from "./mongodb";
import { DocUrlSource, Platform } from "@/components/src/types";
import { Pagination, escapeRegex, policyDisplayNamePattern, toPolicyKey } from "./publicApi";

export type PlatformListOptions = Pagination & {
  q?: string;            // words that must all appear in the platform name
  policies?: string[];   // platform must track every listed policy type
  snsType?: string;
  provider?: string;
};

export type PublicPolicyRef = { name: string; key: string; sources: DocUrlSource[] };

export type PublicPlatform = {
  name: string;
  url: string;
  metadata: Platform["metadata"] | null;
  policies: PublicPolicyRef[];
};

// Normalize every stored doc_urls shape to a list of named sources
function toSources(name: string, value: Platform["doc_urls"][string] | DocUrlSource): DocUrlSource[] {
  if (!value) return [];
  if (typeof value === "string") return [{ name, urls: [value] }];
  const items: (string | DocUrlSource)[] = Array.isArray(value) ? value : [value];
  const urls = items.filter((v): v is string => typeof v === "string");
  const sources = items.filter((v): v is DocUrlSource => typeof v === "object" && v !== null);
  return [
    ...(urls.length ? [{ name, urls }] : []),
    ...sources.map((source) => ({ name: source.name ?? name, urls: ([] as string[]).concat(source.urls ?? []) })),
  ];
}

export function toPolicyRefs(docUrls: Platform["doc_urls"] | undefined): PublicPolicyRef[] {
  return Object.entries(docUrls || {}).map(([name, value]) => ({
    name,
    key: toPolicyKey(name),
    sources: toSources(name, value),
  }));
}

export function toPublicPlatform(platform: Platform): PublicPlatform {
  return {
    name: platform.name,
    url: platform.url,
    metadata: platform.metadata ?? null,
    policies: toPolicyRefs(platform.doc_urls),
  };
}

export async function getPlatformList(options: PlatformListOptions): Promise<{ total: number; results: PublicPlatform[] }> {
  const { database } = await connectToDatabase();

  const clauses: Filter<Platform>[] = [];

  if (options.q) {
    options.q.split(/\s+/).filter(Boolean).forEach((word) => {
      clauses.push({ name: { $regex: escapeRegex(word), $options: "i" } });
    });
  }

  // doc_urls keys are display names ("Privacy Policy"); match any key whose slug
  // equals the requested policy's, so callers can pass either form
  options.policies?.forEach((policy) => {
    clauses.push({
      $expr: {
        $anyElementTrue: [{
          $map: {
            input: { $objectToArray: { $ifNull: ["$doc_urls", {}] } },
            in: { $regexMatch: { input: "$$this.k", regex: policyDisplayNamePattern(toPolicyKey(policy)), options: "i" } },
          },
        }],
      },
    });
  });

  if (options.snsType) clauses.push({ "metadata.sns_type": { $regex: `^${escapeRegex(options.snsType)}$`, $options: "i" } });
  if (options.provider) clauses.push({ "metadata.provider": { $regex: `^${escapeRegex(options.provider)}$`, $options: "i" } });

  const filter: Filter<Platform> = clauses.length ? { $and: clauses } : {};
  const companies = database.collection<Platform>("companies");

  const [total, platforms] = await Promise.all([
    companies.countDocuments(filter),
    companies
      .find(filter, { projection: { name: 1, url: 1, metadata: 1, doc_urls: 1 } })
      .sort({ name: 1 })
      .skip(options.offset)
      .limit(options.limit)
      .toArray(),
  ]);

  return { total, results: platforms.map(toPublicPlatform) };
}
