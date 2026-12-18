import type { Post } from "@/types/post";

export type PublishedPost = Post & { status: "PUBLISHED" };
export type PublishedSummary = Omit<PublishedPost, "content" | "status"> & {
  readingMinutes?: number;
};

export function publishedPost(value: unknown): PublishedPost | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (record.status !== "PUBLISHED") return null;
  if (
    !Number.isSafeInteger(record.id) ||
    typeof record.title !== "string" ||
    !record.title.trim() ||
    typeof record.slug !== "string" ||
    !record.slug.trim() ||
    record.slug.length > 255 ||
    /[\/\\\u0000-\u001f]/.test(record.slug) ||
    typeof record.content !== "string" ||
    typeof record.createdAt !== "string" ||
    typeof record.updatedAt !== "string" ||
    (record.excerpt != null && typeof record.excerpt !== "string")
  )
    return null;
  const author = record.author as Record<string, unknown> | null | undefined;
  return {
    id: record.id as number,
    title: record.title,
    slug: record.slug,
    excerpt: (record.excerpt as string | null) ?? "",
    content: record.content,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    publishedAt:
      typeof record.publishedAt === "string" ? record.publishedAt : null,
    status: "PUBLISHED",
    author:
      author && typeof author === "object" && Number.isSafeInteger(author.id)
        ? {
            id: author.id as number,
            firstName:
              typeof author.firstName === "string" ? author.firstName : null,
            lastName:
              typeof author.lastName === "string" ? author.lastName : null,
          }
        : null,
  };
}

export function publishedSummaries(
  records: unknown[],
  limit: number,
): PublishedSummary[] {
  return records
    .map(publishedPost)
    .filter((post): post is PublishedPost => !!post)
    .sort(
      (a, b) =>
        (Date.parse(publicationDate(b)) || 0) -
          (Date.parse(publicationDate(a)) || 0) || b.id - a.id,
    )
    .slice(0, limit)
    .map(
      ({
        id,
        title,
        slug,
        excerpt,
        createdAt,
        updatedAt,
        publishedAt,
        author,
      }) => ({
        id,
        title,
        slug,
        excerpt,
        createdAt,
        updatedAt,
        publishedAt,
        author,
      }),
    );
}

export function publicationDate(
  post: Pick<Post, "publishedAt" | "createdAt">,
): string {
  return post.publishedAt ?? post.createdAt;
}

export function articleAuthor(post: Pick<Post, "author">): string {
  return (
    [post.author?.firstName, post.author?.lastName]
      .map((name) => name?.trim())
      .filter(Boolean)
      .join(" ") || "DevLogs"
  );
}

export function articleDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(date);
}
