import { AxiosError } from "axios";

export function apiError(error: unknown, fallback: string): string {
  if (!(error instanceof AxiosError)) return fallback;
  // Media and publishing errors are written for the reader by the API.
  const detail = (error.response?.data as { message?: unknown } | undefined)
    ?.message;
  if (
    typeof detail === "string" &&
    /^(The image|The video|The article|Media storage)/.test(detail)
  ) {
    return detail;
  }
  const messages: Record<number, string> = {
    400: "Please check the form fields and try again.",
    401: "Your session has expired. Please sign in again.",
    403: "You do not have permission to perform this action.",
    404: "This record could not be found. It may have been deleted.",
    409: "This slug or email is already in use, or the change is restricted.",
  };
  return messages[error.response?.status ?? 0] ?? fallback;
}
