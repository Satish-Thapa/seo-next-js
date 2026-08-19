# Brewpoint — Next.js App Router + product SEO demo

A three-product storefront whose real payload is the comments. Every file in
`src/app` explains one Next.js concept and the SEO practice that rides on it.

**[CONCEPTS.md](./CONCEPTS.md)** is the reference: rendering modes and ISR in
depth, then every SEO practice ranked into tiers by actual impact.

```bash
npm run dev     # http://localhost:3000
npm run build   # watch the render-mode table it prints
npm start
```

Node 18.18+ required (this machine's default `node` is 16 — use `nvm use 20`).

## Where each concept lives

| File | Next.js concept | SEO practice |
|---|---|---|
| `src/app/layout.tsx` | Root layout, Server Components | `metadataBase`, title template, canonical, `lang` |
| `src/app/page.tsx` | Static rendering, `async` components | One `<h1>`, descriptive anchor text |
| `src/app/products/page.tsx` | ISR via `export const revalidate` | Unique title/description per page, breadcrumbs |
| `src/app/products/loading.tsx` | `loading.tsx` = automatic Suspense | Streaming without hiding content from crawlers |
| `src/app/products/[slug]/page.tsx` | Dynamic routes, `generateStaticParams`, `generateMetadata`, `notFound()`, `dynamicParams` | JSON-LD Product + BreadcrumbList, canonical, real 404s, `next/image` |
| `src/app/products/[slug]/AddToCart.tsx` | `"use client"` boundary | Keeping JS off the page for Core Web Vitals |
| `src/app/products/[slug]/opengraph-image.tsx` | File-based metadata, `ImageResponse` | Social preview cards |
| `src/app/sitemap.ts` | `MetadataRoute.Sitemap` | Sitemap generated from the same data as the pages |
| `src/app/robots.ts` | `MetadataRoute.Robots` | Crawl budget, faceted-URL traps |
| `src/app/not-found.tsx` | `not-found.tsx` | 404 status, not a soft 404 |

## The three rendering modes

```
(nothing exported)          static at build time          — marketing pages
export const revalidate = N static, re-rendered after N s — catalogues (used here)
export const dynamic = "force-dynamic"  per request       — cart, account, search
```

Anything that reads `cookies()`, `headers()` or `searchParams` becomes dynamic
automatically. On a product page that is usually a mistake — it turns a
cacheable page into a server render on every crawl.

## Verify it yourself

```bash
npm run build && npm start

curl -s localhost:3000/products/hario-v60-ceramic-dripper | grep -o 'application/ld+json.*'
curl -s localhost:3000/sitemap.xml
curl -s localhost:3000/robots.txt
curl -o /dev/null -w '%{http_code}\n' localhost:3000/products/does-not-exist   # must be 404
```

That last one catches the bug this demo originally shipped with: with streaming
plus `dynamicParams = true`, headers flush before `notFound()` runs, so a
missing product returns **200 with a 404 page** — a soft 404 Google will index.
See the comment on `dynamicParams` in the product page.

Then paste a product URL into Google's Rich Results Test and Search Console's
URL Inspection. Structured data that validates in neither is decoration.

## What this demo deliberately skips

No cart persistence, no payments, no CMS, no i18n, no `next/font` — none of
them teach anything the files above don't. Product data is an array in
`src/lib/products.ts`; swap the two exported functions for real queries and no
page changes.
