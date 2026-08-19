import { ImageResponse } from "next/og";
import { getProduct } from "@/lib/products";

/**
 * ---------------------------------------------------------------------------
 * CONCEPT: FILE-BASED METADATA + DYNAMIC OG IMAGES
 * ---------------------------------------------------------------------------
 * Naming a file `opengraph-image.tsx` in a route folder is enough — Next
 * generates the image, hosts it at /products/[slug]/opengraph-image, and
 * injects <meta property="og:image"> plus width/height/type/alt into the head
 * of that route. No manual tags.
 *
 * You write JSX (a Satori-supported subset: flexbox only, no grid, no external
 * CSS) and get a PNG. Because the route is statically generated, each image is
 * rendered once at build time.
 *
 * Why bother: a link with a real preview card gets clicked far more than a bare
 * URL, in social feeds and increasingly in search UIs. Cheap CTR.
 */

/**
 * Image routes get their own generateStaticParams — without it Next renders the
 * PNG on demand instead of at build time.
 */
export { generateStaticParams } from "./page";

export const alt = "Product preview";
export const size = { width: 1200, height: 630 }; // the OG standard 1.91:1
export const contentType = "image/png";

export default async function OgImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProduct(slug);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0a0a0a",
          color: "#fafafa",
          padding: 80,
          fontSize: 64,
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 4, opacity: 0.6 }}>
          BREWPOINT
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontWeight: 700, lineHeight: 1.1 }}>
            {product?.name ?? "Product not found"}
          </div>
          {product && (
            // Satori gotcha: any element with more than one child needs an
            // explicit display. Building one string sidesteps it entirely.
            <div style={{ fontSize: 40, opacity: 0.7 }}>
              {`$${product.price.toFixed(2)} · ${product.inStock ? "In stock" : "Sold out"}`}
            </div>
          )}
        </div>
      </div>
    ),
    size,
  );
}
