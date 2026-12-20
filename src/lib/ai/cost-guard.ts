/**
 * 4-Lever Cost Control & Hourly Spend Alert Guard for Logic Super Intelligence.
 *
 * Uses entity-first reverse-sorted key design in Redis (`user:<userId>:day:<YYYY-MM-DD>`)
 * to avoid timestamp hot keys, tracks daily budgets per user and per feature
 * (`chat`, `deep`, `canvas`, `parse`), and surfaces hourly global cost anomalies.
 */

import { redis, withRedisTimeout } from "@/lib/ai/redis";
import { estimateRequestCostUsd } from "@/config/model-registry";

export type CostFeature = "chat" | "deep" | "canvas" | "parse";

const DAILY_FEATURE_TOKEN_CAPS: Record<string, Record<CostFeature, number>> = {
  included: { chat: 90_000, deep: 60_000, canvas: 60_000, parse: 90_000 },
  plus: { chat: 360_000, deep: 240_000, canvas: 240_000, parse: 360_000 },
  pro: { chat: 1_200_000, deep: 750_000, canvas: 750_000, parse: 900_000 },
  max: { chat: 5_000_000, deep: 3_000_000, canvas: 3_000_000, parse: 3_000_000 },
  enterprise: { chat: 10_000_000, deep: 5_000_000, canvas: 5_000_000, parse: 5_000_000 },
};

const HOURLY_ANOMALY_USD = 5.0;

function todayKeyIST(): string {
  return new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
}

function hourKeyUTC(): string {
  return new Date().toISOString().slice(0, 13);
}

export async function checkFeatureBudget(opts: {
  userId: string;
  planId: string;
  feature: CostFeature;
  isComplimentary?: boolean;
}): Promise<{ allowed: boolean; usedTokens: number; limitTokens: number }> {
  const tier = DAILY_FEATURE_TOKEN_CAPS[opts.planId] ?? DAILY_FEATURE_TOKEN_CAPS.included;
  const limitTokens = tier[opts.feature] ?? tier.chat;
  if (opts.isComplimentary) return { allowed: true, usedTokens: 0, limitTokens };
  if (!redis) {
    return {
      allowed: process.env.NODE_ENV !== "production",
      usedTokens: 0,
      limitTokens,
    };
  }

  try {
    const key = `user:${opts.userId}:ai_budget:${todayKeyIST()}:${opts.feature}`;
    const used = Number((await withRedisTimeout(redis.get<number>(key))) ?? 0);
    return { allowed: used < limitTokens, usedTokens: used, limitTokens };
  } catch {
    return { allowed: process.env.NODE_ENV !== "production", usedTokens: 0, limitTokens };
  }
}

export async function recordFeatureCost(opts: {
  userId: string;
  feature: CostFeature;
  modelId: "swift" | "core" | "prism" | "forge" | "apex";
  tokensIn: number;
  tokensOut: number;
}): Promise<{ costUsd: number; hourlyAnomaly: boolean }> {
  const costUsd = estimateRequestCostUsd(opts.modelId, opts.tokensIn, opts.tokensOut);
  const totalTokens = Math.max(0, opts.tokensIn) + Math.max(0, opts.tokensOut);
  const redisClient = redis;
  if (!redisClient) return { costUsd, hourlyAnomaly: false };

  try {
    const userKey = `user:${opts.userId}:ai_budget:${todayKeyIST()}:${opts.feature}`;
    const hourKey = `lit:ai_spend_hour:${hourKeyUTC()}`;
    const incrementWithTtl = (key: string, amount: number, ttl: number) =>
      withRedisTimeout(
        redisClient.eval(
          `
            local amount = tonumber(ARGV[1])
            local total = redis.call('INCRBY', KEYS[1], amount)
            if total == amount then redis.call('EXPIRE', KEYS[1], tonumber(ARGV[2])) end
            return total
          `,
          [key],
          [amount, ttl],
        ),
      );
    const [_, hourlyMicroUsd] = await Promise.all([
      incrementWithTtl(userKey, totalTokens, 36 * 60 * 60),
      incrementWithTtl(hourKey, Math.round(costUsd * 1_000_000), 48 * 60 * 60),
    ]);
    const hourlyUsd = Number(hourlyMicroUsd) / 1_000_000;
    const hourlyAnomaly = hourlyUsd >= HOURLY_ANOMALY_USD;
    if (hourlyAnomaly) {
      await redisClient.set("lit:ai_hourly_alert", { hour: hourKeyUTC(), hourlyUsd, at: new Date().toISOString() }, { ex: 7200 });
    }
    return { costUsd, hourlyAnomaly };
  } catch {
    return { costUsd, hourlyAnomaly: false };
  }
}
