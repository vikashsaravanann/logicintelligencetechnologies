/**
 * Earlier attachments in a conversation, replayed on follow-up messages so
 * "explain the PDF I sent in more detail" still sees the file.
 * Pure: no storage or database access.
 */

export type StoredAttachment = { name?: string; kind?: string; excerpt?: string; text?: string; path?: string; size?: number };
export type HistoryRow = { role: "user" | "assistant"; content: string; attachments?: StoredAttachment[] | null };

/** Characters of text replayed for the newest file turn and for older ones. */
export const REPLAY_CHARS = { latest: 20_000, older: 4_000 } as const;
/** Kept images (and scanned PDF pages) re-sent with the follow-up, newest turn only. */
export const REPLAY_MAX_IMAGES = 3;

export type Replay = {
  turns: { role: "user" | "assistant"; content: string }[];
  /** Storage paths of images from the most recent turn that had them. */
  imagePaths: string[];
};

export function buildAttachmentReplay(rows: readonly HistoryRow[]): Replay {
  const latestFileIdx = rows.reduce((acc, r, i) => (r.attachments?.length ? i : acc), -1);
  const latestImageIdx = rows.reduce((acc, r, i) => (r.attachments?.some((a) => a.path && (a.kind === "image" || a.kind === "pdf")) ? i : acc), -1);

  const turns = rows.map((r, i) => {
    const files = r.attachments ?? [];
    if (!files.length) return { role: r.role, content: r.content };
    const limit = i === latestFileIdx ? REPLAY_CHARS.latest : REPLAY_CHARS.older;
    const blocks = files
      .map((a) => {
        if (!a.name) return "";
        const body = a.excerpt ?? a.text;
        if (body) return `--- ${a.name} ---\n${body.slice(0, limit)}`;
        if (a.kind === "image") return `--- ${a.name} --- (image${i === latestImageIdx && a.path ? ", re-attached below" : ", described in the earlier reply"})`;
        return `--- ${a.name} --- (${a.kind ?? "file"}${i === latestImageIdx && a.path ? ", pages re-attached below" : ""})`;
      })
      .filter(Boolean);
    return blocks.length ? { role: r.role, content: `${r.content}\n\n[Previously attached files]\n${blocks.join("\n\n")}` } : { role: r.role, content: r.content };
  });

  const imagePaths =
    latestImageIdx >= 0
      ? (rows[latestImageIdx].attachments ?? [])
          .filter((a) => a.path && (a.kind === "image" || a.kind === "pdf"))
          .map((a) => a.path as string)
          .slice(0, REPLAY_MAX_IMAGES)
      : [];
  return { turns, imagePaths };
}
