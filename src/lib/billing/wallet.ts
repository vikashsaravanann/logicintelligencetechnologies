/**
 * Pure pricing rules for the Logic Console prepaid wallet.
 * Money is exact integer paise; no side effects here.
 */

export const TOPUP_MIN_RUPEES = 100;
export const TOPUP_MAX_RUPEES = 50_000;
/** Quick-pick amounts on the Add funds page (₹). */
export const TOPUP_PACKS_RUPEES: ReadonlyArray<number> = [500, 1000, 2500, 5000, 10000];

export type TopupResult = { ok: true; paise: number } | { ok: false; error: string };

/** "2500" → 2,50,000 paise. Whole rupees only, within the allowed range. */
export function parseTopupRupees(raw: string): TopupResult {
  if (!/^[1-9]\d{0,5}$/.test(raw)) return { ok: false, error: "Enter a whole number of rupees." };
  const rupees = Number(raw);
  if (rupees < TOPUP_MIN_RUPEES || rupees > TOPUP_MAX_RUPEES) {
    return { ok: false, error: `Add between ₹${TOPUP_MIN_RUPEES} and ₹${TOPUP_MAX_RUPEES.toLocaleString("en-IN")}.` };
  }
  return { ok: true, paise: rupees * 100 };
}

export type RateCard = { readonly inputPaise1m: number; readonly outputPaise1m: number };

/** Cost of `tokens` at the blended (input + output) / 2 rate per 1M tokens, rounded up. */
export function usageCostPaise(tokens: number, card: RateCard): number {
  if (!Number.isFinite(tokens) || tokens <= 0) return 0;
  const blendedTimesTwo = card.inputPaise1m + card.outputPaise1m;
  return Math.ceil((Math.floor(tokens) * blendedTimesTwo) / 2_000_000);
}

/** Amount to hold before a pay-as-you-go call: the reply budget plus 4,000 tokens of prompt headroom. */
export function reserveEstimatePaise(maxOutput: number | undefined, card: RateCard): number {
  return usageCostPaise((maxOutput ?? 4096) + 4000, card);
}

export type ReloadInput = {
  readonly enabled: boolean;
  readonly availablePaise: number;
  readonly thresholdPaise: number;
  readonly amountPaise: number;
  readonly monthlyCapPaise: number;
  readonly toppedUpThisMonthPaise: number;
};

/** Should we send the one-tap top-up link? Never past the user's monthly cap. */
export function reloadReminder(i: ReloadInput): { send: boolean; amountPaise: number } {
  const no = { send: false, amountPaise: 0 };
  if (!i.enabled || i.amountPaise <= 0) return no;
  if (i.availablePaise >= i.thresholdPaise) return no;
  if (i.toppedUpThisMonthPaise + i.amountPaise > i.monthlyCapPaise) return no;
  return { send: true, amountPaise: i.amountPaise };
}
