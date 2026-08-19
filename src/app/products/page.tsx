import type { Metadata } from "next";
import Link from "next/link";
import { getProducts } from "@/lib/products";

/**
 * ---------------------------------------------------------------------------
 * CONCEPT: PER-PAGE METADATA
 * ---------------------------------------------------------------------------
 * This title is merged into the root layout's `template`, producing
 * "All products | Brewpoint". Every indexable page needs its OWN title and
 * description — duplicate metadata across a catalogue is one of the most
 * common e-commerce SEO failures.
 */
export const metadata: Metadata = {
  title: "All products",
  description:
    "Every brewer, grinder and kettle we stock, with prices and availability.",
  alternates: { canonical: "/products" },
};

/**
 * ---------------------------------------------------------------------------
 * CONCEPT: ISR (Incremental Static Regeneration)
 * ---------------------------------------------------------------------------
 * Serve static HTML, but let it go stale after N seconds; the next request
 * after that triggers a background re-render. You get static-file speed with
 * data that self-heals — the right default for a catalogue whose prices and
 * stock change a few times a day.
 *
 * The three rendering modes in one line each:
 *   (no export)             -> static at build time
 *   revalidate = 3600       -> static, refreshed hourly (this page)
 *   dynamic = "force-dynamic" -> rendered on every request (carts, dashboards)
 */
export const revalidate = 3600;

export default async function ProductsPage() {
  const products = await getProducts();

  return (
    <div className="space-y-6">
      {/*
        SEO: breadcrumbs. The visible trail helps users; the matching
        BreadcrumbList JSON-LD (see the detail page) is what turns the plain
        blue URL in search results into "Brewpoint > Products > Hario V60".
      */}
      <nav aria-label="Breadcrumb" className="text-sm text-neutral-500">
        <Link href="/" className="hover:underline">Home</Link>
        <span aria-hidden> / </span>
        <span aria-current="page">Products</span>
      </nav>

      <h1 className="text-3xl font-bold tracking-tight">All products</h1>

      <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
        {products.map((p) => (
          <li key={p.slug} className="py-4">
            <Link href={`/products/${p.slug}`} className="group block">
              <h2 className="font-medium group-hover:underline">{p.name}</h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                {p.description}
              </p>
              <p className="mt-1 text-sm tabular-nums">
                ${p.price.toFixed(2)}{" "}
                <span className={p.inStock ? "text-green-700" : "text-neutral-500"}>
                  {p.inStock ? "In stock" : "Out of stock"}
                </span>
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
