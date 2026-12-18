import { redis, withRedisTimeout } from "@/lib/ai/redis";

const PRESENCE_TTL_SECONDS = 90;

function presenceKey(userId: string, conversationId: string): string {
  return `lit:logic:presence:${userId}:${conversationId}`;
}

export async function updateConversationPresence(input: {
  userId: string;
  conversationId: string;
  clientId: string;
  active: boolean;
}): Promise<boolean> {
  if (!redis) return false;
  await withRedisTimeout(
    redis.eval(
      `
        local clientId = ARGV[1]
        if ARGV[3] == '1' then
          redis.call('HSET', KEYS[1], clientId, ARGV[2])
          redis.call('EXPIRE', KEYS[1], tonumber(ARGV[4]))
        else
          redis.call('HDEL', KEYS[1], clientId)
          if redis.call('HLEN', KEYS[1]) == 0 then redis.call('DEL', KEYS[1]) end
        end
        return 1
      `,
      [presenceKey(input.userId, input.conversationId)],
      [input.clientId, Date.now(), input.active ? 1 : 0, PRESENCE_TTL_SECONDS],
    ),
  );
  return true;
}

export async function getConversationPresence(
  userId: string,
  conversationId: string,
): Promise<"active" | "away" | "unknown"> {
  if (!redis) return "unknown";
  try {
    const key = presenceKey(userId, conversationId);
    const clients = await withRedisTimeout(redis.hgetall<Record<string, string>>(key));
    if (!clients || Object.keys(clients).length === 0) return "away";

    const cutoff = Date.now() - PRESENCE_TTL_SECONDS * 1000;
    const staleClients = Object.entries(clients)
      .filter(([, lastSeen]) => !Number.isFinite(Number(lastSeen)) || Number(lastSeen) < cutoff)
      .map(([clientId]) => clientId);
    if (staleClients.length) await withRedisTimeout(redis.hdel(key, ...staleClients));
    return Object.entries(clients).some(
      ([, lastSeen]) => Number.isFinite(Number(lastSeen)) && Number(lastSeen) >= cutoff,
    )
      ? "active"
      : "away";
  } catch {
    return "unknown";
  }
}
