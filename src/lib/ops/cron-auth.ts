import { timingSafeEqual } from "node:crypto";

/** Scheduled calls carry one of the two job secrets. */
export function isScheduledCall(request: Request): boolean {
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  return [process.env.CRON_SECRET, process.env.OUTBOX_DRAIN_SECRET]
    .filter((secret): secret is string => Boolean(secret && secret.length >= 16))
    .some((secret) => {
      const wanted = Buffer.from(`Bearer ${secret}`);
      return given.length === wanted.length && timingSafeEqual(given, wanted);
    });
}
