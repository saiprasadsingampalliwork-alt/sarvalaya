/**
 * Spotting likely typos in the part of an email after the @ ("gmial.com", "gmail.co",
 * "yaho.com") and suggesting the common provider instead. Only a suggestion: any well-formed
 * address is still accepted.
 */
const common = ["gmail.com", "yahoo.com", "yahoo.co.in", "outlook.com", "hotmail.com", "rediffmail.com", "icloud.com"];

/** Real providers that look like typos of the common ones, so they're never "corrected". */
const known = new Set([
  ...common,
  "mail.com",
  "email.com",
  "gmx.com",
  "ymail.com",
  "yahoo.in",
  "live.com",
  "live.in",
  "msn.com",
  "me.com",
  "mac.com",
  "aol.com",
  "zoho.com",
  "zohomail.in",
  "proton.me",
  "protonmail.com",
  "outlook.in",
  "hotmail.co.in",
  "rediff.com",
  "googlemail.com",
]);

/** Edits between two words, counting a swap of neighbouring letters as one. */
function distance(a: string, b: string) {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

/** The corrected address if the domain looks mistyped, else null. */
export function suggestEmail(email: string): string | null {
  const value = email.trim();
  const at = value.lastIndexOf("@");
  if (at < 1 || at === value.length - 1) return null;
  const domain = value.slice(at + 1).toLowerCase();
  if (known.has(domain)) return null;

  // Gmail has one address only: "gmail.co.in", "gmail.in" and the like are always mistakes.
  if (domain === "gmail" || domain.startsWith("gmail.")) return `${value.slice(0, at + 1)}gmail.com`;

  // "name@gmail" with nothing after it.
  const bare = common.find((provider) => provider.split(".")[0] === domain);
  if (bare) return `${value.slice(0, at + 1)}${bare}`;

  let best: string | null = null;
  let bestDistance = 3;
  for (const provider of common) {
    const edits = distance(domain, provider);
    if (edits < bestDistance) {
      best = provider;
      bestDistance = edits;
    }
  }
  return best && bestDistance <= 2 ? `${value.slice(0, at + 1)}${best}` : null;
}
