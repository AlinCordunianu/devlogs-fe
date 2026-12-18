"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getPosts } from "@/services/posts";
import type { PageResponse, Post } from "@/types/post";
import { apiError } from "@/lib/api-error";
import { postPermissions } from "@/lib/post-permissions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import {
  LoadingState,
  ErrorState,
  EmptyState,
} from "@/components/admin/ResourceState";
import { StatusBadge } from "@/components/admin/StatusBadge";

const OVERVIEW_LIMIT = 25;

export default function AdminPage() {
  const { user } = useAuth();
  const permissions = postPermissions(user);
  const [data, setData] = useState<PageResponse<Post> | null>(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let cancelled = false;
    if (!permissions.list) return;
    getPosts(0, OVERVIEW_LIMIT)
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setError("");
        }
      })
      .catch((error: unknown) => {
        if (!cancelled)
          setError(apiError(error, "Could not load the overview."));
      });
    return () => {
      cancelled = true;
    };
  }, [permissions.list, revision]);
  const complete = data && data.totalElements === data.content.length;
  const recent = data
    ? [...data.content]
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .slice(0, 5)
    : [];
  return (
    <main>
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-widest text-muted-foreground">
            Your workspace
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Welcome back, {user?.firstName || user?.email}.
          </p>
        </div>
        {permissions.create && (
          <Button asChild>
            <Link href="/admin/posts/new">
              <Plus />
              Create post
            </Link>
          </Button>
        )}
      </header>
      {!permissions.list ? (
        <ErrorState message="You do not have permission to view posts." />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => setRevision((value) => value + 1)}
        />
      ) : !data ? (
        <LoadingState label="Loading your workspace..." />
      ) : (
        <>
          <div className="mb-8 grid gap-4 sm:grid-cols-3">
            {[
              {
                label: "Total posts",
                value: data.totalElements,
                description: "Across the workspace",
              },
              {
                label: complete
                  ? "Published posts"
                  : "Published in loaded records",
                value: data.content.filter(
                  (post) => post.status === "PUBLISHED",
                ).length,
                description: complete
                  ? "Available to readers"
                  : `Of ${data.content.length} loaded articles`,
              },
              {
                label: complete ? "Draft posts" : "Drafts in loaded records",
                value: data.content.filter((post) => post.status === "DRAFT")
                  .length,
                description: complete
                  ? "Ideas in progress"
                  : `Of ${data.content.length} loaded articles`,
              },
            ].map((stat) => (
              <Card key={stat.label} className="gap-3 shadow-none">
                <CardHeader>
                  <CardDescription>{stat.label}</CardDescription>
                  <CardTitle className="text-3xl font-semibold tabular-nums">
                    {stat.value}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  {stat.description}
                </CardContent>
              </Card>
            ))}
          </div>
          {!complete && (
            <p className="mb-6 text-xs text-muted-foreground">
              This overview shows the first {OVERVIEW_LIMIT} articles. Status
              counts and recent articles reflect only these records.
            </p>
          )}
          <Card className="gap-0 overflow-hidden py-0 shadow-none">
            <CardHeader className="flex flex-row items-center justify-between border-b py-5">
              <div>
                <CardTitle>
                  {complete ? "Recent articles" : "Recent in loaded records"}
                </CardTitle>
                <CardDescription className="mt-1">
                  Pick up where you left off.
                </CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/admin/posts">
                  View all
                  <ArrowUpRight />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="px-0">
              {recent.length ? (
                recent.map((post) => (
                  <div
                    key={post.id}
                    className="flex flex-wrap items-center justify-between gap-3 border-b px-6 py-5 last:border-0"
                  >
                    <div>
                      <p className="font-medium">{post.title}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {post.slug}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <StatusBadge status={post.status} />
                      {permissions.edit && (
                        <Button asChild variant="outline" size="sm">
                          <Link
                            href={`/admin/posts/${post.id}/edit?slug=${encodeURIComponent(post.slug)}`}
                          >
                            Edit
                          </Link>
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState
                  title="Your next idea starts here"
                  description="Create your first article to begin building your publication."
                />
              )}
            </CardContent>
          </Card>
        </>
      )}
    </main>
  );
}
