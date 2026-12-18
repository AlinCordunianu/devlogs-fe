"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, PencilLine, Save } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  createPost,
  updatePost,
  publishPost,
  unpublishPost,
} from "@/services/posts";
import type { Post } from "@/types/post";
import { apiError } from "@/lib/api-error";
import { postPermissions } from "@/lib/post-permissions";
import {
  encodeArticle,
  isRichArticle,
  slugFromTitle,
} from "@/lib/article-content";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import RichTextEditor from "@/components/editor/RichTextEditor";
import { ArticleContent } from "@/components/articles/ArticleContent";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ErrorState } from "./ResourceState";
import { StatusBadge } from "./StatusBadge";

type Props = (
  { mode: "create"; post?: never } | { mode: "edit"; post: Post }
) & {
  returnPage?: number;
  onSaved: (post: Post) => void;
  onDiscard: () => void;
};

export default function PostForm(props: Props) {
  const router = useRouter();
  const { user } = useAuth();
  const permissions = postPermissions(user);
  const editing = props.mode === "edit";
  const permitted = editing ? permissions.edit : permissions.create;
  const [title, setTitle] = useState(props.post?.title ?? "");
  const [slug, setSlug] = useState(props.post?.slug ?? "");
  const [excerpt, setExcerpt] = useState(props.post?.excerpt ?? "");
  const originalContent = props.post?.content ?? "";
  const [content, setContent] = useState(originalContent);
  const [empty, setEmpty] = useState(!originalContent.trim());
  const [ready, setReady] = useState(false);
  const [manualSlug, setManualSlug] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const pending = useRef(false);
  const status = props.post?.status ?? "DRAFT";
  const dirty =
    title !== (props.post?.title ?? "") ||
    slug !== (props.post?.slug ?? "") ||
    excerpt !== (props.post?.excerpt ?? "") ||
    content !== originalContent;
  const { confirmLeave, markSaved } = useUnsavedChanges(dirty, props.onDiscard);
  const destination = `/admin/posts?page=${props.returnPage ?? 0}`;
  const canPublish = user?.roles.some(
  (role) =>
    role === "ROLE_SUPERADMIN" ||
    role === "ROLE_ADMIN"
);

const handlePublication = async () => {
  if (!editing || !canPublish || dirty || saving || publishing) {
    return;
  }

  setPublishing(true);
  setError("");

  try {
    const updatedPost =
      status === "PUBLISHED"
        ? await unpublishPost(props.post.id)
        : await publishPost(props.post.id);

    props.onSaved(updatedPost);
  } catch (err) {
    setError(
      apiError(err, "Could not update publication status.")
    );
  } finally {
    setPublishing(false);
  }
};
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending.current || !permitted) return;
    setError("");
    if (!title.trim() || !slug.trim() || empty) {
      setError("Title, slug, and article content are required.");
      return;
    }
    pending.current = true;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        slug: slug.trim(),
        excerpt: excerpt.trim(),
        content,
      };
      const saved = editing
        ? await updatePost(props.post.id, payload)
        : await createPost(payload);
      markSaved();
      props.onSaved(saved);
      router.push(destination);
    } catch (error) {
      setError(
        apiError(
          error,
          "Could not save the article. Your changes are still here.",
        ),
      );
    } finally {
      pending.current = false;
      setSaving(false);
    }
  };
  if (!permitted)
    return (
      <ErrorState message="You do not have permission to edit this article." />
    );
  return (
    <main className="mx-auto max-w-5xl">
      <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {editing ? "Edit article" : "New article"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {dirty
              ? "Unsaved changes"
              : editing
                ? "All changes saved"
                : "Start with an idea worth sharing."}
          </p>
        </div>
        <StatusBadge status={status} />
      </header>
      <form onSubmit={submit} aria-busy={saving} className="space-y-6">
        <fieldset disabled={saving || publishing} className="space-y-6 disabled:opacity-70">
          <div className="grid gap-6 lg:grid-cols-[1fr_15rem]">
            <section
              className="space-y-5 rounded-xl border bg-card p-5 sm:p-6"
              aria-label="Article details"
            >
              <label className="block space-y-2 text-sm font-medium">
                Title
                <Input
                  name="title"
                  maxLength={255}
                  required
                  value={title}
                  placeholder="Give your article a title"
                  className="h-12 text-lg!"
                  onChange={(event) => {
                    setTitle(event.target.value);
                    if (!manualSlug) setSlug(slugFromTitle(event.target.value));
                  }}
                />
              </label>
              <label className="block space-y-2 text-sm font-medium">
                Slug
                <Input
                  name="slug"
                  aria-label="Slug"
                  maxLength={255}
                  required
                  value={slug}
                  className="font-mono text-xs"
                  onChange={(event) => {
                    setManualSlug(true);
                    setSlug(event.target.value);
                  }}
                />
                <span className="block text-xs font-normal text-muted-foreground">
                  Generated from the title until you edit it.
                </span>
              </label>
              <label className="block space-y-2 text-sm font-medium">
                Excerpt
                <Textarea
                  name="excerpt"
                  value={excerpt}
                  onChange={(event) => setExcerpt(event.target.value)}
                  rows={3}
                  placeholder="A short introduction for your readers"
                />
              </label>
            </section>
            
            <section
              className="rounded-xl border bg-card p-5"
              aria-label="Publishing settings"
            >
              <h2 className="mb-4 text-sm font-medium">
                Publishing
              </h2>

              <div className="mb-5">
                <p className="mb-2 text-xs text-muted-foreground">
                  Current status
                </p>

                <StatusBadge status={status} />
              </div>

              {!editing ? (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  New articles are saved as drafts.
                  You can publish after saving.
                </p>
              ) : canPublish ? (
                <div className="space-y-3">
                  <Button
                    type="button"
                    variant={status === "PUBLISHED" ? "outline" : "default"}
                    onClick={handlePublication}
                    disabled={dirty || saving || publishing}
                    className="w-full"
                  >
                    {publishing
                      ? "Updating..."
                      : status === "PUBLISHED"
                        ? "Unpublish"
                        : "Publish article"}
                  </Button>

                  {dirty ? (
                    <p className="text-xs text-amber-400">
                      Save your changes before updating publication status.
                    </p>
                  ) : (
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {status === "PUBLISHED"
                        ? "Unpublishing will hide this article from the public website."
                        : "Publishing will make this article visible to visitors."}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  You do not have permission to change publication status.
                </p>
              )}
            </section>

          </div>
          <section aria-label="Article body">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-medium">Content</h2>
              <div className="flex gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant={!preview ? "secondary" : "ghost"}
                  aria-pressed={!preview}
                  onClick={() => setPreview(false)}
                >
                  <PencilLine />
                  Write
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={preview ? "secondary" : "ghost"}
                  aria-pressed={preview}
                  onClick={() => setPreview(true)}
                >
                  <Eye />
                  Preview
                </Button>
              </div>
            </div>
            {editing && !isRichArticle(originalContent) && (
              <p className="mb-3 text-xs text-muted-foreground">
                This is a legacy plain-text article. Its original content is
                preserved unless you edit the body; body edits use rich-text
                HTML.
              </p>
            )}
            <div hidden={preview}>
              <RichTextEditor
                initialContent={originalContent}
                disabled={saving}
                onReady={() => setReady(true)}
                onChange={(html, isEmpty, pristine) => {
                  setContent(pristine ? originalContent : encodeArticle(html));
                  setEmpty(isEmpty);
                }}
              />
            </div>
            {preview && (
              <article
                aria-label="Article preview"
                className="rounded-xl border bg-card p-5 sm:p-10"
              >
                <div className="mx-auto max-w-2xl">
                  <p className="mb-3 text-xs uppercase tracking-widest text-muted-foreground">
                    Article preview
                  </p>
                  <h1 className="mb-4 text-3xl font-semibold tracking-tight">
                    {title || "Untitled article"}
                  </h1>
                  {excerpt && (
                    <p className="mb-8 text-lg text-muted-foreground">
                      {excerpt}
                    </p>
                  )}
                  <ArticleContent content={content} />
                </div>
              </article>
            )}
          </section>
        </fieldset>
        {error && <ErrorState message={error} />}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-5">
          <p role="status" className="text-xs text-muted-foreground">
            {saving
              ? "Saving article..."
              : "Your work is saved only when you select Save."}
          </p>
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => {
                if (confirmLeave()) router.push(destination);
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving || !ready || (editing && !dirty)}
            >
              <Save />
              {saving ? "Saving..." : "Save article"}
            </Button>
          </div>
        </div>
      </form>
    </main>
  );
}
