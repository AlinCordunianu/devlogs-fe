import { ImageFileError } from "@/lib/image-file";

export const VIDEO_TYPES = ["video/mp4", "video/webm"];

// The same limit as the API, which stays the authority.
const MAX_BYTES = 200 * 1024 * 1024;

/** Videos are uploaded as they are, so their metadata is kept. */
export function checkVideoFile(file: File): Blob {
  if (!VIDEO_TYPES.includes(file.type))
    throw new ImageFileError("Choose an MP4 or WebM video.");
  if (file.size > MAX_BYTES)
    throw new ImageFileError("Videos can be at most 200 MB.");
  return file;
}
