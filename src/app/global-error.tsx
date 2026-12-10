"use client";

/**
 * Last resort, when even the site's frame (header, footer, fonts) fails. It renders its own
 * page, so the colours are written in directly rather than taken from the site's stylesheet.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#2B0A0F", color: "#FFF4DE", fontFamily: "Georgia, serif", textAlign: "center", padding: 24 }}>
        <title>Something went wrong · Sarvalaya</title>
        <main>
          <p style={{ color: "#E3B552", letterSpacing: "0.2em", textTransform: "uppercase", fontSize: 14, fontFamily: "Arial, sans-serif" }}>Sarvalaya</p>
          <h1 style={{ fontSize: 40, margin: "12px 0" }}>The shop didn’t load</h1>
          <p style={{ fontSize: 18, opacity: 0.85, maxWidth: 460, lineHeight: 1.5, fontFamily: "Arial, sans-serif" }}>It’s a problem on our side. Please try again in a moment.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ marginTop: 24, minHeight: 44, padding: "0 28px", background: "#E3B552", color: "#2B0A0F", border: 0, borderRadius: 2, fontSize: 16, fontWeight: 600, cursor: "pointer" }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
