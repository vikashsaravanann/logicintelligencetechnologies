import { hasCapability, isStaffRole } from "@/config/roles";

/**
 * Who may open and answer a support ticket: the person it is assigned to, the
 * Super Admin, and (only while nobody is assigned) a role that answers support.
 */
export function canHandleTicket(person: { userId: string; role: string }, assignedStaffId: string | null): boolean {
  if (person.role === "super_admin") return true;
  if (assignedStaffId) return assignedStaffId === person.userId;
  return isStaffRole(person.role) && hasCapability(person.role, "support.reply");
}
