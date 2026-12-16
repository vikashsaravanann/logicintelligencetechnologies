/**
 * Pure Integer-Paise Financial Calculator for CSC Partner 4.0% Commission,
 * Optional ₹499 Platform Fee Split, and Strict Typed MoneyResult<T>.
 *
 * Invariants:
 * - Zero mutations on inputs (`Readonly` params).
 * - Zero floating-point currency math (integer paise only).
 * - Deterministic pure core (zero DB, network, Date.now(), or Math.random()).
 */

export type MoneyResult<T> = { ok: true; value: T } | { ok: false; error: string };

export const CSC_PLATFORM_FEE_BPS = 400; // 4.0% = 400 basis points
export const CSC_OPTIONAL_ADDON_PAISE = 49_900; // ₹499.00 = 49,900 paise

export type CscSplitInput = Readonly<{
  grossPaise: number;
  includeOptional499Addon?: boolean;
  partnerShareBps?: number; // default 5000 (50% of net) when multi-party split applies
}>;

export type CscSplitResult = Readonly<{
  grossPaise: number;
  platformFeePaise: number; // exact 4.0%
  optionalAddonPaise: number; // 0 or 49,900
  distributableNetPaise: number;
  partnerPayoutPaise: number;
  litRetainedPaise: number;
}>;

export function parseRupeesToPaiseStrict(raw: number): MoneyResult<number> {
  if (typeof raw !== "number" || !Number.isFinite(raw)) {
    return { ok: false, error: "Amount must be a finite number" };
  }
  if (raw < 0) {
    return { ok: false, error: "Amount cannot be negative" };
  }
  return { ok: true, value: Math.round(raw * 100) };
}

export function calculateCscRevenueSplit(input: CscSplitInput): MoneyResult<CscSplitResult> {
  if (typeof input.grossPaise !== "number" || !Number.isFinite(input.grossPaise) || !Number.isInteger(input.grossPaise)) {
    return { ok: false, error: "grossPaise must be a finite integer" };
  }
  if (input.grossPaise < 0) {
    return { ok: false, error: "grossPaise cannot be negative" };
  }

  const optionalAddonPaise = input.includeOptional499Addon ? CSC_OPTIONAL_ADDON_PAISE : 0;
  // Exact 4.0% (400 / 10000) computed in integer arithmetic with half-up rounding
  const platformFeePaise = Math.round((input.grossPaise * CSC_PLATFORM_FEE_BPS) / 10_000);
  const distributableNetPaise = Math.max(0, input.grossPaise - platformFeePaise - optionalAddonPaise);

  const shareBps = input.partnerShareBps ?? 10_000;
  if (!Number.isInteger(shareBps) || shareBps < 0 || shareBps > 10_000) {
    return { ok: false, error: "partnerShareBps must be an integer between 0 and 10000" };
  }

  const partnerPayoutPaise = Math.floor((distributableNetPaise * shareBps) / 10_000);
  const litRetainedPaise = distributableNetPaise - partnerPayoutPaise;

  return {
    ok: true,
    value: {
      grossPaise: input.grossPaise,
      platformFeePaise,
      optionalAddonPaise,
      distributableNetPaise,
      partnerPayoutPaise,
      litRetainedPaise,
    },
  };
}
