import { redirect } from "next/navigation";

// Maintenance plans are now bought online through Cashfree and recorded as
// orders; the old UPI subscription ledger is retired.
export default function SubscriptionsRedirect() {
  redirect("/admin/orders?purpose=maintenance");
}
