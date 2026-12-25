import { adminButton } from "@/components/portal/ui";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ADMIN_DASHBOARD_PATH } from "@/config/admin-nav";

type Props = {
  href?: string;
  label?: string;
};

/** Consistent back navigation for nested admin pages */
export function AdminBackLink({
  href = ADMIN_DASHBOARD_PATH,
  label = "Admin Dashboard",
}: Props) {
  return (
    <Link
      href={href}
      className={adminButton("secondary", "sm", "w-fit")}
    >
      <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
      <span>{label}</span>
    </Link>
  );
}
