/**
 * One place for the canonical origin.
 *
 * SEO: absolute URLs matter. Open Graph, Twitter cards, JSON-LD and the sitemap
 * all require fully-qualified URLs — a relative "/products/x" is silently
 * ignored by crawlers and social scrapers. Setting `metadataBase` in the root
 * layout lets Next resolve relative metadata URLs against this origin for you.
 */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const SITE_NAME = "Brewpoint";
