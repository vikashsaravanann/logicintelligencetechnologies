/**
 * Which workspace belongs to an account. Every signed-in account has one: the Admin Dashboard for super admins, the
 * Staff Workspace for employees, and the Client Workspace for everybody else. These links are only signposts: each
 * area checks on the server who may enter (src/proxy.ts and the pages themselves).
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

/** All workspaces of an account; the first one is shown as the button beside the profile picture. */
export function workspacesFor(access: WorkspaceAccess): WorkspaceLink[] {
  if (access.isSuperAdmin) return access.hasActiveWorkspace ? [ADMIN, STAFF] : [ADMIN];
  return access.hasActiveWorkspace ? [STAFF, CLIENT] : [CLIENT];
}
