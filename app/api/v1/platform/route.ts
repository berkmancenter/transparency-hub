import { getPlatformSummary } from "@/components/lib/getPlatformSummary";
import { apiError, apiJson, requireParam } from "@/components/lib/publicApi";

// GET /api/v1/platform?name=
export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    return apiJson(await getPlatformSummary(requireParam(params, "name")));
  } catch (error) {
    return apiError(error, "Error fetching platform");
  }
}
