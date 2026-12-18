import { POST as createCompletion } from "@/app/api/v1/chat/route";
import { apiCorsOptions, withApiCors } from "@/lib/logic/api-cors";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request) {
  return withApiCors(request, await createCompletion(request), ["POST"]);
}

export function OPTIONS(request: Request) {
  return apiCorsOptions(request, ["POST"]);
}
