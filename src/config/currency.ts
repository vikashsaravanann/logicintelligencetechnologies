/**
 * Display-only USD conversion for the pricing toggle. Payments are always
 * charged in INR through Cashfree; USD is a reference figure.
 */
export const USD_RATE_INR = 85;

export const USD_NOTE = "USD shown for reference at ₹85 = $1. Payments are charged in INR via Cashfree at checkout.";

/** Clean USD price: whole dollars from $50 up, .99 endings below. */
export function paiseToUsd(paise: number): number {
  const usd = paise / 100 / USD_RATE_INR;
  if (usd >= 50) return Math.round(usd);
  const whole = Math.max(0, Math.ceil(usd) - 0.01);
  return Math.max(0.99, Number(whole.toFixed(2)));
}

export function formatUsd(paise: number): string {
  const v = paiseToUsd(paise);
  return v >= 50
    ? `$${v.toLocaleString("en-US")}`
    : `$${v.toFixed(2)}`;
}
