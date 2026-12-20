/**
 * Turns the /api/logic/chat event stream into the reply text shown in the
 * Console Workbench. Only "delta" text is part of the answer; "status" events
 * ("Thinking", "Analyzing"…) are progress labels and are returned separately.
 */
export type SseReply = { text: string; error: string | null; model: string | null; lastStatus: string | null };

export function parseChatSse(raw: string): SseReply {
  let text = "";
  let error: string | null = null;
  let model: string | null = null;
  let lastStatus: string | null = null;
  for (const line of raw.split("\n")) {
    if (!line.startsWith("data:")) continue;
    let ev: { type?: string; text?: string; error?: string; model?: string };
    try {
      ev = JSON.parse(line.slice(5).trim());
    } catch {
      continue;
    }
    if (ev.type === "delta" && typeof ev.text === "string") text += ev.text;
    else if (ev.type === "status" && typeof ev.text === "string") lastStatus = ev.text;
    else if (ev.type === "error" && typeof ev.error === "string") error = ev.error;
    else if (ev.type === "done" && typeof ev.model === "string") model = ev.model;
  }
  return { text, error, model, lastStatus };
}
