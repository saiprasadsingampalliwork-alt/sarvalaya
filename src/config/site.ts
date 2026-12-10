/**
 * The site's public address, for the sitemap, robots file, link previews and structured data.
 *
 * Set NEXT_PUBLIC_SITE_URL (e.g. https://sarvalaya.in) once the domain is live. Until then, on
 * Vercel the production address Vercel gives the project is used, and locally localhost.
 */
export function siteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return `http://localhost:${process.env.PORT ?? 3000}`;
}

/** An absolute URL for a path on this site (or the URL itself if it is already absolute). */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${siteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}
