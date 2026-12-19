/* eslint-disable @next/next/no-img-element -- Media is served by R2, outside the Next image allowlist. */
"use client";

import { useEffect, useState } from "react";
import { apiError } from "@/lib/api-error";
import {
  getPublishedMedia,
  type MediaItem,
  type MediaKind,
} from "@/services/media";
import type { PageResponse } from "@/types/post";
import { cn } from "@/lib/utils";
import { LoadingState, ErrorState, EmptyState } from "./ResourceState";
import { TablePagination } from "./TablePagination";

/** Paginated thumbnails of the published media. */
export default function MediaGrid({
  kind,
  selectedId,
  onSelect,
}: {
  kind: MediaKind;
  selectedId?: string;
  onSelect: (item: MediaItem) => void;
}) {
  const [page, setPage] = useState(0);
  const [retry, setRetry] = useState(0);
  const [data, setData] = useState<PageResponse<MediaItem> | null>(null);
  const [error, setError] = useState("");
  const loading = !error && data?.number !== page;

  useEffect(() => {
    const controller = new AbortController();
    getPublishedMedia(kind, page, controller.signal)
      .then((result) => {
        setData(result);
        setError("");
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted)
          setError(apiError(err, "Failed to load media."));
      });
    return () => controller.abort();
  }, [kind, page, retry]);

  if (error)
    return (
      <ErrorState
        message={error}
        onRetry={() => {
          setError("");
          setRetry((value) => value + 1);
        }}
      />
    );
  if (!data) return <LoadingState label="Loading media..." />;
  if (!data.totalElements)
    return (
      <EmptyState
        title={`No published ${kind}s yet`}
        description={`A ${kind} appears here once it has been published.`}
      />
    );
  return (
    <div aria-busy={loading}>
      <ul
        className={cn(
          "grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4",
          loading && "opacity-50",
        )}
      >
        {data.content.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              aria-pressed={
                selectedId === undefined ? undefined : selectedId === item.id
              }
              disabled={loading}
              onClick={() => onSelect(item)}
              className={cn(
                "block w-full overflow-hidden rounded-lg border bg-muted/30 text-left hover:border-ring focus-visible:outline-2 focus-visible:outline-ring",
                selectedId === item.id && "border-ring ring-2 ring-ring",
              )}
            >
              {kind === "video" ? (
                // The time fragment makes the browser draw an early frame.
                <video
                  src={`${item.url}#t=0.1`}
                  muted
                  playsInline
                  preload="metadata"
                  className="pointer-events-none aspect-video w-full object-cover"
                />
              ) : (
                <img
                  src={item.url}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="aspect-video w-full object-cover"
                />
              )}
              <span className="block truncate px-2 py-1.5 text-xs">
                {item.originalFilename}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <TablePagination
        page={page}
        totalPages={data.totalPages}
        totalElements={data.totalElements}
        loading={loading}
        onPageChange={setPage}
      />
    </div>
  );
}
