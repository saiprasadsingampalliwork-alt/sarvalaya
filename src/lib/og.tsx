import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { LETTERS, REGISTERED } from "@/components/wordmark";

/**
 * Shared pieces for the link-preview images (the picture shown when a page is shared on
 * WhatsApp, Facebook or X). They are drawn with next/og, which takes inline styles only.
 */
export const ogSize = { width: 1200, height: 630 };

export const ogColors = { ground: "#2B0A0F", band: "#3A1016", gold: "#E3B552", cream: "#FFF4DE", line: "rgba(227,181,82,0.35)" };

/** A file in public/ as a data URL (next/og cannot fetch the site's own relative paths). */
export async function publicFileDataUrl(path: string, type: string) {
  const file = await readFile(join(process.cwd(), "public", path.replace(/^\/+/, "")));
  return `data:${type};base64,${file.toString("base64")}`;
}

/** An image for next/og: a local /assets path is read from disk, a full URL is used as it is. */
export async function ogImageSource(url: string) {
  if (/^https?:\/\//.test(url)) return url;
  const lower = url.toLowerCase();
  const type = lower.endsWith(".png") ? "image/png" : lower.endsWith(".webp") ? "image/webp" : lower.endsWith(".svg") ? "image/svg+xml" : "image/jpeg";
  try {
    return await publicFileDataUrl(url, type);
  } catch {
    return null;
  }
}

export function emblemDataUrl() {
  return publicFileDataUrl("/assets/logos/sarvalaya-logo.svg", "image/svg+xml");
}

/** The Sarvalaya® wordmark as an SVG, in the given colour, `width` pixels wide. */
export function OgWordmark({ width, color }: { width: number; color: string }) {
  return (
    <svg width={width} height={Math.round((width * 314) / 1194)} viewBox="0 0 1194 314" fill={color}>
      <path fillRule="evenodd" d={LETTERS} />
      <path fillRule="evenodd" d={REGISTERED} />
    </svg>
  );
}
