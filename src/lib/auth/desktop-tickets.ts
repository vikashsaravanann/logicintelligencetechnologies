import "server-only";
import { randomBytes } from "node:crypto";
import { redis, withRedisTimeout } from "@/lib/ai/redis";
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
 * Stores only the SHA-256 ticket key in Redis. Redis is required so a missing
 * key after GETDEL cannot fall through to a second store and re-enable replay.
 */
export async function mintDesktopAuthTicket(payload: DesktopTicketPayload): Promise<string> {
  if (!redis) throw new Error("Desktop sign-in tickets require Redis");
  const ticket = randomBytes(32).toString("base64url");
  const ticketHash = hashDesktopTicket(ticket);
  await withRedisTimeout(
    redis.set(`${REDIS_PREFIX}${ticketHash}`, JSON.stringify(payload), { ex: TTL_SECONDS }),
  );
  return ticket;
}

/**
 * Atomically verifies and consumes a single-use 60-second ticket once.
 */
export async function consumeDesktopAuthTicket(ticket: string): Promise<DesktopTicketPayload | null> {
  if (!redis || !isValidDesktopTicket(ticket)) return null;
  const ticketHash = hashDesktopTicket(ticket);

  try {
    const raw = await withRedisTimeout(redis.getdel<string>(`${REDIS_PREFIX}${ticketHash}`));
    if (!raw) return null;
    const parsed: unknown = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      typeof (parsed as DesktopTicketPayload).userId !== "string" ||
      typeof (parsed as DesktopTicketPayload).provider !== "string" ||
      typeof (parsed as DesktopTicketPayload).accessToken !== "string" ||
      typeof (parsed as DesktopTicketPayload).refreshToken !== "string"
    ) {
      return null;
    }
    return parsed as DesktopTicketPayload;
  } catch {
    return null;
  }
}
