
import { api } from "@/lib/api";

type CsrfResponse = {
  token: string;
  headerName: string;
};

export async function getCsrfHeaders(): Promise<Record<string, string>> {
  const response = await api.get<CsrfResponse>("/api/auth/csrf");

  return {
    [response.data.headerName]: response.data.token,
  };
}
