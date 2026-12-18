import type { PageResponse } from "@/types/post";

// Support direct Spring Page serialization and the nested PagedModel format.
export function normalizePage<T>(value: unknown): PageResponse<T> {
  if (!value || typeof value !== "object")
    throw new Error("Invalid page response.");
  const data = value as Record<string, unknown>;
  const metadata = (data.page ?? data) as Record<string, unknown>;
  if (
    !metadata ||
    !Array.isArray(data.content) ||
    ![
      metadata.totalElements,
      metadata.totalPages,
      metadata.number,
      metadata.size,
    ].every(
      (n) => typeof n === "number" && Number.isSafeInteger(n) && n >= 0,
    ) ||
    (metadata.size as number) < 1
  ) {
    throw new Error("Invalid page response.");
  }
  const { totalElements, totalPages, number, size } = metadata as {
    totalElements: number;
    totalPages: number;
    number: number;
    size: number;
  };
  return {
    content: data.content as T[],
    totalElements,
    totalPages,
    number,
    size,
    first: number === 0,
    last: number + 1 >= totalPages,
  };
}

export function articlePageNumber(
  value: string | string[] | undefined,
): number {
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) return 1;
  const number = Number(value);
  return Number.isSafeInteger(number) && number <= 2147483647 ? number : 1;
}
