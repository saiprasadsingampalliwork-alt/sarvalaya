import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductInfo, ProductPromises, ProductSpecs } from "@/components/product/product-details";
import { PurchasePanel } from "@/components/product/purchase-panel";
import { SizePicker, SizeProvider, SizedGallery, SizedPrice } from "@/components/product/size-context";
import { BackInStock } from "@/components/product/back-in-stock";
import { Reviews } from "@/components/product/reviews";
import { ShareProduct } from "@/components/product/share-product";
import { RecentlyViewed, TrackRecentlyViewed } from "@/components/saved/recently-viewed";
import { WishlistButton } from "@/components/saved/wishlist-button";
import { absoluteUrl } from "@/config/site";
import { Stars } from "@/components/ui/stars";
import { ProductCard } from "@/components/shop/product-card";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { careParagraphs, deliveryParagraphs, productPromises } from "@/content/product-info";
import { SAMPLE_REVIEWS, reviewKind, sampleRatingSummary, sampleReviews } from "@/content/sample-reviews";
import { getSettings } from "@/lib/settings";
import { getProductBySlug, getRelatedProducts, stockState } from "@/lib/catalog";
import { categoryHref } from "@/lib/shop-params";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    return { title: "Piece not found" };
  }

  return {
    title: product.name,
    description: product.description,
    // The preview picture comes from ./opengraph-image.tsx (photo, name and price).
    openGraph: { type: "website", siteName: "Sarvalaya", title: product.name, description: product.description },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [related, { business, home }] = await Promise.all([getRelatedProducts(product), getSettings()]);
  const state = stockState(product.stock);
  const jsonLd = await productJsonLd(product);
  // Placeholder reviews for now (see content/sample-reviews.ts); never added to the JSON-LD.
  const rating = sampleRatingSummary(product.slug);
  const reviews = sampleReviews(product.slug, product.name, reviewKind(product.category.parent?.slug ?? product.category.slug));

  return (
    <Container className="pt-6 pb-10 sm:pt-8 sm:pb-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd(product)).replace(/</g, "\\u003c") }} />
      <TrackRecentlyViewed slug={product.slug} />
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-cream">
        <ol className="flex flex-wrap items-center gap-x-2">
          <li>
            <Link href="/shop" className="inline-flex min-h-11 items-center hover:text-gold">
              Shop
            </Link>
          </li>
          {[product.category.parent, product.category].map((crumb) =>
            crumb ? (
              <li key={crumb.slug} className="flex items-center gap-x-2">
                <span aria-hidden="true">/</span>
                <Link href={categoryHref(crumb.slug)} className="inline-flex min-h-11 items-center hover:text-gold">
                  {crumb.name}
                </Link>
              </li>
            ) : null,
          )}
        </ol>
      </nav>
      <SizeProvider
        sizes={product.variants.map((variant) => ({
          id: variant.id,
          label: variant.sizeLabel,
          pricePaise: variant.pricePaise,
          mrpPaise: variant.mrpPaise,
          stock: variant.stock,
          weightGrams: variant.weightGrams,
        }))}
      >
      <div className="grid items-start gap-8 lg:grid-cols-2 xl:gap-14">
        {/* The photo stays in view while the details scroll on desktop. */}
        <div className="lg:sticky lg:top-6">
          <SizedGallery images={product.images.map((image) => ({ url: image.url, alt: image.alt, variantId: image.variantId, focus: image.focus }))} name={product.name} />
        </div>
        <div>
          <Link
            href={categoryHref(product.category.slug)}
            className="inline-flex min-h-8 items-center text-xs font-semibold tracking-[0.18em] text-gold uppercase hover:underline"
          >
            {product.category.name}
          </Link>
          {product.badge ? <Badge className="ml-3 align-middle">{product.badge}</Badge> : null}
          <h1 className="mt-1 font-serif text-4xl leading-tight font-bold text-cream sm:text-5xl">{product.name}</h1>
          {home.showSampleReviews ? (
          <a href="#reviews" className="mt-3 inline-flex min-h-8 items-center gap-2 text-sm text-cream/80 hover:text-gold">
            <Stars rating={rating.average} />
            <span className="font-semibold text-cream tabular-nums">{rating.average.toFixed(1)}</span>
            <span className="underline decoration-cream/30 underline-offset-4">
              {rating.count} {rating.count === 1 ? "review" : "reviews"}
            </span>
          </a>
          ) : null}
          <SizedPrice lowStockThreshold={business.lowStockThreshold} />
          <ProductSpecs
            specs={[
              { label: "Deity", value: product.deity },
              { label: "Material", value: product.material },
              { label: product.variants.length > 1 ? "Sizes" : "Size", value: product.sizeLabel },
              { label: "Collection", value: product.category.name },
            ]}
          />
          <SizePicker />
          <PurchasePanel slug={product.slug} />
          {state === "sold-out" ? <BackInStock slug={product.slug} name={product.name} /> : null}
          <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-1 border-t border-line pt-4">
            <WishlistButton slug={product.slug} name={product.name} variant="inline" />
            <ShareProduct url={absoluteUrl(`/product/${product.slug}`)} name={product.name} />
          </div>
          <ProductPromises items={productPromises(business)} />
          <ProductInfo description={product.description} care={careParagraphs} delivery={deliveryParagraphs(business)} />
        </div>
      </div>
      </SizeProvider>
      {home.showSampleReviews ? (
      <section id="reviews" className="mt-20 scroll-mt-8 border-t border-line pt-14" aria-labelledby="reviews-title">
        <SectionHeading id="reviews-title" align="left" eyebrow="REVIEWS" title="What our customers say" />
        <Reviews summary={rating} reviews={reviews} sample={SAMPLE_REVIEWS} />
      </section>
      ) : null}
      {related.length > 0 ? (
        <section className="mt-20 border-t border-line pt-14" aria-labelledby="related-title">
          <SectionHeading id="related-title" align="left" eyebrow="YOU MAY ALSO LIKE" title="Related pieces" />
          <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-5">
            {related.map((item) => (
              <li key={item.id}>
                <ProductCard product={item} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <RecentlyViewed exclude={[product.slug, ...related.map((item) => item.slug)]} className="mt-20 border-t border-line pt-14" />
    </Container>
  );
}

/** The Shop › category › subcategory trail, for Google to show in place of the address. */
function breadcrumbJsonLd(product: NonNullable<Awaited<ReturnType<typeof getProductBySlug>>>) {
  const crumbs = [
    { name: "Shop", url: absoluteUrl("/shop") },
    ...[product.category.parent, product.category].flatMap((crumb) => (crumb ? [{ name: crumb.name, url: absoluteUrl(categoryHref(crumb.slug)) }] : [])),
    { name: product.name, url: absoluteUrl(`/product/${product.slug}`) },
  ];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({ "@type": "ListItem", position: index + 1, name: crumb.name, item: crumb.url })),
  };
}

async function productJsonLd(product: NonNullable<Awaited<ReturnType<typeof getProductBySlug>>>) {
  const headerList = await headers();
  const host = (headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "").split(",")[0]?.trim();
  const proto = (headerList.get("x-forwarded-proto") ?? "http").split(",")[0]?.trim();
  const origin = host ? `${proto}://${host}` : "";
  const pageUrl = `${origin}/product/${product.slug}`;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    sku: product.slug,
    image: product.images.map((image) => (image.url.startsWith("http") ? image.url : `${origin}${image.url}`)),
    // One offer per size, so search engines see each size's price.
    offers:
      product.variants.length > 1
        ? {
            "@type": "AggregateOffer",
            url: pageUrl,
            priceCurrency: "INR",
            lowPrice: (Math.min(...product.variants.map((variant) => variant.pricePaise)) / 100).toFixed(2),
            highPrice: (Math.max(...product.variants.map((variant) => variant.pricePaise)) / 100).toFixed(2),
            offerCount: product.variants.length,
            availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          }
        : {
            "@type": "Offer",
            url: pageUrl,
            priceCurrency: "INR",
            price: (product.pricePaise / 100).toFixed(2),
            availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          },
  };
}
