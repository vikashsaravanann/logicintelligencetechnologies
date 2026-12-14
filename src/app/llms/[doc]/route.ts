import { LLMS_DOCS, buildLlmsDoc, markdownResponse, type LlmsDoc } from "@/lib/seo/llms";

export const dynamic = "force-static";
export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return LLMS_DOCS.map((d) => ({ doc: `${d}.md` }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  const name = doc.replace(/\.md$/, "") as LlmsDoc;
  if (!LLMS_DOCS.includes(name)) return new Response("Not found", { status: 404 });
  return markdownResponse(buildLlmsDoc(name));
}
