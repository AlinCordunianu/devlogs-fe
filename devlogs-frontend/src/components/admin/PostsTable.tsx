"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { getPosts, deletePost } from "@/services/posts";
import { apiError } from "@/lib/api-error";
import { postPermissions } from "@/lib/post-permissions";
import { useAuth } from "@/context/AuthContext";
import type { Post, PageResponse } from "@/types/post";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { LoadingState, ErrorState, EmptyState } from "./ResourceState";
import { StatusBadge } from "./StatusBadge";
import { TablePagination } from "./TablePagination";

export function formatPostDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not available"
    : new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeZone: "UTC",
      }).format(date);
}

export default function PostsTable() {
  const { user } = useAuth();
  const permissions = postPermissions(user);
  const router = useRouter();
  const params = useSearchParams();
  const requestedPage = Number(params.get("page") ?? 0);
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage >= 0
      ? requestedPage
      : 0;
  const [data, setData] = useState<PageResponse<Post> | null>(null);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<Post | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const pending = useRef(false);
  const deleteTrigger = useRef<HTMLElement | null>(null);
  useEffect(() => {
    let cancelled = false;
    if (!permissions.list) return;
    getPosts(page, 10)
      .then((result) => {
        if (cancelled) return;
        if (page > 0 && page >= result.totalPages) {
          router.replace(
            `/admin/posts?page=${Math.max(0, result.totalPages - 1)}`,
          );
          return;
        }
        setData(result);
        setError("");
      })
      .catch((error: unknown) => {
        if (!cancelled) setError(apiError(error, "Failed to load posts."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, revision, permissions.list, router]);
  const remove = async () => {
    if (!deleting || pending.current || !permissions.delete) return;
    pending.current = true;
    setSaving(true);
    setDeleteError("");
    try {
      await deletePost(deleting.id);
      setDeleting(null);
      setLoading(true);
      setRevision((value) => value + 1);
    } catch (error) {
      setDeleteError(apiError(error, "Failed to delete article."));
    } finally {
      pending.current = false;
      setSaving(false);
    }
  };
  if (!permissions.list)
    return <ErrorState message="You do not have permission to view posts." />;
  return (
    <main>
      <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Posts</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Write, refine, and manage your articles.
          </p>
        </div>
        {permissions.create && (
          <Button asChild>
            <Link href={`/admin/posts/new?returnPage=${page}`}>
              <Plus />
              Create post
            </Link>
          </Button>
        )}
      </header>
      <section
        aria-label="Articles"
        aria-busy={loading}
        className="overflow-hidden rounded-xl border bg-card"
      >
        <div className="border-b px-5 py-4">
          <h2 className="font-medium">All articles</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Your drafts and published work in one place.
          </p>
        </div>
        {loading && <LoadingState label="Loading articles..." />}
        {error && (
          <div className="p-4">
            <ErrorState
              message={error}
              onRetry={() => {
                setLoading(true);
                setRevision((value) => value + 1);
              }}
            />
          </div>
        )}
        {!loading && !error && data && (
          <>
            {data.content.length ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-5">Article</TableHead>
                    <TableHead>Slug</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Updated</TableHead>
                    <TableHead className="pr-5 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.content.map((post) => (
                    <TableRow key={post.id}>
                      <TableCell className="max-w-80 whitespace-normal pl-5 font-medium">
                        {post.title}
                      </TableCell>
                      <TableCell
                        className="max-w-52 truncate font-mono text-xs text-muted-foreground"
                        title={post.slug}
                      >
                        {post.slug}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={post.status} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatPostDate(post.createdAt)}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatPostDate(post.updatedAt)}
                      </TableCell>
                      <TableCell className="pr-5">
                        <div className="flex justify-end gap-2">
                          {permissions.edit && (
                            <Button asChild variant="ghost" size="icon-sm">
                              <Link
                                aria-label={`Edit ${post.title}`}
                                href={`/admin/posts/${post.id}/edit?slug=${encodeURIComponent(post.slug)}&returnPage=${page}`}
                              >
                                <Pencil />
                              </Link>
                            </Button>
                          )}
                          {permissions.delete && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Delete ${post.title}`}
                              onClick={(event) => {
                                deleteTrigger.current = event.currentTarget;
                                setDeleteError("");
                                setDeleting(post);
                              }}
                            >
                              <Trash2 className="text-destructive" />
                            </Button>
                          )}
                          {!permissions.edit && !permissions.delete && (
                            <span className="text-xs text-muted-foreground">
                              Read only
                            </span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyState
                title="No articles yet"
                description="Start with a new draft. Your articles will appear here once saved."
              />
            )}
          </>
        )}
        <TablePagination
          page={page}
          totalPages={data?.totalPages ?? 0}
          totalElements={data?.totalElements ?? 0}
          loading={loading}
          onPageChange={(next) => {
            setLoading(true);
            router.replace(`/admin/posts?page=${next}`, { scroll: false });
          }}
        />
      </section>
      <Dialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open && !pending.current) setDeleting(null);
        }}
      >
        <DialogContent
          showCloseButton={!saving}
          onEscapeKeyDown={(event) => {
            if (pending.current) event.preventDefault();
          }}
          onInteractOutside={(event) => {
            if (pending.current) event.preventDefault();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (deleteTrigger.current?.isConnected)
              deleteTrigger.current.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>Delete article?</DialogTitle>
            <DialogDescription>
              This permanently deletes &ldquo;{deleting?.title}&rdquo;. This
              action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {deleteError && <ErrorState message={deleteError} />}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => setDeleting(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={saving}
              onClick={() => void remove()}
            >
              {saving ? "Deleting..." : "Delete article"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
