import { Db, Filter, ObjectId } from "mongodb";
import { connectToDatabase } from "./mongodb";
import { Platform, PolicyChange } from "@/components/src/types";
import { ApiError, policyNameMap, requirePlatform, toIsoDate, toPolicyKey } from "./publicApi";

// Shape of the diff JSON files the engine writes to GCS
type DiffFile = {
  topic_changes: Record<string, (boolean | string[])[]>;
  diff: [string, boolean, boolean][]; // [text, isAdded, isRemoved]
};

export type DiffOptions =
  | { id: string; includeDiff: boolean }
  | { id?: undefined; platform: string; policy: string; from?: Date; to?: Date; includeDiff: boolean };

export type DiffSegment = { text: string; status: "added" | "removed" | "unchanged" };

export type PolicyDiff = {
  id: string;
  platform: string;
  policy: string;
  policy_key: string;
  from_date: string;
  to_date: string;
  diff_url: string;
  words_added: number;
  words_removed: number;
  topics_added: string[];
  topics_removed: string[];
  diff?: DiffSegment[];
};

function countWords(text: string): number {
  return text.trim().split(/\s+/g).filter((word) => /[a-zA-Z0-9]/.test(word)).length;
}

// Either a change by id (from /api/v1/changes), or the stored change whose
// dates best match from/to (same best-fit rule as the comparison tool). Ties —
// and requests with only one or neither date — resolve to the narrowest pair,
// so no dates means the most recent change between consecutive captures.
async function findChange(database: Db, options: DiffOptions): Promise<{ change: PolicyChange; platform: Platform }> {
  const changes = database.collection<PolicyChange>("changes");

  if (options.id !== undefined) {
    if (!ObjectId.isValid(options.id)) throw new ApiError("Invalid id");
    const change = await changes.findOne({ _id: new ObjectId(options.id) });
    const platform = change && ObjectId.isValid(change.company_id)
      ? await database.collection<Platform>("companies").findOne({ _id: new ObjectId(change.company_id) } as Filter<Platform>)
      : null;
    if (!change || !platform) throw new ApiError(`Change not found: ${options.id}`, 404);
    return { change, platform };
  }

  const platform = await requirePlatform(database, options.platform);
  const pipeline: object[] = [{ $match: { company_id: platform._id.toString(), type: toPolicyKey(options.policy) } }];
  if (options.from || options.to) {
    pipeline.push({ $addFields: { fit: { $add: [
      options.from ? { $abs: { $subtract: ["$older_date_fetched", options.from] } } : 0,
      options.to ? { $abs: { $subtract: ["$newer_date_fetched", options.to] } } : 0,
    ] } } });
  }
  pipeline.push(
    { $sort: { ...((options.from || options.to) && { fit: 1 }), newer_date_fetched: options.from && !options.to ? 1 : -1, older_date_fetched: -1 } },
    { $limit: 1 },
  );

  const [change] = await changes.aggregate<PolicyChange>(pipeline).toArray();
  if (!change) throw new ApiError(`No changes found for ${platform.name} ${options.policy}`, 404);
  return { change, platform };
}

export async function getPolicyDiff(options: DiffOptions): Promise<PolicyDiff> {
  const { database } = await connectToDatabase();
  const { change, platform } = await findChange(database, options);
  const policyKey = change.type;

  const response = await fetch(change.public_url).catch(() => null);
  if (!response?.ok) throw new ApiError("Failed to fetch diff from storage", 502);
  // Storage answered but the stored file is broken: our error, not the network's
  const file = (await response.json().catch(() => null)) as Partial<DiffFile> | null;
  if (!file || !Array.isArray(file.diff) || !file.diff.every(Array.isArray)) {
    throw new ApiError("The stored diff file for this change is malformed", 500);
  }

  let wordsAdded = 0;
  let wordsRemoved = 0;
  const segments: DiffSegment[] = file.diff.map(([raw, isAdded, isRemoved]) => {
    const text = String(raw);
    if (isAdded) wordsAdded += countWords(text);
    if (isRemoved) wordsRemoved += countWords(text);
    return { text, status: isAdded ? "added" : isRemoved ? "removed" : "unchanged" };
  });

  const topics = file.topic_changes && typeof file.topic_changes === "object" ? file.topic_changes : {};

  return {
    id: change._id.toString(),
    platform: platform.name,
    policy: policyNameMap(platform.doc_urls)[policyKey] || policyKey,
    policy_key: policyKey,
    from_date: toIsoDate(change.older_date_fetched),
    to_date: toIsoDate(change.newer_date_fetched),
    diff_url: change.public_url,
    words_added: wordsAdded,
    words_removed: wordsRemoved,
    topics_added: Object.keys(topics).filter((topic) => topics[topic]?.[0] === true),
    topics_removed: Object.keys(topics).filter((topic) => topics[topic]?.[1] === true),
    ...(options.includeDiff && { diff: segments }),
  };
}
