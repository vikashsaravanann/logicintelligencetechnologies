/**
 * Every signed-in account has exactly one workspace: super admins the Admin Dashboard, employees the Staff Workspace,
 * and everybody else the Client Workspace. The header, the menus, the page after signing in and the client area itself
 * all ask this function. It only shows the way: each area checks on the server who may enter.
 */
export interface WorkspaceAccess {
  isSuperAdmin: boolean;
  hasActiveWorkspace: boolean;
}

export interface WorkspaceLink {
  kind: "admin" | "staff" | "client";
  label: string;
  href: string;
  note: string;
}

const ADMIN: WorkspaceLink = { kind: "admin", label: "Admin Dashboard", href: "/admin/command-center", note: "Logic Intelligence Technologies · Super Admin" };
const STAFF: WorkspaceLink = { kind: "staff", label: "Staff Workspace", href: "/staff/dashboard", note: "Your tasks, projects and messages" };
const CLIENT: WorkspaceLink = { kind: "client", label: "Client Workspace", href: "/client/dashboard", note: "Your projects, documents, invoices and support" };

export function workspaceFor(access: WorkspaceAccess): WorkspaceLink {
  if (access.isSuperAdmin) return ADMIN;
  return access.hasActiveWorkspace ? STAFF : CLIENT;
}
