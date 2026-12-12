/**
 * Makes photos smaller in the browser before they're uploaded: scaled down to the largest size
 * the shop shows them at, and saved as WebP (JPEG where the browser can't). Phone photos of 5–12 MB
 * become a few hundred KB, so they fit under the 4 MB limit and save quickly. Photos that are
 * already small are left as they are.
 */

const LIGHT_ENOUGH = 1.2 * 1024 * 1024;
// A little under the server's 4 MB limit.
const UPLOAD_LIMIT = 3.8 * 1024 * 1024;

function encode(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

export async function shrinkPhoto(file: File, maxSide: number): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return file; // Not a photo the browser can read; the server will say so.
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size <= LIGHT_ENOUGH) {
    bitmap.close();
    return file;
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    return file;
  }
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  // WebP keeps transparency; browsers that can't write it give back PNG, so fall back to JPEG.
  // Lower the quality step by step for the rare photo that is still over the upload limit.
  let blob: Blob | null = null;
  for (const quality of [0.86, 0.72, 0.6]) {
    blob = await encode(canvas, "image/webp", quality);
    if (!blob || blob.type !== "image/webp") blob = await encode(canvas, "image/jpeg", quality + 0.02);
    if (!blob || blob.size <= UPLOAD_LIMIT) break;
  }
  if (!blob || blob.size >= file.size) return file;

  const extension = blob.type === "image/webp" ? "webp" : "jpg";
  return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "photo"}.${extension}`, { type: blob.type, lastModified: Date.now() });
}

/** "6.2 MB", "480 KB". */
export function fileSize(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * Shrinks the photos chosen in a file input and puts the smaller files back into it, so the form
 * sends those. Returns a note for each photo that was made smaller.
 */
export async function shrinkInput(input: HTMLInputElement, maxSide: number): Promise<{ files: File[]; notes: string[] }> {
  const chosen = [...(input.files ?? [])];
  const files = await Promise.all(chosen.map((file) => shrinkPhoto(file, maxSide)));
  const notes = files.flatMap((file, index) => (file === chosen[index] ? [] : [`${chosen.length > 1 ? `${chosen[index].name}: ` : ""}made smaller for a quicker upload (${fileSize(chosen[index].size)} → ${fileSize(file.size)}).`]));
  if (notes.length) {
    const transfer = new DataTransfer();
    for (const file of files) transfer.items.add(file);
    input.files = transfer.files;
  }
  return { files, notes };
}
