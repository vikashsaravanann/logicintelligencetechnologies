import { POST as createCompletion } from "@/app/api/v1/chat/route";

export const runtime = "nodejs";
export const maxDuration = 120;
export const POST = createCompletion;
