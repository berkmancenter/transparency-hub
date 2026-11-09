import { CONTENT_FORMATS, getCaptureContent } from "@/components/lib/getCaptureContent";
import {
  apiError, apiJson, apiText, booleanParam, dateParam, enumParam, requireParam,
} from "@/components/lib/publicApi";

// GET /api/v1/content?platform=&policy=&date=&format=txt|html&raw=
export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;

    const result = await getCaptureContent({
      platform: requireParam(params, "platform"),
      policy: requireParam(params, "policy"),
      date: dateParam(params, "date"),
      format: enumParam(params, "format", CONTENT_FORMATS, "txt"),
    });

    // raw=true returns just the document body, for piping into other tools
    return booleanParam(params, "raw", false) ? apiText(result.content) : apiJson(result);
  } catch (error) {
    return apiError(error, "Error fetching capture content");
  }
}
