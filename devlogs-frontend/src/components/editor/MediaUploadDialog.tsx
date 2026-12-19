"use client";

import { useRef, useState } from "react";
import { AxiosError } from "axios";
import {
  IMAGE_TYPES,
  ImageFileError,
  stripImageMetadata,
} from "@/lib/image-file";
import { VIDEO_TYPES, checkVideoFile } from "@/lib/video-file";
import { apiError } from "@/lib/api-error";
import {
  uploadMedia,
  type MediaKind,
  type UploadedMedia,
} from "@/services/media";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

type Props = {
  kind: MediaKind;
  open: boolean;
  onClose: () => void;
  onUploaded: (media: UploadedMedia, alt: string) => void;
};

function uploadError(error: unknown, kind: MediaKind): string {
  if (error instanceof ImageFileError) return error.message;
  const fallback = `The ${kind} could not be uploaded. Try again.`;
  // The API explains why it refused a file.
  if (error instanceof AxiosError && error.response?.status === 400)
    return error.response.data?.message || fallback;
  return apiError(error, fallback);
}

export default function MediaUploadDialog({
  kind,
  open,
  onClose,
  onUploaded,
}: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [alt, setAlt] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const upload = useRef<AbortController | null>(null);
  const busy = progress !== null;

  const close = () => {
    upload.current?.abort();
    upload.current = null;
    setFile(null);
    setAlt("");
    setProgress(null);
    setError("");
    onClose();
  };

  const submit = async () => {
    if (!file || busy) return;
    const controller = new AbortController();
    upload.current = controller;
    setError("");
    setProgress(0);
    try {
      const blob =
        kind === "image"
          ? await stripImageMetadata(file)
          : checkVideoFile(file);
      const media = await uploadMedia(
        blob,
        file.name,
        setProgress,
        controller.signal,
      );
      if (controller.signal.aborted) return;
      onUploaded(media, alt.trim());
      close();
    } catch (err) {
      // Closing the dialog cancels the upload, which is not an error.
      if (controller.signal.aborted) return;
      setError(uploadError(err, kind));
      setProgress(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Insert {kind}</DialogTitle>
          <DialogDescription>
            {kind === "image"
              ? "JPEG, PNG or WebP, up to 5 MB. Location and camera data are removed."
              : "MP4 (H.264) or WebM, up to 200 MB. The file is published as it is, including any location data."}
          </DialogDescription>
        </DialogHeader>
        <label className="space-y-2 text-sm">
          {kind === "image" ? "Image file" : "Video file"}
          <Input
            type="file"
            accept={(kind === "image" ? IMAGE_TYPES : VIDEO_TYPES).join(",")}
            disabled={busy}
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              setError("");
            }}
          />
        </label>
        <label className="space-y-2 text-sm">
          {kind === "image" ? "Alternative text" : "Description"}
          <Input
            value={alt}
            maxLength={255}
            disabled={busy}
            placeholder={`Describe the ${kind} for screen readers`}
            onChange={(event) => setAlt(event.target.value)}
            onKeyDown={(event) => {
              // The dialog is inside the article form's React tree.
              if (event.key === "Enter") {
                event.preventDefault();
                void submit();
              }
            }}
          />
        </label>
        {busy && (
          <div role="status" className="space-y-1 text-xs">
            <progress className="w-full" max={100} value={progress} />
            {progress < 100
              ? `Uploading ${progress}%`
              : `Checking the ${kind}...`}
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button type="button" disabled={!file || busy} onClick={submit}>
            Upload and insert
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
