import { GET as getModels, OPTIONS as options } from "@/app/api/v1/models/route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const GET = getModels;
export const OPTIONS = options;
