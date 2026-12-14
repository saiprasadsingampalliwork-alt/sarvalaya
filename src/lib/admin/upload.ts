import { randomBytes } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, put } from "@vercel/blob";

/**
 * Photos uploaded from the staff panel.
 *
 * On Vercel they go to Vercel Blob (needs BLOB_READ_WRITE_TOKEN, which Vercel adds when a Blob
 * store is connected to the project). In local development without that token they are saved
 * under public/uploads, which git ignores.
 */
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const types: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };

export class UploadError extends Error {}

/** A photo from a form field, or null when none was chosen. Throws UploadError if it can't be used. */
export function photoFrom(formData: FormData, field = "photo"): File | null {
  const file = formData.get(field);
  if (!(file instanceof File) || file.size === 0) return null;
  if (!types[file.type]) throw new UploadError("Please choose a JPG, PNG, WebP or AVIF photo.");
  if (file.size > MAX_PHOTO_BYTES) throw new UploadError("That photo is over 4 MB. Please choose a smaller one.");
  return file;
}

export function canStorePhotos() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN) || process.env.NODE_ENV !== "production";
}

/** Saves the photo and returns the address to show it from. */
export async function storePhoto(file: File, folder: "hero" | "home" | "products" | "categories" | "festivals") {
  const name = `${folder}/${Date.now().toString(36)}-${randomBytes(4).toString("hex")}.${types[file.type]}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const blob = await put(name, file, { access: "public", contentType: file.type });
      return blob.url;
    } catch (error) {
      // Shown to staff as a message on the form instead of breaking the page; the cause goes to the server log.
      console.error("[upload] Vercel Blob refused the photo:", error);
      const message = error instanceof Error ? error.message : "";
      if (/private access|private store/i.test(message)) {
        throw new UploadError("Photo storage is set to private, so shop photos can’t be shown. Connect a Vercel Blob store with public access, then try again.");
      }
      throw new UploadError("The photo couldn’t be saved just now. Please try again in a moment.");
    }
  }
  if (process.env.NODE_ENV === "production") {
    throw new UploadError("Photo storage isn’t connected yet. Connect a Vercel Blob store to the project, then try again.");
  }

  const target = path.join(process.cwd(), "public", "uploads", name);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, Buffer.from(await file.arrayBuffer()));
  return `/uploads/${name}`;
}

/** Removes a photo this panel uploaded. Photos that ship with the site (/assets/…) are left alone. */
export async function removePhoto(url: string) {
  try {
    if (url.includes(".blob.vercel-storage.com/") && process.env.BLOB_READ_WRITE_TOKEN) await del(url);
    else if (url.startsWith("/uploads/") && process.env.NODE_ENV !== "production") await unlink(path.join(process.cwd(), "public", url));
  } catch {
    // Already gone; nothing to do.
  }
}
