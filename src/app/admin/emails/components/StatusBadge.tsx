import { AdminPill } from "@/app/admin/components/ui";
import { emailStatus } from "./email-status";

export function StatusBadge({ status, nextAttemptAt }: { status: string | null | undefined; nextAttemptAt?: string | null }) {
  const { label, tone } = emailStatus(status, nextAttemptAt);
  return <AdminPill tone={tone}>{label}</AdminPill>;
}
