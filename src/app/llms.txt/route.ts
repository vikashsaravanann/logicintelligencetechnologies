import { buildLlmsIndex, markdownResponse } from "@/lib/seo/llms";

export const dynamic = "force-static";
export const revalidate = 3600;

export function GET() {
  return markdownResponse(buildLlmsIndex(), "text/plain");
}
