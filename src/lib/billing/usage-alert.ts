/** What the database reports after saving a request. Money in paise. */
export type UsageAfter = Readonly<{ cost: number; day_cost: number; tokens: number; key_hour_tokens: number }>;

/** The founder hears about it when a day's AI use passes one of these amounts (at API prices). */
export const DAY_COST_STEPS_PAISE: ReadonlyArray<number> = [30_000, 100_000, 300_000];
/** One key using this many tokens within an hour is unusual, for example after a key was copied by someone. */
export const KEY_HOUR_TOKENS = 1_000_000;

const rupees = (paise: number) => `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;

/** The alerts that this one request triggers: only the request that crosses a line reports it. */
export function usageAlerts(u: UsageAfter): { key: string; message: string }[] {
  const out: { key: string; message: string }[] = [];
  for (const step of DAY_COST_STEPS_PAISE) {
    if (u.day_cost >= step && u.day_cost - u.cost < step) out.push({ key: `day-${step}`, message: `AI use today has passed ${rupees(step)} at API prices.` });
  }
  if (u.key_hour_tokens >= KEY_HOUR_TOKENS && u.key_hour_tokens - u.tokens < KEY_HOUR_TOKENS) {
    out.push({ key: "key-hour", message: "One API key has used more than 10 lakh tokens in an hour. If that is not expected, revoke it in Logic Console, API keys." });
  }
  return out;
}
