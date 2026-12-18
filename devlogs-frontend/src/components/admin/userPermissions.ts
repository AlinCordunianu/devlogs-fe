import type { AdminUser, UserRole } from "@/types/users";

type Actor = { id: number; roles: string[] } | null;

export function availableUserRoles(actor: Actor): UserRole[] {
  if (actor?.roles.includes("ROLE_SUPERADMIN")) {
    return ["VIEWER", "CONTENT_MANAGER", "ADMIN", "SUPERADMIN"];
  }
  return actor?.roles.includes("ROLE_ADMIN")
    ? ["VIEWER", "CONTENT_MANAGER"]
    : [];
}

export function canEditUser(actor: Actor, target: AdminUser): boolean {
  return availableUserRoles(actor).includes(target.role);
}
