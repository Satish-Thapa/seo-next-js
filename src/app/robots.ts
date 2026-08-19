import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/**
 * ---------------------------------------------------------------------------
 * SEO: robots.txt
 * ---------------------------------------------------------------------------
 * Served at /robots.txt. It controls CRAWLING, not indexing — a page blocked
 * here can still appear in results (URL only, no snippet) if others link to it.
 * To keep something OUT of the index, let it be crawled and mark it noindex via
 * the `robots` field in that route's metadata.
 *
 * Disallow rules below are the classic e-commerce crawl-budget savers: cart and
 * checkout have nothing to rank, and faceted-filter URLs (?color=&size=&sort=)
 * generate near-infinite duplicate pages if you let crawlers loose on them.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/cart", "/checkout", "/api/", "/*?*sort=", "/*?*filter="],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
