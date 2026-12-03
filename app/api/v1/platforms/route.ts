import { getPlatformList } from "@/components/lib/getPlatformList";
import { apiError, apiJson, listParam, optionalParam, paginationParams } from "@/components/lib/publicApi";

// GET /api/v1/platforms?q=&policy=&sns_type=&provider=&limit=&offset=
export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const pagination = paginationParams(params, 100, 500);

    const { total, results } = await getPlatformList({
      ...pagination,
      q: optionalParam(params, "q"),
      policies: listParam(params, "policy"),
      snsType: optionalParam(params, "sns_type"),
      provider: optionalParam(params, "provider"),
    });

    return apiJson({ total, ...pagination, results });
  } catch (error) {
    return apiError(error, "Error listing platforms");
  }
}
