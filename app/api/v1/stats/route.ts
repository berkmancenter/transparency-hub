import { getArchiveStats } from "@/components/lib/getArchiveStats";
import { apiError, apiJson } from "@/components/lib/publicApi";

// GET /api/v1/stats
export async function GET() {
  try {
    return apiJson(await getArchiveStats());
  } catch (error) {
    return apiError(error, "Error fetching archive stats");
  }
}
