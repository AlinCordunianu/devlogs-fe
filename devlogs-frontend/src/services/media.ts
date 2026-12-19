import axios from "axios";
import { api } from "@/lib/api";
import { getCsrfHeaders } from "@/lib/csrf";
import { normalizePage } from "@/lib/pagination";
import type { PageResponse } from "@/types/post";

export type MediaKind = "image" | "video";

export type UploadedMedia = {
  id: string;
  url: string;
  width: number;
  height: number;
};

export type MediaItem = {
  id: string;
  url: string;
  originalFilename: string;
  contentType: string;
  fileSize: number;
  width: number | null;
  height: number | null;
};

export const MEDIA_PAGE_SIZE = 12;

export async function getPublishedMedia(
  kind: MediaKind,
  page: number,
  signal?: AbortSignal,
): Promise<PageResponse<MediaItem>> {
  const { data } = await api.get("/api/admin/media", {
    params: { kind, page, size: MEDIA_PAGE_SIZE },
    signal,
  });
  return normalizePage<MediaItem>(data);
}

type PresignedUpload = {
  id: string;
  uploadUrl: string;
  headers: Record<string, string>;
};

export async function uploadMedia(
  blob: Blob,
  filename: string,
  onProgress: (percent: number) => void,
  signal: AbortSignal,
): Promise<UploadedMedia> {
  const { data: upload } = await api.post<PresignedUpload>(
    "/api/admin/media/presign",
    {
      filename: filename.slice(-255),
      contentType: blob.type,
      fileSize: blob.size,
    },
    { headers: await getCsrfHeaders(), signal },
  );
  // Straight to R2. Plain axios, so no session cookie or CSRF token is sent.
  await axios.put(upload.uploadUrl, blob, {
    headers: upload.headers,
    signal,
    onUploadProgress: ({ loaded }) =>
      onProgress(Math.min(100, Math.round((loaded / blob.size) * 100))),
  });
  const { data } = await api.post<UploadedMedia>(
    `/api/admin/media/${upload.id}/confirm`,
    null,
    { headers: await getCsrfHeaders(), signal },
  );
  return data;
}
