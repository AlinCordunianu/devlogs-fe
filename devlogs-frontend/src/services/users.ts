
import { api } from "@/lib/api";
import type { PageResponse } from "@/types/post";
import type { AdminUser } from "@/types/users";
import type { UserRole } from "@/types/users";
import { getCsrfHeaders } from "@/lib/csrf";

type UsersApiResponse = {
  content: AdminUser[];
  page: {
    size: number;
    number: number;
    totalElements: number;
    totalPages: number;
  };
};

export type CreateUserPayload = {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  role: UserRole;
};

export async function getUsers(
  page = 0,
  size = 10
): Promise<PageResponse<AdminUser>> {
  const response = await api.get<UsersApiResponse>(
    "/api/admin/users",
    {
      params: { page, size },
    }
  );

  const data = response.data;

  return {
    content: data.content,
    totalElements: data.page.totalElements,
    totalPages: data.page.totalPages,
    number: data.page.number,
    size: data.page.size,
    first: data.page.number === 0,
    last: data.page.number + 1 >= data.page.totalPages,
  };
}
export async function createUser(payload: CreateUserPayload) {
  const csrfHeaders = await getCsrfHeaders();

  const response = await api.post<AdminUser>(
    "/api/admin/users",
    payload,
    {
      headers: csrfHeaders,
    }
  );

  return response.data;
}


export async function updateUserRole(
  userId: number,
  role: UserRole
): Promise<AdminUser> {
  const csrfHeaders = await getCsrfHeaders();

  const response = await api.patch<AdminUser>(
    `/api/admin/users/${userId}/role`,
    { role },
    { headers: csrfHeaders }
  );

  return response.data;
}


export type UpdateUserPayload = {
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  password: string | null;
};

export async function updateUser(
  userId: number,
  payload: UpdateUserPayload
): Promise<AdminUser> {
  const csrfHeaders = await getCsrfHeaders();

  const response = await api.patch<AdminUser>(
    `/api/admin/users/${userId}`,
    payload,
    { headers: csrfHeaders }
  );

  return response.data;
}
