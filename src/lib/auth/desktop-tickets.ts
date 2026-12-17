import "server-only";

import { randomBytes } from "node:crypto";
import { redis } from "@/lib/ai/redis";
import { db } from "@/lib/logic/server";
import { hashDesktopTicket, isValidDesktopTicket } from "./desktop-ticket-utils";

export {
  hashDesktopTicket,
  isValidDesktopLoopbackPort,
  isValidDesktopState,
  isValidDesktopTicket,
} from "./desktop-ticket-utils";

export type DesktopTicketPayload = {
  userId: string;
  provider: string;
  accessToken: string;
  refreshToken: string;
};

const REDIS_PREFIX = "lit:desktop_ticket:";
const TTL_SECONDS = 60;

/**
 * Generates a single-use, 60-second cryptographically random desktop handoff ticket.
 * Stores SHA-256(ticket) in Redis (fast atomic getdel) and Supabase `desktop_auth_tickets` (durable fallback).
 */
export async function mintDesktopAuthTicket(payload: DesktopTicketPayload): Promise<string> {
  const ticket = randomBytes(32).toString("base64url");
  const ticketHash = hashDesktopTicket(ticket);
  const expiresAt = new Date(Date.now() + TTL_SECONDS * 1000).toISOString();

  if (redis) {
    try {
      await redis.set(`${REDIS_PREFIX}${ticketHash}`, JSON.stringify(payload), { ex: TTL_SECONDS });
    } catch {
      /* fallback cleanly to Postgres */
    }
  }

  // Prune stale tickets older than 10 minutes opportunistically, then persist hashed row
  const pruneCutoff = new Date(Date.now() - 10 * 60_000).toISOString();
  void db.from("desktop_auth_tickets").delete().lt("expires_at", pruneCutoff);

  const { error } = await db.from("desktop_auth_tickets").insert({
    ticket_hash: ticketHash,
    user_id: payload.userId,
    provider: payload.provider,
    access_token: payload.accessToken,
    refresh_token: payload.refreshToken,
    expires_at: expiresAt,
  });

  if (error && !redis) {
    throw new Error("Could not create desktop sign-in ticket");
  }

  return ticket;
}

/**
 * Atomically verifies and consumes a single-use 60-second ticket once.
 */
export async function consumeDesktopAuthTicket(ticket: string): Promise<DesktopTicketPayload | null> {
  if (!isValidDesktopTicket(ticket)) return null;
  const ticketHash = hashDesktopTicket(ticket);

  if (redis) {
    try {
      const raw = await redis.getdel<string>(`${REDIS_PREFIX}${ticketHash}`);
      if (raw) {
        // Mark consumed in DB as well cleanly
        void db
          .from("desktop_auth_tickets")
          .update({ consumed_at: new Date().toISOString() })
          .eq("ticket_hash", ticketHash);
        return typeof raw === "string" ? (JSON.parse(raw) as DesktopTicketPayload) : (raw as unknown as DesktopTicketPayload);
      }
    } catch {
      /* fall through to DB */
    }
  }

  const nowIso = new Date().toISOString();
  const { data } = await db
    .from("desktop_auth_tickets")
    .update({ consumed_at: nowIso })
    .eq("ticket_hash", ticketHash)
    .is("consumed_at", null)
    .gt("expires_at", nowIso)
    .select("user_id, provider, access_token, refresh_token")
    .maybeSingle();

  if (!data) return null;
  const row = data as {
    user_id: string;
    provider: string;
    access_token: string;
    refresh_token: string;
  };
  return {
    userId: row.user_id,
    provider: row.provider,
    accessToken: row.access_token,
    refreshToken: row.refresh_token,
  };
}
