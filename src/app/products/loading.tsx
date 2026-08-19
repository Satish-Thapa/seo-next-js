/**
 * ---------------------------------------------------------------------------
 * CONCEPT: loading.tsx = automatic Suspense boundary
 * ---------------------------------------------------------------------------
 * Dropping this file next to a page makes Next wrap that page in <Suspense>
 * with this as the fallback. The shell (layout + nav) streams immediately while
 * the page's data resolves.
 *
 * Why it matters for SEO: it improves perceived load and First Contentful
 * Paint. Note the crawler still receives the FULL final HTML — streaming is not
 * client-side rendering, so nothing is hidden from Googlebot.
 */
export default function Loading() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading products">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-16 animate-pulse rounded bg-neutral-100 dark:bg-neutral-900" />
      ))}
    </div>
  );
}
