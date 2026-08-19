import Link from "next/link";

/**
 * ---------------------------------------------------------------------------
 * CONCEPT: not-found.tsx
 * ---------------------------------------------------------------------------
 * Rendered for unmatched URLs and whenever notFound() is thrown, and — the
 * part that matters for SEO — served with a genuine HTTP 404 status so
 * crawlers drop the URL instead of indexing an empty page.
 *
 * Placement: Next uses the nearest not-found.tsx *above the boundary that
 * failed*. Because /products/[slug] sets `dynamicParams = false`, an unknown
 * slug never enters that segment — the router rejects it, and this root file is
 * what renders. A not-found.tsx inside [slug] would be dead code here, so there
 * isn't one.
 *
 * SEO practice: a 404 page should link back into the site. A dead end wastes
 * both the visitor and the crawl.
 */
export default function NotFound() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">We don&apos;t stock that</h1>
      <p className="text-neutral-600 dark:text-neutral-400">
        The page you asked for doesn&apos;t exist or has been retired.
      </p>
      <Link href="/products" className="underline underline-offset-4">
        Browse everything we do stock
      </Link>
    </div>
  );
}
