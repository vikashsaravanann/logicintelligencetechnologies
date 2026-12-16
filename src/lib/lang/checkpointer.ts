/**
 * Production LangGraph CheckpointSaver backed by Supabase PostgreSQL
 * (`public.logic_checkpoints` & `public.logic_checkpoint_writes`).
 *
 * Replaces `InMemorySaver` so multi-step graphs and Human-in-the-Loop (HITL)
 * interrupts survive serverless cold starts and horizontal scaling.
 */

import type { RunnableConfig } from "@langchain/core/runnables";
import {
  BaseCheckpointSaver,
  WRITES_IDX_MAP,
  compareWritesSortKeys,
  writesSortKey,
  type ChannelVersions,
  type Checkpoint,
  type CheckpointListOptions,
  type CheckpointMetadata,
  type CheckpointPendingWrite,
  type CheckpointTuple,
  type PendingWrite,
} from "@langchain/langgraph-checkpoint";

type SerializedBlob = {
  __lgType: string;
  b64: string;
};

export type StoredCheckpointRow = {
  thread_id: string;
  checkpoint_ns: string;
  checkpoint_id: string;
  parent_checkpoint_id: string | null;
  user_id: string;
  checkpoint_json: SerializedBlob;
  metadata_json: SerializedBlob;
  created_at?: string;
};

export type StoredWriteRow = {
  thread_id: string;
  checkpoint_ns: string;
  checkpoint_id: string;
  task_id: string;
  idx: number;
  task_path: string;
  channel: string;
  value_json: SerializedBlob;
  user_id: string;
};

export interface CheckpointStorageBackend {
  getCheckpoint(params: { threadId: string; ns: string; checkpointId?: string }): Promise<StoredCheckpointRow | null>;
  listCheckpoints(params: { threadId: string; ns?: string; beforeId?: string; limit: number }): Promise<StoredCheckpointRow[]>;
  upsertCheckpoint(row: StoredCheckpointRow): Promise<void>;
  getWrites(params: { threadId: string; ns: string; checkpointId: string }): Promise<StoredWriteRow[]>;
  upsertWrites(rows: StoredWriteRow[]): Promise<void>;
  deleteThread(threadId: string, userId?: string): Promise<void>;
}

function isMissingTableError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return err.code === "42P01" || err.code === "PGRST205" || /logic_checkpoint/i.test(err.message ?? "");
}

function createSupabaseCheckpointBackend(): CheckpointStorageBackend {
  return {
    async getCheckpoint({ threadId, ns, checkpointId }) {
      const { supabaseAdmin } = await import("@/lib/supabase/admin");
      let query = supabaseAdmin
        .from("logic_checkpoints")
        .select("thread_id, checkpoint_ns, checkpoint_id, parent_checkpoint_id, user_id, checkpoint_json, metadata_json, created_at")
        .eq("thread_id", threadId)
        .eq("checkpoint_ns", ns);
      if (checkpointId) {
        query = query.eq("checkpoint_id", checkpointId);
      } else {
        query = query.order("created_at", { ascending: false }).order("checkpoint_id", { ascending: false }).limit(1);
      }
      const { data, error } = await query;
      if (error) {
        if (!isMissingTableError(error)) console.warn("[langgraph-ckpt] getCheckpoint error:", error.message);
        return null;
      }
      return (data?.[0] as StoredCheckpointRow | undefined) ?? null;
    },

    async listCheckpoints({ threadId, ns, beforeId, limit }) {
      const { supabaseAdmin } = await import("@/lib/supabase/admin");
      let query = supabaseAdmin
        .from("logic_checkpoints")
        .select("thread_id, checkpoint_ns, checkpoint_id, parent_checkpoint_id, user_id, checkpoint_json, metadata_json, created_at")
        .eq("thread_id", threadId)
        .order("created_at", { ascending: false })
        .order("checkpoint_id", { ascending: false })
        .limit(limit);
      if (ns !== undefined) query = query.eq("checkpoint_ns", ns);
      if (beforeId) query = query.lt("checkpoint_id", beforeId);
      const { data, error } = await query;
      if (error) {
        if (!isMissingTableError(error)) console.warn("[langgraph-ckpt] listCheckpoints error:", error.message);
        return [];
      }
      return (data as StoredCheckpointRow[]) ?? [];
    },

    async upsertCheckpoint(row) {
      const { supabaseAdmin } = await import("@/lib/supabase/admin");
      const { error } = await supabaseAdmin
        .from("logic_checkpoints")
        .upsert(row, { onConflict: "thread_id,checkpoint_ns,checkpoint_id" });
      if (error && !isMissingTableError(error)) {
        console.warn("[langgraph-ckpt] upsertCheckpoint error:", error.message);
      }
    },

    async getWrites({ threadId, ns, checkpointId }) {
      const { supabaseAdmin } = await import("@/lib/supabase/admin");
      const { data, error } = await supabaseAdmin
        .from("logic_checkpoint_writes")
        .select("thread_id, checkpoint_ns, checkpoint_id, task_id, idx, task_path, channel, value_json, user_id")
        .eq("thread_id", threadId)
        .eq("checkpoint_ns", ns)
        .eq("checkpoint_id", checkpointId);
      if (error) {
        if (!isMissingTableError(error)) console.warn("[langgraph-ckpt] getWrites error:", error.message);
        return [];
      }
      return (data as StoredWriteRow[]) ?? [];
    },

    async upsertWrites(rows) {
      if (!rows.length) return;
      const { supabaseAdmin } = await import("@/lib/supabase/admin");
      const { error } = await supabaseAdmin
        .from("logic_checkpoint_writes")
        .upsert(rows, { onConflict: "thread_id,checkpoint_ns,checkpoint_id,task_id,idx" });
      if (error && !isMissingTableError(error)) {
        console.warn("[langgraph-ckpt] upsertWrites error:", error.message);
      }
    },

    async deleteThread(threadId, userId) {
      const { supabaseAdmin } = await import("@/lib/supabase/admin");
      let writesQ = supabaseAdmin.from("logic_checkpoint_writes").delete().eq("thread_id", threadId);
      let ckptQ = supabaseAdmin.from("logic_checkpoints").delete().eq("thread_id", threadId);
      if (userId) {
        writesQ = writesQ.eq("user_id", userId);
        ckptQ = ckptQ.eq("user_id", userId);
      }
      await Promise.all([writesQ, ckptQ]);
    },
  };
}

/** Deterministic in-memory backend strictly for isolated unit tests & CI smoke checks. */
export function createTestCheckpointBackend(): CheckpointStorageBackend {
  const checkpoints = new Map<string, StoredCheckpointRow>();
  const writes = new Map<string, StoredWriteRow>();

  return {
    async getCheckpoint({ threadId, ns, checkpointId }) {
      if (checkpointId) return checkpoints.get(`${threadId}:${ns}:${checkpointId}`) ?? null;
      const matches = [...checkpoints.values()]
        .filter((r) => r.thread_id === threadId && r.checkpoint_ns === ns)
        .sort((a, b) => b.checkpoint_id.localeCompare(a.checkpoint_id));
      return matches[0] ?? null;
    },
    async listCheckpoints({ threadId, ns, beforeId, limit }) {
      return [...checkpoints.values()]
        .filter((r) => r.thread_id === threadId && (ns === undefined || r.checkpoint_ns === ns) && (!beforeId || r.checkpoint_id < beforeId))
        .sort((a, b) => b.checkpoint_id.localeCompare(a.checkpoint_id))
        .slice(0, limit);
    },
    async upsertCheckpoint(row) {
      checkpoints.set(`${row.thread_id}:${row.checkpoint_ns}:${row.checkpoint_id}`, {
        ...row,
        created_at: row.created_at ?? new Date().toISOString(),
      });
    },
    async getWrites({ threadId, ns, checkpointId }) {
      return [...writes.values()].filter(
        (w) => w.thread_id === threadId && w.checkpoint_ns === ns && w.checkpoint_id === checkpointId,
      );
    },
    async upsertWrites(rows) {
      for (const w of rows) writes.set(`${w.thread_id}:${w.checkpoint_ns}:${w.checkpoint_id}:${w.task_id}:${w.idx}`, w);
    },
    async deleteThread(threadId, userId) {
      for (const [k, v] of checkpoints.entries()) {
        if (v.thread_id === threadId && (!userId || v.user_id === userId)) checkpoints.delete(k);
      }
      for (const [k, v] of writes.entries()) {
        if (v.thread_id === threadId && (!userId || v.user_id === userId)) writes.delete(k);
      }
    },
  };
}

export class SupabaseCheckpointSaver extends BaseCheckpointSaver {
  private readonly userId: string;
  private readonly backend: CheckpointStorageBackend;

  constructor(opts: { userId: string; backend?: CheckpointStorageBackend }) {
    super();
    this.userId = opts.userId;
    this.backend = opts.backend ?? createSupabaseCheckpointBackend();
  }

  private async encode(value: unknown): Promise<SerializedBlob> {
    const [type, bytes] = await this.serde.dumpsTyped(value);
    return { __lgType: type, b64: Buffer.from(bytes).toString("base64") };
  }

  private async decode<T>(blob: SerializedBlob): Promise<T> {
    return (await this.serde.loadsTyped(blob.__lgType, Buffer.from(blob.b64, "base64"))) as T;
  }

  private async hydrateTuple(row: StoredCheckpointRow): Promise<CheckpointTuple> {
    const [checkpoint, metadata, rawWrites] = await Promise.all([
      this.decode<Checkpoint>(row.checkpoint_json),
      this.decode<CheckpointMetadata>(row.metadata_json),
      this.backend.getWrites({ threadId: row.thread_id, ns: row.checkpoint_ns, checkpointId: row.checkpoint_id }),
    ]);

    const sortedWrites = [...rawWrites].sort((a, b) =>
      compareWritesSortKeys(writesSortKey(a.task_path, a.task_id, a.idx), writesSortKey(b.task_path, b.task_id, b.idx)),
    );

    const pendingWrites: CheckpointPendingWrite[] = await Promise.all(
      sortedWrites.map(async (w) => [w.task_id, w.channel, await this.decode<unknown>(w.value_json)]),
    );

    return {
      config: {
        configurable: {
          thread_id: row.thread_id,
          checkpoint_ns: row.checkpoint_ns,
          checkpoint_id: row.checkpoint_id,
          user_id: row.user_id,
        },
      },
      checkpoint,
      metadata,
      pendingWrites,
      ...(row.parent_checkpoint_id
        ? {
            parentConfig: {
              configurable: {
                thread_id: row.thread_id,
                checkpoint_ns: row.checkpoint_ns,
                checkpoint_id: row.parent_checkpoint_id,
              },
            },
          }
        : {}),
    };
  }

  async getTuple(config: RunnableConfig): Promise<CheckpointTuple | undefined> {
    const threadId = config.configurable?.thread_id as string | undefined;
    if (!threadId) return undefined;
    const ns = (config.configurable?.checkpoint_ns as string | undefined) ?? "";
    const checkpointId = config.configurable?.checkpoint_id as string | undefined;

    const row = await this.backend.getCheckpoint({ threadId, ns, checkpointId });
    if (!row) return undefined;
    return this.hydrateTuple(row);
  }

  async *list(config: RunnableConfig, options?: CheckpointListOptions): AsyncGenerator<CheckpointTuple> {
    const threadId = config.configurable?.thread_id as string | undefined;
    if (!threadId) return;
    const ns = config.configurable?.checkpoint_ns as string | undefined;
    const beforeId = options?.before?.configurable?.checkpoint_id as string | undefined;
    const limit = Math.max(1, Math.min(options?.limit ?? 20, 100));

    const rows = await this.backend.listCheckpoints({ threadId, ns, beforeId, limit });
    for (const row of rows) {
      const tuple = await this.hydrateTuple(row);
      if (options?.filter) {
        const meta = (tuple.metadata ?? {}) as Record<string, unknown>;
        const match = Object.entries(options.filter).every(([k, v]) => meta[k] === v);
        if (!match) continue;
      }
      yield tuple;
    }
  }

  async put(
    config: RunnableConfig,
    checkpoint: Checkpoint,
    metadata: CheckpointMetadata,
    _newVersions: ChannelVersions,
  ): Promise<RunnableConfig> {
    const threadId = config.configurable?.thread_id as string | undefined;
    if (!threadId) throw new Error("Checkpoint config requires configurable.thread_id");
    const ns = (config.configurable?.checkpoint_ns as string | undefined) ?? "";
    const parentCheckpointId = (config.configurable?.checkpoint_id as string | undefined) ?? null;

    const [checkpointJson, metadataJson] = await Promise.all([this.encode(checkpoint), this.encode(metadata)]);
    await this.backend.upsertCheckpoint({
      thread_id: threadId,
      checkpoint_ns: ns,
      checkpoint_id: checkpoint.id,
      parent_checkpoint_id: parentCheckpointId,
      user_id: (config.configurable?.user_id as string | undefined) ?? this.userId,
      checkpoint_json: checkpointJson,
      metadata_json: metadataJson,
    });

    return {
      configurable: {
        thread_id: threadId,
        checkpoint_ns: ns,
        checkpoint_id: checkpoint.id,
        user_id: (config.configurable?.user_id as string | undefined) ?? this.userId,
      },
    };
  }

  async putWrites(config: RunnableConfig, writes: PendingWrite[], taskId: string, taskPath = ""): Promise<void> {
    const threadId = config.configurable?.thread_id as string | undefined;
    const checkpointId = config.configurable?.checkpoint_id as string | undefined;
    if (!threadId || !checkpointId) return;
    const ns = (config.configurable?.checkpoint_ns as string | undefined) ?? "";
    const userId = (config.configurable?.user_id as string | undefined) ?? this.userId;

    const rows: StoredWriteRow[] = await Promise.all(
      writes.map(async ([channel, val], i) => {
        const mapped = WRITES_IDX_MAP[channel];
        return {
          thread_id: threadId,
          checkpoint_ns: ns,
          checkpoint_id: checkpointId,
          task_id: taskId,
          idx: typeof mapped === "number" ? mapped : i,
          task_path: taskPath,
          channel,
          value_json: await this.encode(val),
          user_id: userId,
        };
      }),
    );

    await this.backend.upsertWrites(rows);
  }

  async deleteThread(threadId: string): Promise<void> {
    await this.backend.deleteThread(threadId, this.userId);
  }
}
