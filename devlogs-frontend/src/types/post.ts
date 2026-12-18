
export type PostStatus = "DRAFT" | "PUBLISHED";

export type PostAuthor = {
  id: number;
  firstName: string | null;
  lastName: string | null;
};

export type Post = {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  status: PostStatus;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string | null;
  author: PostAuthor | null;
};

export type PageResponse<T> = {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
};

