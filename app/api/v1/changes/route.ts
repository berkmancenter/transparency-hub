import { getChanges } from "@/components/lib/getChanges";
import {
  ApiError, apiError, apiJson, dateParam, enumParam, listParam, optionalParam, paginationParams,
} from "@/components/lib/publicApi";

// GET /api/v1/changes?platform=&policy=&since=&until=&order=&limit=&offset=
// platform is optional: omit it for a change feed across the whole archive
export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const pagination = paginationParams(params, 100, 500);
    const since = dateParam(params, "since");
    const until = dateParam(params, "until");
    if (since && until && since > until) throw new ApiError("since must be on or before until");

    const { total, results } = await getChanges({
      ...pagination,
      platform: optionalParam(params, "platform"),
      policies: listParam(params, "policy"),
      since,
      until,
      order: enumParam(params, "order", ["asc", "desc"] as const, "desc"),
    });

    return apiJson({ total, ...pagination, results });
  } catch (error) {
    return apiError(error, "Error fetching changes");
  }
}
