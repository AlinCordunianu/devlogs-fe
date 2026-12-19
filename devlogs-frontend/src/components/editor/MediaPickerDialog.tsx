"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import type { MediaItem, MediaKind } from "@/services/media";
import MediaGrid from "@/components/admin/MediaGrid";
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
  onUploadNew: () => void;
  onSelected: (item: MediaItem, alt: string) => void;
};

export default function MediaPickerDialog({
  kind,
  open,
  onClose,
  onUploadNew,
  onSelected,
}: Props) {
  const [selected, setSelected] = useState<MediaItem | null>(null);
  const [alt, setAlt] = useState("");

  const reset = () => {
    setSelected(null);
    setAlt("");
  };
  const close = () => {
    reset();
    onClose();
  };
  const insert = () => {
    if (!selected) return;
    onSelected(selected, alt.trim());
    close();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Choose {kind === "image" ? "an image" : "a video"}</DialogTitle>
          <DialogDescription>
            Reuse a published {kind} or upload a new one.
          </DialogDescription>
        </DialogHeader>
        <Button
          type="button"
          variant="outline"
          className="justify-self-start"
          onClick={() => {
            reset();
            onUploadNew();
          }}
        >
          <Upload />
          Insert new {kind}
        </Button>
        <div className="min-w-0 rounded-lg border">
          <MediaGrid
            kind={kind}
            selectedId={selected?.id ?? ""}
            onSelect={setSelected}
          />
        </div>
        {selected && (
          <label className="space-y-2 text-sm">
            {kind === "image" ? "Alternative text" : "Description"}
            <Input
              value={alt}
              maxLength={255}
              placeholder={`Describe the ${kind} for screen readers`}
              onChange={(event) => setAlt(event.target.value)}
              onKeyDown={(event) => {
                // The dialog is inside the article form's React tree.
                if (event.key === "Enter") {
                  event.preventDefault();
                  insert();
                }
              }}
            />
          </label>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button type="button" disabled={!selected} onClick={insert}>
            Insert selected
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
