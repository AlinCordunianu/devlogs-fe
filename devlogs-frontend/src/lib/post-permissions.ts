type Actor = { roles: string[] } | null;

// Mirrors AdminPostController's explicit @PreAuthorize lists. No role inheritance.
export function postPermissions(user: Actor) {
  const has = (...roles: string[]) =>
    roles.some((role) => user?.roles.includes(`ROLE_${role}`));
  return {
    list: has("SUPERADMIN", "ADMIN", "CONTENT_MANAGER", "VIEWER"),
    create: has("SUPERADMIN", "ADMIN", "CONTENT_MANAGER"),
    edit: has("SUPERADMIN", "ADMIN"),
    delete: has("SUPERADMIN", "ADMIN"),
  };
}
