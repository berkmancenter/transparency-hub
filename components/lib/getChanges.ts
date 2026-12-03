import { Filter, ObjectId } from "mongodb";
import { connectToDatabase } from "./mongodb";
import { Platform, PolicyChange } from "@/components/src/types";
import { Pagination, endOfDay, policyNameMap, requirePlatform, toIsoDate, toObjectIds, toPolicyKey } from "./publicApi";

export type ChangeOptions = Pagination & {
  platform?: string;     // omit for a feed across every platform
  policies?: string[];
  since?: Date;          // filters on the newer capture's date
  until?: Date;
  order: "asc" | "desc";
};

export type PublicChange = {
  id: string | null;     // pass to /api/v1/diff?id= ; null if no diff was computed for this pair
  platform: string;
  policy: string;
  policy_key: string;
  from_date: string;
  to_date: string;
  diff_url: string | null;
};

type CapturePair = { company_id: string; type: string; date_fetched: Date; prev: Date };

// The `changes` collection holds a diff for (nearly) every pair of captures of a
// policy, so listing it directly mostly yields overlapping comparisons. Instead,
// pair each capture with the one before it, paginate those pairs, and attach the
// stored diff for just the pairs on this page.
export async function getChanges(options: ChangeOptions): Promise<{ total: number; results: PublicChange[] }> {
  const { database } = await connectToDatabase();

  const base: Record<string, unknown> = {};
  if (options.platform) {
    const platform = await requirePlatform(database, options.platform);
    base.company_id = platform._id.toString();
  }
  if (options.policies?.length) base.type = { $in: options.policies.map(toPolicyKey) };

  const range: Record<string, Date> = {};
  if (options.since) range.$gte = options.since;
  if (options.until) range.$lt = endOfDay(options.until);

  // Only captures inside the date range are paired, so the window sort doesn't
  // cover the whole archive. The first capture in range per policy still needs
  // the capture just before `since`: add one anchor row per policy holding its
  // latest earlier date (a $group, which needs no sort), then drop the anchors.
  const pipeline: object[] = [{ $match: { ...base, ...(Object.keys(range).length && { date_fetched: range }) } }];
  if (options.since) {
    pipeline.push({ $unionWith: {
      coll: "documents_v2",
      pipeline: [
        { $match: { ...base, date_fetched: { $lt: options.since } } },
        { $group: { _id: { c: "$company_id", t: "$type" }, date_fetched: { $max: "$date_fetched" } } },
        { $project: { _id: 0, company_id: "$_id.c", type: "$_id.t", date_fetched: 1, anchor: { $literal: true } } },
      ],
    } });
  }

  const [{ total, page }] = await database
    .collection("documents_v2")
    .aggregate<{ total: { n: number }[] | number; page: CapturePair[] }>([
      ...pipeline,
      { $setWindowFields: {
        partitionBy: { c: "$company_id", t: "$type" },
        sortBy: { date_fetched: 1 },
        output: { prev: { $shift: { output: "$date_fetched", by: -1 } } },
      } },
      { $match: { prev: { $ne: null }, anchor: { $ne: true } } },
      { $facet: {
        total: [{ $count: "n" }],
        page: [
          { $sort: { date_fetched: options.order === "asc" ? 1 : -1, _id: 1 } },
          { $skip: options.offset },
          { $limit: options.limit },
          { $project: { _id: 0, company_id: 1, type: 1, date_fetched: 1, prev: 1 } },
        ],
      } },
      { $project: { total: { $ifNull: [{ $arrayElemAt: ["$total.n", 0] }, 0] }, page: 1 } },
    ], {
      // Without since/platform the window still sorts every capture; let large
      // sorts spill to disk instead of failing at the 100MB memory limit
      allowDiskUse: true,
      // Bound any single request's database time
      maxTimeMS: 20_000,
    })
    .toArray();

  if (page.length === 0) return { total: total as number, results: [] };

  const pairKey = (companyId: string, type: string, older: Date, newer: Date) =>
    `${companyId}|${type}|${new Date(older).getTime()}|${new Date(newer).getTime()}`;

  const companyIds = [...new Set(page.map((p) => p.company_id))];
  const [diffs, platforms] = await Promise.all([
    database
      .collection<PolicyChange>("changes")
      .find(
        { $or: page.map((p) => ({ company_id: p.company_id, type: p.type, older_date_fetched: p.prev, newer_date_fetched: p.date_fetched })) },
        { projection: { company_id: 1, type: 1, older_date_fetched: 1, newer_date_fetched: 1, public_url: 1 } },
      )
      .toArray(),
    database
      .collection<Platform>("companies")
      .find({ _id: { $in: toObjectIds(companyIds) } } as Filter<Platform>, { projection: { name: 1, doc_urls: 1 } })
      .toArray(),
  ]);

  const diffByPair = new Map(diffs.map((d) => [pairKey(d.company_id, d.type, d.older_date_fetched, d.newer_date_fetched), d]));
  const platformById = new Map(platforms.map((p) => [p._id.toString(), { name: p.name, names: policyNameMap(p.doc_urls) }]));

  return {
    total: total as number,
    results: page.map((pair) => {
      const diff = diffByPair.get(pairKey(pair.company_id, pair.type, pair.prev, pair.date_fetched));
      const platform = platformById.get(pair.company_id);
      return {
        id: diff ? (diff._id as ObjectId).toString() : null,
        platform: platform?.name ?? pair.company_id,
        policy: platform?.names[pair.type] || pair.type,
        policy_key: pair.type,
        from_date: toIsoDate(pair.prev),
        to_date: toIsoDate(pair.date_fetched),
        diff_url: diff?.public_url ?? null,
      };
    }),
  };
}
