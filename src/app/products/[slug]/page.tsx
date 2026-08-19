import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProduct, getProducts } from "@/lib/products";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import AddToCart from "./AddToCart";

/**
 * ===========================================================================
 * DYNAMIC ROUTE: /products/[slug]
 * ===========================================================================
 * The folder name in brackets creates a URL parameter. Everything an
 * e-commerce SEO checklist asks for lives in this one file, so read top to
 * bottom.
 */

/**
 * In Next 15+ `params` is a Promise — the router may stream it in, so you
 * await it. Forgetting the await is the #1 upgrade error.
 */
type Props = { params: Promise<{ slug: string }> };

/**
 * ---------------------------------------------------------------------------
 * CONCEPT: generateStaticParams — SSG for dynamic routes
 * ---------------------------------------------------------------------------
 * Returns the list of slugs to pre-render at build time. Each becomes a static
 * HTML file: no server work, no database hit, instant TTFB for the crawler.
 *
 * A slug NOT in this list is still rendered on demand and then cached (that is
 * `dynamicParams`, true by default). Set `export const dynamicParams = false`
 * to 404 anything unlisted instead.
 *
 * Scale note: with 100k products you don't pre-render all of them. Return your
 * top sellers here and let the long tail render on first request.
 */
export async function generateStaticParams() {
  const products = await getProducts();
  return products.map((p) => ({ slug: p.slug }));
}

/**
 * ---------------------------------------------------------------------------
 * CONCEPT: generateMetadata — per-product <head>, computed on the server
 * ---------------------------------------------------------------------------
 * Runs during rendering, so titles/descriptions/OG tags are in the initial HTML.
 * Next dedupes the `getProduct` call between this function and the component
 * below, so fetching twice costs one request.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);

  // A missing product must not emit an indexable page. `noindex` here plus the
  // 404 status from notFound() below keeps thin/dead URLs out of the index.
  if (!product) {
    return { title: "Product not found", robots: { index: false, follow: false } };
  }

  const url = `${SITE_URL}/products/${product.slug}`;

  return {
    // Front-load the keyword. "Hario V60 Ceramic Dripper 02 | Brewpoint" beats
    // "Buy now! Great deals on ... | Brewpoint".
    title: product.name,

    // ~150-160 chars, written for a human deciding whether to click. Google
    // often rewrites it, but a good one is used verbatim far more often.
    description: `${product.description} $${product.price.toFixed(2)} — ${
      product.inStock ? "in stock and ships free" : "currently out of stock"
    }.`,

    // THE canonical URL for this product. If the same item is reachable at
    // /sale/x or /products/x?utm_source=..., they all point here and the
    // ranking signals consolidate instead of splitting.
    alternates: { canonical: `/products/${product.slug}` },

    openGraph: {
      type: "website", // "product" is not a valid OG type in Next's typing; the
                       // structured data below is what carries product semantics.
      url,
      siteName: SITE_NAME,
      title: product.name,
      description: product.description,
      // The image itself comes from opengraph-image.tsx in this folder — Next
      // wires it up automatically, including width/height/alt tags.
    },
    twitter: {
      card: "summary_large_image",
      title: product.name,
      description: product.description,
    },
  };
}

/** ISR: pricing and stock refresh every 10 minutes without a rebuild. */
export const revalidate = 600;

/**
 * ---------------------------------------------------------------------------
 * CONCEPT + SEO GOTCHA: dynamicParams
 * ---------------------------------------------------------------------------
 * Default `true`: a slug missing from generateStaticParams is still rendered on
 * demand. That sounds harmless until you combine it with streaming — the HTTP
 * headers are flushed with the first chunk, BEFORE the `await` below resolves
 * and calls notFound(). The visitor sees the 404 page; the crawler sees status
 * 200. That is a soft 404, and Google will happily index the empty page.
 *
 * Setting this to `false` makes the router reject unknown slugs before
 * rendering starts, so a real 404 status goes out. Correct choice whenever
 * generateStaticParams knows the whole catalogue.
 *
 * Long catalogue that must render on demand? Keep it `true`, but do the
 * existence check somewhere that runs before the response streams (middleware
 * or a non-streaming parent), or verify the status code yourself:
 *   curl -o /dev/null -w "%{http_code}" https://site.com/products/does-not-exist
 */
export const dynamicParams = false;

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);

  /**
   * CONCEPT: notFound()
   * Throws a special error caught by the nearest not-found.tsx AND — the part
   * that matters for SEO — sends a real HTTP 404. Rendering a pretty "not
   * found" page with a 200 status ("soft 404") makes Google index garbage.
   */
  if (!product) notFound();

  /**
   * -------------------------------------------------------------------------
   * SEO: STRUCTURED DATA (JSON-LD, schema.org/Product)
   * -------------------------------------------------------------------------
   * This is what earns rich results — the price, star rating and availability
   * shown under your listing in Google. Rules that actually bite:
   *   - Every value must match what a user sees on the page. Mismatches are a
   *     manual-action offence, not a warning.
   *   - `priceValidUntil`, `sku` and `brand` are strongly recommended for
   *     Merchant listings.
   *   - Validate with the Rich Results Test before shipping.
   * Injecting it as a <script> tag in a Server Component means it is in the
   * static HTML — no client JS involved.
   */
  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    sku: product.sku,
    brand: { "@type": "Brand", name: product.brand },
    // Google wants the product photo here, not a marketing card. Absolute URL.
    image: [`${SITE_URL}${product.image}`],
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: product.rating.value,
      reviewCount: product.rating.count,
    },
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}/products/${product.slug}`,
      priceCurrency: product.currency,
      price: product.price,
      availability: product.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  };

  /** Second schema: the breadcrumb trail Google renders in place of the URL. */
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Products", item: `${SITE_URL}/products` },
      { "@type": "ListItem", position: 3, name: product.name },
    ],
  };

  return (
    <article className="space-y-6">
      {/* ponytail: one script tag, two graphs. JSON.stringify is the sanitiser —
          never interpolate user text into a script without it. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([productLd, breadcrumbLd]),
        }}
      />

      <nav aria-label="Breadcrumb" className="text-sm text-neutral-500">
        <Link href="/" className="hover:underline">Home</Link>
        <span aria-hidden> / </span>
        <Link href="/products" className="hover:underline">Products</Link>
        <span aria-hidden> / </span>
        <span aria-current="page">{product.name}</span>
      </nav>

      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{product.name}</h1>
        <p className="text-sm text-neutral-500">
          {product.brand} · SKU {product.sku}
        </p>
      </header>

      {/*
        -------------------------------------------------------------------
        CONCEPT + SEO: next/image
        -------------------------------------------------------------------
        - `width`/`height` are required so the browser reserves the space
          before the file arrives. That kills layout shift (CLS), one of the
          three Core Web Vitals.
        - `priority` disables lazy-loading for this one image. The main
          product shot is almost always the LCP element, and lazy-loading your
          LCP element is the most common self-inflicted Core Web Vitals wound.
          Use it on exactly one image per page.
        - `alt` is not optional and not a keyword dump: describe the product as
          you would to someone who cannot see it. It is what ranks the image in
          Google Images — a real traffic source for physical products — and
          what a screen reader announces.
        - `sizes` tells Next which widths to generate and the browser which to
          download, so phones don't fetch a 1200px file.
      */}
      <Image
        src={product.image}
        alt={`${product.name} on a plain background`}
        width={800}
        height={800}
        priority
        sizes="(max-width: 768px) 100vw, 640px"
        className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800"
      />

      <p className="text-neutral-700 dark:text-neutral-300">{product.description}</p>

      <div className="flex items-center gap-4">
        <p className="text-2xl font-semibold tabular-nums">
          ${product.price.toFixed(2)}
        </p>
        <p className={product.inStock ? "text-green-700" : "text-neutral-500"}>
          {product.inStock ? "In stock" : "Out of stock"}
        </p>
      </div>

      <p className="text-sm text-neutral-500">
        Rated {product.rating.value} out of 5 by {product.rating.count} buyers
      </p>

      {/* The only interactive bit — see AddToCart.tsx for the server/client
          boundary explanation. */}
      <AddToCart name={product.name} inStock={product.inStock} />
    </article>
  );
}
