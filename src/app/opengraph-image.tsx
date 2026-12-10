import { ImageResponse } from "next/og";
import { store } from "@/config/store";
import { OgWordmark, emblemDataUrl, ogColors, ogSize } from "@/lib/og";

export const alt = "Sarvalaya – One stop shop for all your spiritual needs";
export const size = ogSize;
export const contentType = "image/png";

/** The preview for the home page and any page without its own: emblem, wordmark and tagline. */
export default async function Image() {
  const emblem = await emblemDataUrl();

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: ogColors.ground, padding: 28 }}>
        <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 48, border: `2px solid ${ogColors.line}`, padding: "0 60px" }}>
          { }
          <img src={emblem} width={280} height={280} alt="" />
          <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
            <OgWordmark width={620} color={ogColors.gold} />
            <div style={{ display: "flex", fontSize: 34, color: ogColors.cream }}>{store.tagline}</div>
            <div style={{ display: "flex", fontSize: 22, color: ogColors.gold, letterSpacing: 3, textTransform: "uppercase" }}>
              Brass · Copper · Idols · Pooja essentials
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
