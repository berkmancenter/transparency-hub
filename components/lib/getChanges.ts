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

  // Date filter applies after pairing so the first change in range still
  // compares against the capture just before `since`
  const range: Record<string, Date> = {};
  if (options.since) range.$gte = options.since;
  if (options.until) range.$lt = endOfDay(options.until);

  const [{ total, page }] = await database
    .collection("documents_v2")
    .aggregate<{ total: { n: number }[] | number; page: CapturePair[] }>([
      { $match: base },
      { $setWindowFields: {
        partitionBy: { c: "$company_id", t: "$type" },
        sortBy: { date_fetched: 1 },
        output: { prev: { $shift: { output: "$date_fetched", by: -1 } } },
      } },
      { $match: { prev: { $ne: null }, ...(Object.keys(range).length && { date_fetched: range }) } },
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
    ])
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
