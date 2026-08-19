/**
 * ---------------------------------------------------------------------------
 * FAKE PRODUCT "DATABASE"
 * ---------------------------------------------------------------------------
 * ponytail: a plain array instead of a DB. Swap the two functions below for
 * real queries (Prisma/Drizzle/fetch) and nothing else in the app changes —
 * every page already awaits them.
 *
 * SEO note: `slug` is the single most important field here. It becomes the URL
 * (/products/aeropress-go). Keep slugs short, lowercase, hyphenated, keyword-
 * bearing, and NEVER change them once published — a changed URL is a new page
 * to Google and throws away whatever ranking the old one earned.
 */

export type Product = {
  slug: string;
  name: string;
  description: string;      // -> <meta name="description"> and JSON-LD
  price: number;
  currency: string;         // ISO 4217, required by schema.org/Offer
  sku: string;
  brand: string;
  image: string;
  inStock: boolean;
  rating: { value: number; count: number };
  updatedAt: string;        // -> sitemap <lastmod>
};

const PRODUCTS: Product[] = [
  {
    slug: "aeropress-go-travel-press",
    name: "AeroPress Go Travel Press",
    description:
      "A compact 8oz coffee press that brews espresso-style cups in under a minute. Packs into its own mug for travel.",
    price: 39.95,
    currency: "USD",
    sku: "AP-GO-001",
    brand: "AeroPress",
    image: "/products/aeropress.svg",
    inStock: true,
    rating: { value: 4.8, count: 1243 },
    updatedAt: "2026-07-02",
  },
  {
    slug: "hario-v60-ceramic-dripper",
    name: "Hario V60 Ceramic Dripper 02",
    description:
      "Cone-shaped ceramic pour-over dripper with a spiral rib pattern for even extraction. Serves one to four cups.",
    price: 24.5,
    currency: "USD",
    sku: "HA-V60-02",
    brand: "Hario",
    image: "/products/v60.svg",
    inStock: true,
    rating: { value: 4.6, count: 861 },
    updatedAt: "2026-06-18",
  },
  {
    slug: "fellow-stagg-ekg-kettle",
    name: "Fellow Stagg EKG Electric Kettle",
    description:
      "Variable-temperature gooseneck kettle with a precision pour spout, PID control and a 60-minute hold mode.",
    price: 165.0,
    currency: "USD",
    sku: "FE-EKG-BLK",
    brand: "Fellow",
    image: "/products/stagg.svg",
    inStock: false,
    rating: { value: 4.7, count: 2310 },
    updatedAt: "2026-08-01",
  },
];

/** Simulates network/DB latency so `loading.tsx` and streaming are visible. */
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function getProducts(): Promise<Product[]> {
  await delay(300);
  return PRODUCTS;
}

export async function getProduct(slug: string): Promise<Product | undefined> {
  await delay(300);
  return PRODUCTS.find((p) => p.slug === slug);
}
