import { getPolicyDiff } from "@/components/lib/getPolicyDiff";
import { apiError, apiJson, booleanParam, dateParam, optionalParam, requireParam } from "@/components/lib/publicApi";

// GET /api/v1/diff?id=
// GET /api/v1/diff?platform=&policy=&from=&to=   (best-fit match; latest change if no dates)
// Either form accepts include_diff=false to return only the summary counts
export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const includeDiff = booleanParam(params, "include_diff", true);
    const id = optionalParam(params, "id");

    const diff = await getPolicyDiff(id ? { id, includeDiff } : {
      platform: requireParam(params, "platform"),
      policy: requireParam(params, "policy"),
      from: dateParam(params, "from"),
      to: dateParam(params, "to"),
      includeDiff,
    });

    return apiJson(diff);
  } catch (error) {
    return apiError(error, "Error fetching diff");
  }
}
