import { api } from "@/lib/api";
import { getCsrfHeaders } from "@/lib/csrf";
import type { PageResponse, Post } from "@/types/post";
import { normalizePage } from "@/lib/pagination";

// CreatePostRequest and UpdatePostRequest do not accept status.
export type PostPayload = Pick<Post, "title" | "slug" | "excerpt" | "content">;

type PostsPage =
  | PageResponse<Post>
  | {
      content: Post[];
      page: {
        totalElements: number;
        totalPages: number;
        number: number;
        size: number;
      };
    };

export async function getPosts(
  page = 0,
  size = 10,
): Promise<PageResponse<Post>> {
  const { data } = await api.get<PostsPage>("/api/admin/posts", {
    params: { page, size },
  });
  // AdminPostController returns Page, whereas Users returns PagedModel.
  // Accept both Spring serializers and normalize at the service boundary.
  return normalizePage<Post>(data);
}

export async function getPostBySlug(slug: string): Promise<Post> {
  return (await api.get<Post>(`/api/posts/${encodeURIComponent(slug)}`)).data;
}

export async function createPost(payload: PostPayload): Promise<Post> {
  return (
    await api.post<Post>("/api/admin/posts", payload, {
      headers: await getCsrfHeaders(),
    })
  ).data;
}

export async function updatePost(
  id: number,
  payload: PostPayload,
): Promise<Post> {
  return (
    await api.put<Post>(`/api/admin/posts/${id}`, payload, {
      headers: await getCsrfHeaders(),
    })
  ).data;
}

export async function deletePost(id: number): Promise<void> {
  await api.delete(`/api/admin/posts/${id}`, {
    headers: await getCsrfHeaders(),
  });
}

export async function getAdminPostById(id: number): Promise<Post> {
  const response = await api.get<Post>(`/api/admin/posts/${id}`);

  return response.data;
}

export async function publishPost(id: number): Promise<Post> {
  const response = await api.patch<Post>(
    `/api/admin/posts/${id}/publish`,
    null,
    {
      headers: await getCsrfHeaders(),
    },
  );

  return response.data;
}

export async function unpublishPost(id: number): Promise<Post> {
  const response = await api.patch<Post>(
    `/api/admin/posts/${id}/unpublish`,
    null,
    {
      headers: await getCsrfHeaders(),
    },
  );

  return response.data;
}
