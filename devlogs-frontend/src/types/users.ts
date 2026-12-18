
export type UserRole =
  | "SUPERADMIN"
  | "ADMIN"
  | "CONTENT_MANAGER"
  | "VIEWER";

export type AdminUser = {
  id: number;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: UserRole;
  enabled: boolean;
};
