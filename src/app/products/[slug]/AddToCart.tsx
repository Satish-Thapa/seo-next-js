"use client";

import { useState } from "react";

/**
 * ---------------------------------------------------------------------------
 * CONCEPT: THE CLIENT BOUNDARY ("use client")
 * ---------------------------------------------------------------------------
 * Everything is a Server Component until a file says "use client". That
 * directive marks the boundary: this file and everything it imports gets
 * bundled and shipped to the browser.
 *
 * Rule of thumb: push "use client" as far DOWN the tree as possible. The page
 * around this button stays server-rendered — this ~1 KB button is the only JS
 * the visitor downloads for the product page.
 *
 * SEO angle: content inside a Client Component is still server-rendered into
 * the initial HTML, so it IS crawlable. What client components cost you is
 * bundle size and hydration time, which show up as INP/LCP regressions in Core
 * Web Vitals. Interactive = client; text = server.
 *
 * Props cross the boundary as JSON, so they must be serialisable — you can pass
 * `name` and `inStock`, but not a function or a Date instance.
 */
export default function AddToCart({
  name,
  inStock,
}: {
  name: string;
  inStock: boolean;
}) {
  const [added, setAdded] = useState(false);

  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={!inStock}
        onClick={() => setAdded(true)}
        className="rounded bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-40 dark:bg-white dark:text-neutral-900"
      >
        {inStock ? "Add to cart" : "Out of stock"}
      </button>
      {/* aria-live announces the change to screen readers without stealing focus. */}
      <p aria-live="polite" className="h-5 text-sm text-green-700">
        {added ? `${name} added to cart` : ""}
      </p>
    </div>
  );
}
