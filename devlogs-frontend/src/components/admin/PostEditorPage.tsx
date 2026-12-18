
"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { postPermissions } from "@/lib/post-permissions";
import { apiError } from "@/lib/api-error";
import { getAdminPostById } from "@/services/posts";
import type { Post } from "@/types/post";
import PostForm from "./PostForm";
import { LoadingState, ErrorState } from "./ResourceState";

export default function PostEditorPage({
  mode,
}: {
  mode: "create" | "edit";
}) {
  const params = useParams<{ id?: string }>();
  const query = useSearchParams();

  const pageValue = Number(query.get("returnPage") ?? 0);
  const returnPage =
    Number.isSafeInteger(pageValue) && pageValue >= 0
      ? pageValue
      : 0;

  const id = Number(params.id);

  const { user } = useAuth();
  const permissions = postPermissions(user);

  const permitted =
    mode === "create"
      ? permissions.create
      : permissions.edit;

  const [snapshot, setSnapshot] = useState<{
    post: Post;
    version: number;
  } | null>(null);

  const [createVersion, setCreateVersion] = useState(0);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  const post = snapshot?.post;

  const rememberPost = (updatedPost: Post) => {
    setSnapshot((previous) => ({
      post: updatedPost,
      version: (previous?.version ?? 0) + 1,
    }));
  };

  useEffect(() => {
    let cancelled = false;

    if (
      mode !== "edit" ||
      !permitted ||
      !Number.isSafeInteger(id) ||
      id <= 0
    ) {
      return;
    }

    getAdminPostById(id)
      .then((result) => {
        if (cancelled) return;

        setSnapshot((previous) => ({
          post: result,
          version: (previous?.version ?? 0) + 1,
        }));

        setError("");
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(apiError(err, "Could not load the article."));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [mode, permitted, id, retry]);

  if (!permitted) {
    return (
      <ErrorState message="You do not have permission to perform this action." />
    );
  }

  if (mode === "create") {
    return (
      <PostForm
        key={createVersion}
        mode="create"
        returnPage={returnPage}
        onSaved={() =>
          setCreateVersion((version) => version + 1)
        }
        onDiscard={() =>
          setCreateVersion((version) => version + 1)
        }
      />
    );
  }

  if (!Number.isSafeInteger(id) || id <= 0) {
    return (
      <ErrorState message="Invalid article ID." />
    );
  }

  if (error) {
    return (
      <ErrorState
        message={error}
        onRetry={() => setRetry((value) => value + 1)}
      />
    );
  }

  if (!post || post.id !== id) {
    return <LoadingState label="Loading article..." />;
  }

  return (
    <PostForm
      key={`${post.id}:${snapshot?.version}`}
      mode="edit"
      post={post}
      returnPage={returnPage}
      onSaved={rememberPost}
      onDiscard={() => rememberPost(post)}
    />
  );
}
