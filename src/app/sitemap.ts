import type { MetadataRoute } from "next";
import { getProducts } from "@/lib/products";
import { SITE_URL } from "@/lib/site";

/**
 * ---------------------------------------------------------------------------
 * SEO: sitemap.xml, generated from the same data as the pages
 * ---------------------------------------------------------------------------
 * `app/sitemap.ts` is served at /sitemap.xml. Because it reads the product list
 * directly, it can never drift out of sync with what actually exists — the
 * failure mode of every hand-maintained sitemap.
 *
 * What a sitemap does and doesn't do:
 *   - DOES: tell Google URLs exist, especially ones with few internal links,
 *     and hint when they last changed so recrawls are cheap.
 *   - DOESN'T: guarantee indexing, or override robots.txt / noindex.
 * Only list canonical, indexable, 200-status URLs. Never list a redirect, a
 * noindexed page, or a filtered variant.
 *
 * Over 50,000 URLs (or 50 MB)? Split with `generateSitemaps()` and let Next
 * emit a sitemap index.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getProducts();

  return [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1, // relative to YOUR other pages only; Google largely ignores it
    },
    {
      url: `${SITE_URL}/products`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.8,
    },
    ...products.map((p) => ({
      url: `${SITE_URL}/products/${p.slug}`,
      // A truthful lastmod earns faster recrawls; bumping it on every deploy
      // teaches Google to ignore the field.
      lastModified: new Date(p.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
