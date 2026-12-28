/**
 * Does what Cashfree says was paid match what we asked for?
 *
 * Pure, and deliberately in its own file: the rest of the checkout talks to
 * the network and the database, and this one decision is the gate between a
 * payment becoming "paid" and going to a human, so it is kept testable on its
 * own.
 */
import type { CashfreeOrder, CashfreePayment } from "./cashfree";

/** Rupees as Cashfree reports them, to exact paise. */
const toPaise = (rupees: number): number => Math.round(rupees * 100);

/**
 * The order is the authority. We create it in rupees for an exact figure, and
 * Cashfree settles us that figure whatever card paid it. When a customer
 * abroad pays in his own currency the payment line comes back in that
 * currency, so a real payment of USD 101 would be compared against 850000
 * paise and sent to review. In that case the order's own figures decide and
 * the payment amount is not compared, because there is nothing here to
 * compare it against.
 *
 * What never relaxes: the order itself must still be our exact total, in
 * rupees. That is the check that catches a part payment or a changed amount,
 * and it holds for a foreign card exactly as it does for an Indian one.
 */
export function paidAmountMatches(
  cfOrder: Readonly<Pick<CashfreeOrder, "order_amount" | "order_currency">>,
  success: Readonly<Pick<CashfreePayment, "payment_amount" | "payment_currency">>,
  totalPaise: number,
): boolean {
  if (toPaise(Number(cfOrder.order_amount)) !== totalPaise) return false;
  if ((cfOrder.order_currency ?? "").toUpperCase() !== "INR") return false;

  const paidIn = (success.payment_currency ?? "INR").toUpperCase();
  // Paid in rupees: the payment line must agree with the order to the paisa.
  if (paidIn === "INR") return toPaise(Number(success.payment_amount)) === totalPaise;
  // Paid in another currency: it must still be a real figure above zero.
  const paid = Number(success.payment_amount);
  return Number.isFinite(paid) && paid > 0;
}
