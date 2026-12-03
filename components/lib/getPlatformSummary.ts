import { connectToDatabase } from "./mongodb";
import { DocUrlSource, Document as PolicyDocument } from "@/components/src/types";
import { PublicPlatform, toPublicPlatform } from "./getPlatformList";
import { policyNameMap, requirePlatform, toIsoDate } from "./publicApi";

export type PolicySummary = {
  name: string;
  key: string;
  tracked: boolean;      // false for archived types no longer in the platform's doc_urls
  sources: DocUrlSource[];
  capture_count: number;
  first_capture: string | null;
  last_capture: string | null;
};

export type PlatformSummary = Omit<PublicPlatform, "policies"> & {
  capture_count: number;
  first_capture: string | null;
  last_capture: string | null;
  policies: PolicySummary[];
};

// One platform's metadata plus per-policy capture statistics, computed with
// $group so the response size doesn't grow with the number of captures
export async function getPlatformSummary(platformName: string): Promise<PlatformSummary> {
  const { database } = await connectToDatabase();
  const platform = await requirePlatform(database, platformName);

  const captureStats = await database
    .collection<PolicyDocument>("documents_v2")
    .aggregate<{ _id: string; count: number; first: Date; last: Date }>([
      { $match: { company_id: platform._id.toString() } },
      { $group: { _id: "$type", count: { $sum: 1 }, first: { $min: "$date_fetched" }, last: { $max: "$date_fetched" } } },
    ])
    .toArray();

  const names = policyNameMap(platform.doc_urls);
  const base = toPublicPlatform(platform);
  const captures = new Map(captureStats.map((s) => [s._id, s]));

  // Tracked policies first (in doc_urls order), then any archived types no longer tracked
  const keys = [...base.policies.map((p) => p.key), ...captureStats.map((s) => s._id)]
    .filter((key, i, all) => all.indexOf(key) === i);

  const policies: PolicySummary[] = keys.map((key) => {
    const capture = captures.get(key);
    const ref = base.policies.find((p) => p.key === key);
    return {
      name: names[key] || key,
      key,
      tracked: Boolean(ref),
      sources: ref?.sources ?? [],
      capture_count: capture?.count ?? 0,
      first_capture: capture ? toIsoDate(capture.first) : null,
      last_capture: capture ? toIsoDate(capture.last) : null,
    };
  });

  const firsts = captureStats.map((s) => s.first.getTime());
  const lasts = captureStats.map((s) => s.last.getTime());

  return {
    name: base.name,
    url: base.url,
    metadata: base.metadata,
    capture_count: captureStats.reduce((sum, s) => sum + s.count, 0),
    first_capture: firsts.length ? toIsoDate(new Date(Math.min(...firsts))) : null,
    last_capture: lasts.length ? toIsoDate(new Date(Math.max(...lasts))) : null,
    policies,
  };
}
