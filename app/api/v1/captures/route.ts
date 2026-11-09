import { getCaptures } from "@/components/lib/getCaptures";
import {
  ApiError, apiError, apiJson, dateParam, enumParam, formatParam, listParam, paginationParams, requireParam,
} from "@/components/lib/publicApi";

// GET /api/v1/captures?platform=&policy=&since=&until=&format=&order=&limit=&offset=
export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const pagination = paginationParams(params, 100, 500);
    const since = dateParam(params, "since");
    const until = dateParam(params, "until");
    if (since && until && since > until) throw new ApiError("since must be on or before until");

    const { total, results } = await getCaptures({
      ...pagination,
      platform: requireParam(params, "platform"),
      policies: listParam(params, "policy"),
      since,
      until,
      format: formatParam(params),
      order: enumParam(params, "order", ["asc", "desc"] as const, "desc"),
    });

    return apiJson({ total, ...pagination, results });
  } catch (error) {
    return apiError(error, "Error fetching captures");
  }
}
