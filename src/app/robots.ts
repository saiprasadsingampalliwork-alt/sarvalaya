import type { MetadataRoute } from "next";
import { siteUrl } from "@/config/site";

/** /robots.txt: crawl the shop, skip the private pages (cart, checkout, orders, search results, wishlist). */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/cart", "/checkout", "/order/", "/api/", "/search", "/wishlist"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
    host: siteUrl(),
  };
}
