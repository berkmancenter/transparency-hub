import { connectToDatabase } from "./mongodb";
import { Document as PolicyDocument } from "@/components/src/types";
import { PublicCapture, toPublicCapture } from "./getCaptures";
import { ApiError, hasFormatExpr, policyNameMap, requirePlatform, toPolicyKey } from "./publicApi";

export const CONTENT_FORMATS = ["txt", "html"] as const;
export type ContentFormat = (typeof CONTENT_FORMATS)[number];

export type CaptureContentOptions = {
  platform: string;
  policy: string;
  date?: Date;          // closest capture to this date; latest when omitted
  format: ContentFormat;
};

export type CaptureContent = {
  capture: PublicCapture;
  format: ContentFormat;
  content: string;
};

// The text of one policy capture: the closest capture to `date` that has the
// requested format, fetched from GCS
export async function getCaptureContent(options: CaptureContentOptions): Promise<CaptureContent> {
  const { database } = await connectToDatabase();
  const platform = await requirePlatform(database, options.platform);
  const policyKey = toPolicyKey(options.policy);

  const target = options.date ?? new Date();
  const [doc] = await database
    .collection("documents_v2")
    .aggregate<PolicyDocument>([
      { $match: { company_id: platform._id.toString(), type: policyKey, ...hasFormatExpr(options.format) } },
      { $addFields: { dateDiff: { $abs: { $subtract: ["$date_fetched", target] } } } },
      { $sort: { dateDiff: 1, date_fetched: -1 } },
      { $limit: 1 },
      { $project: { dateDiff: 0 } },
    ])
    .toArray();

  if (!doc) throw new ApiError(`No ${options.format} capture found for ${platform.name} ${options.policy}`, 404);

  const capture = toPublicCapture(doc, platform.name, policyNameMap(platform.doc_urls));
  // download_url ends in the file's extension, so match on that as well as the key
  const file = Object.entries(capture.formats)
    .find(([key, { download_url }]) => key === options.format || download_url.endsWith(`.${options.format}`))?.[1];
  if (!file) throw new ApiError(`No ${options.format} capture found`, 404);

  const response = await fetch(file.download_url).catch(() => null);
  if (!response?.ok) throw new ApiError("Failed to fetch capture content from storage", 502);

  return { capture, format: options.format, content: await response.text() };
}
