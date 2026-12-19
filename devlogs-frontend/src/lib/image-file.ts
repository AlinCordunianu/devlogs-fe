export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

// The same limits as the API, which stays the authority.
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_PIXELS = 25_000_000;

/** An error whose message can be shown to the user as it is. */
export class ImageFileError extends Error {}

/**
 * Re-encodes the image, which drops EXIF data such as the GPS position.
 * The EXIF orientation is applied to the pixels first. Animations are flattened.
 */
export async function stripImageMetadata(file: File): Promise<Blob> {
  if (!IMAGE_TYPES.includes(file.type))
    throw new ImageFileError("Choose a JPEG, PNG or WebP image.");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new ImageFileError("This file could not be read as an image.");
  }
  try {
    if (bitmap.width * bitmap.height > MAX_PIXELS)
      throw new ImageFileError("Images can have at most 25 megapixels.");
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, file.type, 0.92),
    );
    // A browser that cannot write the format returns PNG, reported in blob.type.
    if (!blob) throw new ImageFileError("This image could not be processed.");
    if (blob.size > MAX_BYTES)
      throw new ImageFileError("Images can be at most 5 MB after processing.");
    return blob;
  } finally {
    bitmap.close();
  }
}
