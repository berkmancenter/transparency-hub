import { Filter } from "mongodb";
import { connectToDatabase } from "./mongodb";
import { Document as PolicyDocument } from "@/components/src/types";
import { formatExtension, getWaybackUrl, safeFormats } from "./getPlatformData";
import { Pagination, endOfDay, hasFormatExpr, policyNameMap, requirePlatform, toIsoDate, toPolicyKey } from "./publicApi";

export type CaptureOptions = Pagination & {
  platform: string;
  policies?: string[];
  since?: Date;
  until?: Date;
  format?: string;
  order: "asc" | "desc";
};

export type PublicCapture = {
  id: string;
  platform: string;
  policy: string;
  policy_key: string;
  date: string;
  date_fetched: string;
  wayback_url: string | null;
  formats: Record<string, { download_url: string; original_urls: string[] }>;
};

export function toPublicCapture(doc: PolicyDocument, platformName: string, names: Record<string, string>): PublicCapture {
  // A capture with no usable formats is still listed, with formats: {} and no
  // wayback_url, instead of failing the whole page
  const formats: PublicCapture["formats"] = {};
  Object.entries(safeFormats(doc.formats)).forEach(([format, entry]) => {
    formats[format] = {
      download_url: `${doc.public_url}.${formatExtension(format, entry)}`,
      original_urls: entry.original_url ? ([] as string[]).concat(entry.original_url).filter((url) => typeof url === "string") : [],
    };
  });

  return {
    id: doc._id.toString(),
    platform: platformName,
    policy: names[doc.type] || doc.type,
    policy_key: doc.type,
    date: toIsoDate(doc.date_fetched),
    date_fetched: new Date(doc.date_fetched).toISOString(),
    wayback_url: getWaybackUrl(doc) ?? null,
    formats,
  };
}

// Capture metadata and download links for one platform, filtered and paginated
// in Mongo rather than returning the platform's whole index
export async function getCaptures(options: CaptureOptions): Promise<{ total: number; results: PublicCapture[] }> {
  const { database } = await connectToDatabase();
  const platform = await requirePlatform(database, options.platform);

  const filter: Filter<PolicyDocument> = { company_id: platform._id.toString() };
  if (options.policies?.length) filter.type = { $in: options.policies.map(toPolicyKey) };
  if (options.since || options.until) {
    filter.date_fetched = {
      ...(options.since && { $gte: options.since }),
      ...(options.until && { $lt: endOfDay(options.until) }),
    };
  }
  if (options.format) Object.assign(filter, hasFormatExpr(options.format));

  const documents = database.collection<PolicyDocument>("documents_v2");
  const [total, docs] = await Promise.all([
    documents.countDocuments(filter),
    documents
      .find(filter, { projection: { type: 1, date_fetched: 1, public_url: 1, formats: 1 } })
      .sort({ date_fetched: options.order === "asc" ? 1 : -1, _id: 1 })
      .skip(options.offset)
      .limit(options.limit)
      .toArray(),
  ]);

  const names = policyNameMap(platform.doc_urls);
  return { total, results: docs.map((doc) => toPublicCapture(doc, platform.name, names)) };
}
