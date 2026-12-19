/* eslint-disable @next/next/no-img-element -- Media is served by R2, outside the Next image allowlist. */
"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { postPermissions } from "@/lib/post-permissions";
import type { MediaItem, MediaKind } from "@/services/media";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import MediaGrid from "./MediaGrid";
import { ErrorState } from "./ResourceState";

export default function MediaLibrary() {
  const { user } = useAuth();
  const [kind, setKind] = useState<MediaKind>("image");
  const [preview, setPreview] = useState<MediaItem | null>(null);
  // The same roles that can list posts, as in MediaController.
  if (!postPermissions(user).list)
    return <ErrorState message="You do not have permission to view media." />;
  return (
    <main>
      <header className="mb-7">
        <h1 className="text-2xl font-semibold tracking-tight">Media</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Images and videos that are published on the website.
        </p>
      </header>
      <div role="group" aria-label="Media type" className="mb-3 flex gap-1">
        {(["image", "video"] as const).map((value) => (
          <Button
            key={value}
            type="button"
            size="sm"
            variant={kind === value ? "secondary" : "ghost"}
            aria-pressed={kind === value}
            onClick={() => setKind(value)}
          >
            {value === "image" ? "Images" : "Videos"}
          </Button>
        ))}
      </div>
      <div className="rounded-xl border bg-card">
        {/* The key starts each kind on its first page. */}
        <MediaGrid key={kind} kind={kind} onSelect={setPreview} />
      </div>
      <Dialog
        open={preview !== null}
        onOpenChange={(open) => !open && setPreview(null)}
      >
        {preview && (
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
            <DialogHeader>
              <DialogTitle className="break-all">
                {preview.originalFilename}
              </DialogTitle>
              <DialogDescription>
                {preview.width && preview.height
                  ? `${preview.width} x ${preview.height} px, `
                  : ""}
                {Math.ceil(preview.fileSize / 1024)} KB
              </DialogDescription>
            </DialogHeader>
            {preview.contentType.startsWith("video/") ? (
              <video
                src={preview.url}
                controls
                playsInline
                preload="metadata"
                className="mx-auto max-h-[60vh] w-auto max-w-full"
              />
            ) : (
              <img
                src={preview.url}
                alt={preview.originalFilename}
                className="mx-auto max-h-[60vh] w-auto max-w-full"
              />
            )}
            <a
              href={preview.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs break-all text-muted-foreground underline"
            >
              {preview.url}
            </a>
          </DialogContent>
        )}
      </Dialog>
    </main>
  );
}
