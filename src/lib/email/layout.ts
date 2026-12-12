import { siteUrl } from "@/config/site";
import type { StoreSettings } from "@/lib/settings";

/**
 * The look shared by every email: a maroon band with the name, a cream page, and the store's
 * contact details underneath. Inline styles and tables only, as most mail apps ignore the rest.
 */

const colours = { ground: "#2b0a0f", gold: "#e3b552", page: "#f4ead6", card: "#fff9ec", ink: "#3a1416", muted: "#6e4a44", line: "#e2cfae", saffron: "#c8650f" };

export function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** A paragraph of plain text (escaped). */
export const paragraph = (text: string) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.6;color:${colours.ink}">${escapeHtml(text)}</p>`;

/** A gold-on-maroon button. */
export const button = (label: string, href: string) =>
  `<p style="margin:22px 0"><a href="${escapeHtml(href)}" style="display:inline-block;background:${colours.ground};color:${colours.gold};text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:2px;font-size:15px">${escapeHtml(label)}</a></p>`;

/** Two-column rows of label and value, e.g. the order's pieces and totals. */
export type Row = { label: string; value: string; strong?: boolean; detail?: string };

export function table(rows: Row[]) {
  const body = rows
    .map(
      (row) => `<tr>
        <td style="padding:10px 0;border-bottom:1px solid ${colours.line};font-size:15px;color:${colours.ink};${row.strong ? "font-weight:bold;" : ""}">${escapeHtml(row.label)}${row.detail ? `<br><span style="font-size:13px;color:${colours.muted}">${escapeHtml(row.detail)}</span>` : ""}</td>
        <td style="padding:10px 0 10px 16px;border-bottom:1px solid ${colours.line};font-size:15px;color:${colours.ink};text-align:right;white-space:nowrap;vertical-align:top;${row.strong ? "font-weight:bold;" : ""}">${escapeHtml(row.value)}</td>
      </tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:8px 0 18px">${body}</table>`;
}

/** A small heading inside the email. */
export const subheading = (text: string) => `<h2 style="margin:22px 0 6px;font-family:Georgia,'Times New Roman',serif;font-size:19px;color:${colours.ink}">${escapeHtml(text)}</h2>`;

export function storeFooter(store: StoreSettings) {
  const address = [...store.addressLines.filter(Boolean), `${store.city}, ${store.state} ${store.pincode}`].join(", ");
  return [store.phone ? `Call us: ${store.phone}` : null, store.email ? `Email: ${store.email}` : null, address].filter((line): line is string => Boolean(line));
}

/** The whole email, as HTML and as plain text. */
export function renderEmail({ preheader, heading, html, text, store }: { preheader: string; heading: string; html: string; text: string; store: StoreSettings }) {
  const footer = storeFooter(store);
  const site = siteUrl();
  const fullHtml = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(heading)}</title></head>
<body style="margin:0;padding:0;background:${colours.page};font-family:Arial,Helvetica,sans-serif">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${colours.page}"><tr><td align="center" style="padding:24px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
    <tr><td style="background:${colours.ground};padding:22px 28px">
      <a href="${escapeHtml(site)}" style="font-family:Georgia,'Times New Roman',serif;font-size:26px;color:${colours.gold};text-decoration:none;letter-spacing:0.5px">Sarvalaya</a>
    </td></tr>
    <tr><td style="background:${colours.card};padding:28px">
      <h1 style="margin:0 0 16px;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;color:${colours.ink}">${escapeHtml(heading)}</h1>
      ${html}
    </td></tr>
    <tr><td style="padding:18px 28px;font-size:13px;line-height:1.6;color:${colours.muted}">
      ${footer.map(escapeHtml).join("<br>")}
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
  const fullText = `${heading}\n\n${text.trim()}\n\n--\nSarvalaya\n${footer.join("\n")}\n${site}\n`;
  return { html: fullHtml, text: fullText };
}

export const emailColours = colours;
