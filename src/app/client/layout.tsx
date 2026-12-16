import { isCurrentUserSuperAdmin } from "@/lib/auth/is-super-admin";
import { ClientPortalShell } from "./components/ClientPortalShell";

export default async function ClientPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isSuperAdmin = await isCurrentUserSuperAdmin();
  return <ClientPortalShell isSuperAdmin={isSuperAdmin}>{children}</ClientPortalShell>;
}
