import { connectToDatabase } from "./mongodb";
import { Document as PolicyDocument } from "@/components/src/types";
import { toIsoDate } from "./publicApi";

export type ArchiveStats = {
  platform_count: number;
  capture_count: number;
  first_capture: string | null;
  last_capture: string | null;
  policy_types: { key: string; capture_count: number; platform_count: number }[];
};

// Exact archive-wide totals (getDatabaseCounts rounds its numbers for display)
export async function getArchiveStats(): Promise<ArchiveStats> {
  const { database } = await connectToDatabase();
  const documents = database.collection<PolicyDocument>("documents_v2");

  const [platformCount, captureCount, [first], [last], byType] = await Promise.all([
    database.collection("companies").countDocuments(),
    documents.estimatedDocumentCount(),
    documents.find({}, { projection: { date_fetched: 1 } }).sort({ date_fetched: 1 }).limit(1).toArray(),
    documents.find({}, { projection: { date_fetched: 1 } }).sort({ date_fetched: -1 }).limit(1).toArray(),
    documents.aggregate<{ _id: string; captures: number; platforms: number }>([
      { $group: { _id: "$type", captures: { $sum: 1 }, companies: { $addToSet: "$company_id" } } },
      { $project: { captures: 1, platforms: { $size: "$companies" } } },
      { $sort: { platforms: -1, _id: 1 } },
    ]).toArray(),
  ]);

  return {
    platform_count: platformCount,
    capture_count: captureCount,
    first_capture: first ? toIsoDate(first.date_fetched) : null,
    last_capture: last ? toIsoDate(last.date_fetched) : null,
    policy_types: byType.map((t) => ({ key: t._id, capture_count: t.captures, platform_count: t.platforms })),
  };
}
