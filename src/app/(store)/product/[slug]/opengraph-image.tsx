import { ImageResponse } from "next/og";
import { getProductBySlug } from "@/lib/catalog";
import { formatINR } from "@/lib/format-inr";
import { OgWordmark, emblemDataUrl, ogColors, ogImageSource, ogSize } from "@/lib/og";

export const alt = "A piece from Sarvalaya";
export const size = ogSize;
export const contentType = "image/png";

/** The preview when a product is shared: its photo on the left, name, details and price on the right. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  const emblem = await emblemDataUrl();
  const photo = product?.images[0] ? await ogImageSource(product.images[0].url) : null;
  const meta = product ? [product.material, product.sizeLabel].filter(Boolean).join(" · ") : "";
  const name = product?.name ?? "Sarvalaya";

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: ogColors.ground }}>
        {photo ? (
           
          <img src={photo} width={630} height={630} alt="" style={{ objectFit: "cover" }} />
        ) : (
           
          <div style={{ width: 630, height: 630, display: "flex", alignItems: "center", justifyContent: "center", background: ogColors.band }}>
            <img src={emblem} width={360} height={360} alt="" />
          </div>
        )}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 52px" }}>
          <OgWordmark width={300} color={ogColors.gold} />
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex", fontSize: name.length > 22 ? 54 : 64, lineHeight: 1.05, fontWeight: 700, color: ogColors.cream }}>{name}</div>
            {meta ? <div style={{ display: "flex", fontSize: 28, color: "rgba(255,244,222,0.75)" }}>{meta}</div> : null}
            {product ? <div style={{ display: "flex", fontSize: 52, fontWeight: 700, color: ogColors.gold }}>{formatINR(product.pricePaise)}</div> : null}
          </div>
          <div style={{ display: "flex", fontSize: 24, color: "rgba(255,244,222,0.75)" }}>Visakhapatnam · since 1977</div>
        </div>
      </div>
    ),
    size,
  );
}
