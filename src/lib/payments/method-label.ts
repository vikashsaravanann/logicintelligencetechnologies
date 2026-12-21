/** Pure helpers: how a Cashfree payment method is stored and shown. */

type CashfreePaymentLike = {
  payment_group?: string | null;
  payment_method?: { card?: { card_network?: string | null } | null } | null;
};

/** "credit_card · visa" for cards (so Admin can see Visa/Mastercard/RuPay), else the payment group. */
export function paymentMethodLabel(p: CashfreePaymentLike): string | null {
  const group = p.payment_group?.trim().toLowerCase() || null;
  const network = p.payment_method?.card?.card_network?.trim().toLowerCase() || null;
  if (group && network) return `${group} · ${network}`;
  return group;
}

const GROUPS: Record<string, string> = {
  upi: "UPI",
  credit_card: "Credit card",
  debit_card: "Debit card",
  prepaid_card: "Prepaid card",
  net_banking: "Net banking",
  wallet: "Wallet",
  pay_later: "Pay later",
  cardless_emi: "Cardless EMI",
  credit_card_emi: "Card EMI",
  debit_card_emi: "Card EMI",
};
const NETWORKS: Record<string, string> = { visa: "Visa", mastercard: "Mastercard", rupay: "RuPay", amex: "Amex", diners: "Diners" };

export function paymentMethodDisplay(stored: string | null | undefined): string {
  if (!stored) return "Unknown";
  const [group, network] = stored.split(" · ");
  const g = GROUPS[group] ?? group.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
  return network ? `${g} · ${NETWORKS[network] ?? network}` : g;
}
