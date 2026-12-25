import { toast } from "sonner";

/**
 * Sends a change to the server. When it was not saved the person sees why, and the answer is false: the screen then goes
 * back to what it showed before. Without this, a key or a shared link could look switched off and still work.
 */
export async function sendChange(url: string, method: "POST" | "PATCH" | "PUT" | "DELETE", body?: unknown): Promise<boolean> {
  try {
    const res = await fetch(url, body === undefined ? { method } : { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (res.ok) return true;
    const answer = (await res.json().catch(() => null)) as { error?: unknown } | null;
    toast.error(typeof answer?.error === "string" ? answer.error : "This could not be saved. Please try again.");
  } catch {
    toast.error("There is no connection. Nothing was changed. Please try again.");
  }
  return false;
}
