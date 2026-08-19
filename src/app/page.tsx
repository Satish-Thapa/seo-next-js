import Link from "next/link";
import { getProducts } from "@/lib/products";

/**
 * ---------------------------------------------------------------------------
 * CONCEPT: SERVER COMPONENT + STATIC RENDERING
 * ---------------------------------------------------------------------------
 * This is an async Server Component. It can `await` data directly — no
 * useEffect, no loading state, no API route in between. The data fetch happens
 * on the server and only HTML crosses the wire.
 *
 * Because nothing here reads a request-time API (cookies/headers/searchParams),
 * Next renders this page ONCE at build time and serves the same HTML to
 * everyone. That is the fastest possible response, and fast responses are a
 * documented ranking signal (Core Web Vitals).
 */
export default async function HomePage() {
  const products = await getProducts();

  return (
    <div className="space-y-8">
      {/*
        SEO: exactly one <h1> per page, containing the page's primary keyword.
        Headings must nest without skipping levels (h1 -> h2 -> h3): that
        outline is how crawlers and screen readers understand the page.
      */}
      <h1 className="text-3xl font-bold tracking-tight">
        Specialty coffee gear, chosen not stocked
      </h1>
      <p className="text-neutral-600 dark:text-neutral-400">
        A demo storefront that doubles as a tour of Next.js App Router rendering
        and product-page SEO. Read the comments in <code>src/app</code>.
      </p>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Featured</h2>
        <ul className="space-y-1">
          {products.map((p) => (
            <li key={p.slug}>
              {/* Descriptive anchor text ("Hario V60 Ceramic Dripper") tells
                  Google what the destination is about. "Click here" tells it
                  nothing. */}
              <Link href={`/products/${p.slug}`} className="underline underline-offset-4">
                {p.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
