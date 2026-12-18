import "server-only";

import { cache } from "react";
import { normalizePage } from "@/lib/pagination";
import { preparePublicArticle } from "@/lib/public-article";
import {
  publishedPost,
  publishedSummaries,
  type PublishedPost,
  type PublishedSummary,
} from "@/lib/public-post-data";

const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const MAX_LEGACY_RECORDS = 100;

// Public list, paginated list and slug detail are available; search is not.
export const publicPostCapabilities = {
  pagination: true,
  search: false,
} as const;

export async function publishedPostsPage(page: number) {
  const data = normalizePage<unknown>(
    await publicJson(`/api/posts/page?page=${page - 1}&size=9`),
  );
  return {
    ...data,
    content: data.content.flatMap((value): PublishedSummary[] => {
      const post = publishedPost(value);
      if (!post) return [];
      const { content, status, ...summary } = post;
      if (status !== "PUBLISHED") return [];
      return [
        {
          ...summary,
          readingMinutes: preparePublicArticle(content).readingMinutes,
        },
      ];
    }),
  };
}

async function publicJson(path: string): Promise<unknown | null> {
  const base = process.env.DEVLOGS_API_URL || process.env.NEXT_PUBLIC_API_URL;
  if (!base) throw new Error("Public API origin is not configured.");
  const response = await fetch(new URL(path, base), {
    cache: "no-store",
    credentials: "omit",
    // Workers supports manual redirects; reject 3xx below without following them.
    redirect: "manual",
    signal: AbortSignal.timeout(7000),
    headers: { Accept: "application/json" },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Public API returned ${response.status}.`);
  if (Number(response.headers.get("content-length")) > MAX_RESPONSE_BYTES) {
    await response.body?.cancel();
    throw new Error("Public API response is too large.");
  }
  if (!response.body) throw new Error("Empty public API response.");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > MAX_RESPONSE_BYTES) {
        await reader.cancel();
        throw new Error("Public API response is too large.");
      }
      chunks.push(chunk.value);
    }
  } finally {
    reader.releaseLock();
  }
  const joined = new Uint8Array(bytes);
  let offset = 0;
  for (const chunk of chunks) {
    joined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(joined)) as unknown;
}

export const latestPublishedPosts = cache(
  async (): Promise<
    { kind: "ready"; posts: PublishedSummary[] } | { kind: "unavailable" }
  > => {
    try {
      const data = await publicJson("/api/posts");
      // Keep the existing bounded legacy-list bridge for the homepage.
      if (!Array.isArray(data) || data.length > MAX_LEGACY_RECORDS)
        return { kind: "unavailable" };
      return { kind: "ready", posts: publishedSummaries(data, 3) };
    } catch {
      return { kind: "unavailable" };
    }
  },
);

export const publishedPostBySlug = cache(
  async (slug: string): Promise<PublishedPost | null> => {
    if (!slug || slug.length > 255 || /[\/\\\u0000-\u001f]/.test(slug))
      return null;
    const data = await publicJson(`/api/posts/${encodeURIComponent(slug)}`);
    const post = publishedPost(data);
    // Reject drafts before returning data to the page or its metadata generator.
    return post?.slug === slug ? post : null;
  },
);
