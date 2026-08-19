# Concepts & SEO — reference

Two halves:

1. **[Next.js concepts](#part-1--nextjs-concepts-required)** — what you must understand to ship this app, rendering modes and ISR in depth.
2. **[SEO ranked by impact](#part-2--seo-ranked-by-impact)** — tiers, highest leverage first, so you know what to fix on Monday and what to ignore.

Every row links to the file in this repo where it is implemented.

---

## Glossary — every acronym in this document

### Rendering

| Short | Full form | One line |
|---|---|---|
| **SSG** | Static Site Generation | HTML built once at build time |
| **ISR** | Incremental Static Regeneration | static HTML that expires and re-builds itself in the background |
| **SSR** | Server-Side Rendering | HTML built fresh on every request |
| **CSR** | Client-Side Rendering | HTML built in the browser by JavaScript, after load |
| **SWR** | stale-while-revalidate | serve the old copy instantly, refresh it behind the scenes — the caching pattern ISR implements |
| **RSC** | React Server Components | components that run only on the server and ship 0 KB of JavaScript |
| **PPR** | Partial Prerendering | a static shell streamed immediately with dynamic holes filled in after |

### SEO & measurement

| Short | Full form | One line |
|---|---|---|
| **SEO** | Search Engine Optimization | making pages findable and rankable in search results |
| **SERP** | Search Engine Results Page | the page of results itself |
| **CTR** | Click-Through Rate | share of people who see your result and click it |
| **CWV** | Core Web Vitals | Google's three user-experience metrics: LCP, INP, CLS |
| **LCP** | Largest Contentful Paint | when the biggest visible element finishes rendering — target **< 2.5 s** |
| **INP** | Interaction to Next Paint | how fast the page responds to a tap or click — target **< 200 ms** |
| **CLS** | Cumulative Layout Shift | how much content jumps around while loading — target **< 0.1** |
| **TTFB** | Time To First Byte | how long the server takes to start replying |
| **FCP** | First Contentful Paint | when *anything* first appears on screen |
| **GSC** | Google Search Console | Google's own report on how it crawls and indexes your site |

### Markup & protocol

| Short | Full form | One line |
|---|---|---|
| **JSON-LD** | JavaScript Object Notation for Linked Data | the `<script>` format Google reads for structured data |
| **OG** | Open Graph | the `og:` meta tags that build link-preview cards |
| **HTTP** | HyperText Transfer Protocol | how the browser and server talk; carries the status codes below |
| **200** | `OK` | the page exists — required for indexing |
| **301** | `Moved Permanently` | this URL has a new home; pass the ranking to it |
| **302** | `Found` (temporary redirect) | do **not** use for a permanent move — rankings don't transfer |
| **404** | `Not Found` | the page doesn't exist — required so crawlers drop dead URLs |
| **soft 404** | — | a "not found" page served with status **200**. The bug this repo fixes. |
| **hreflang** | *hypertext reference language* attribute | tells Google which language/region version of a page to show |
| **canonical** | — | the `<link rel="canonical">` naming the one true URL for duplicated content |
| **SKU** | Stock Keeping Unit | your internal product identifier |
| **XML** | eXtensible Markup Language | the format `sitemap.xml` and `robots.txt` companions use |

### Stack

| Short | Full form |
|---|---|
| **API** | Application Programming Interface |
| **CMS** | Content Management System |
| **DB** | Database |
| **UI** | User Interface |
| **HTML** | HyperText Markup Language |
| **CSS** | Cascading Style Sheets |
| **JS / TS** | JavaScript / TypeScript |
| **URL** | Uniform Resource Locator |
| **YAGNI** | You Aren't Gonna Need It |

---

# Part 1 — Next.js concepts (required)

## 1.1 The rendering modes

Five modes. You pick per route, and the choice is the single biggest performance
and SEO decision in the app.

| Mode | How you trigger it | When it runs | Cost per request | Use for | Example in this repo |
|---|---|---|---|---|---|
| **Static (SSG — Static Site Generation)** | default — export nothing | build time, once | serve a file | marketing, docs, about | [`src/app/page.tsx`](src/app/page.tsx) — no `revalidate`, no `dynamic` |
| **ISR — Incremental Static Regeneration** | `export const revalidate = N` | build, then re-render in background after N seconds | serve a file | **catalogues, product pages, blogs** | [`products/page.tsx:35`](src/app/products/page.tsx#L35) (1h) · [`[slug]/page.tsx:98`](src/app/products/[slug]/page.tsx#L98) (10m) |
| **On-demand ISR** (targeted regeneration) | `revalidatePath()` / `revalidateTag()` from a Server Action or webhook | when your CMS/DB says so | serve a file | prices and stock that must be exact | not in the demo — snippet in [§1.2](#on-demand-revalidation-the-better-half-of-isr) |
| **Dynamic (SSR — Server-Side Rendering)** | `export const dynamic = "force-dynamic"`, or touch `cookies()`/`headers()`/`searchParams` | every request | full render | cart, account, personalised search | not in the demo — nothing here should be dynamic; see [the trap](#the-accidental-dynamic-trap) |
| **Client (CSR — Client-Side Rendering)** | `"use client"` + `useEffect` fetch | in the browser, after hydration | JS download + hydrate + fetch | nothing that needs to rank | [`AddToCart.tsx:1`](src/app/products/[slug]/AddToCart.tsx#L1) — interactive only, data still comes from the server |

`npm run build` prints which mode each route got. Read that table every build —
it is how you catch a page that silently went dynamic.

```
○  (Static)   prerendered as static content
●  (SSG)      prerendered as static HTML (uses generateStaticParams)
ƒ  (Dynamic)  server-rendered on demand
```

### The accidental-dynamic trap

A page becomes dynamic the moment it reads a request-time API. There is no
warning; you just lose your static cache.

Anything in this list flips the route to `ƒ`:

- `cookies()`, `headers()`, `draftMode()`, `connection()`
- reading `searchParams` in a page
- `fetch(url, { cache: "no-store" })`
- `export const dynamic = "force-dynamic"`

On a product page this is almost always a mistake. If you need one dynamic
fragment (a live stock counter, a personalised banner), isolate it in a child
component wrapped in `<Suspense>` so the rest of the page stays static.

---

## 1.2 ISR in depth

**ISR — Incremental Static Regeneration** = static files that expire and heal
themselves. It is *stale-while-revalidate* (SWR) at the page level.

```ts
// src/app/products/[slug]/page.tsx
export const revalidate = 600; // seconds
```

### What actually happens

```
t=0      build           → HTML written to disk, timer starts
t=0-600  request         → cached HTML served instantly. Nobody waits.
t=601    request  (1st)  → cached (STALE) HTML served instantly,
                           AND a background re-render is kicked off
t=602    request  (2nd)  → fresh HTML served, timer resets
```

The key property: **no visitor ever waits for the regeneration.** The first
request after expiry still gets the stale page immediately. That is what makes
ISR different from "cache for 600 seconds then block".

### Choosing the number

| Data | `revalidate` | Why |
|---|---|---|
| Marketing copy | omit (pure static) | changes on deploy |
| Category listing | `3600` | new products a few times a day |
| Product page | `600` | price/stock drift is tolerable for 10 min |
| Price that must be exact | on-demand only | see below |
| Anything personalised | not ISR at all | it is per-user; use dynamic |

Rule of thumb: **the longest staleness you can defend to the person who owns
the data.** Then verify — showing "In stock" for something sold out an hour ago
is a refund, not a caching detail.

### On-demand revalidation (the better half of ISR)

Time-based revalidation guesses. On-demand knows. Wire your CMS or admin panel
to purge exactly what changed:

```ts
// app/api/revalidate/route.ts — call this from your CMS webhook
import { revalidatePath, revalidateTag } from "next/cache";

export async function POST(req: Request) {
  const { slug, secret } = await req.json();
  if (secret !== process.env.REVALIDATE_SECRET) {
    return new Response("nope", { status: 401 });   // always guard this route
  }
  revalidatePath(`/products/${slug}`);              // one page
  revalidatePath("/products");                      // and the listing it appears on
  return Response.json({ revalidated: true });
}
```

`revalidateTag("products")` does the same by label if you tagged your fetches —
better when one change invalidates many pages.

Best practice is **both**: on-demand for correctness, a long `revalidate` as the
safety net for when a webhook is missed.

### ISR + `generateStaticParams`

ISR composes with dynamic routes. `generateStaticParams` decides which slugs get
pre-rendered at build; `revalidate` decides how long each stays fresh.

```ts
export async function generateStaticParams() {
  const products = await getProducts();
  return products.map((p) => ({ slug: p.slug }));   // 3 products → 3 HTML files
}
```

At 100k products you do not pre-render everything — a 6-hour build is its own
outage. Return your top sellers and let `dynamicParams: true` render the long
tail on first request, after which it is cached like any other ISR page.

### `dynamicParams` — the SEO landmine

| Value | Unknown slug behaviour | Status code |
|---|---|---|
| `true` (default) | renders on demand, caches the result | **200, even for a 404 page, if the route streams** |
| `false` | router rejects it before rendering | **404** ✅ |

Why: with streaming, HTTP headers flush with the first chunk — *before* your
`await getProduct()` resolves and calls `notFound()`. The user sees a 404 page;
Googlebot sees `200 OK` and indexes an empty page. That is a **soft 404**, and
it is the single most common Next.js e-commerce SEO bug.

This repo sets `dynamicParams = false` for exactly that reason. If you must keep
it `true`, check the existence before the response streams (middleware, or a
non-streaming parent) — and verify:

```bash
curl -o /dev/null -w '%{http_code}\n' https://yoursite.com/products/does-not-exist
# must print 404
```

### What breaks ISR

- Deploying wipes the cache on most platforms — first hit after deploy is a render.
- Self-hosting multiple instances needs shared cache storage, or each pod caches separately.
- `cookies()` anywhere in the tree kills it silently. Check the build table.

---

## 1.3 Server vs Client Components

Everything is a Server Component until a file says `"use client"`.

| | Server Component (default) | Client Component |
|---|---|---|
| Runs | on server only | server (for HTML) **then** browser (hydration) |
| Ships JS | 0 KB | its code + imports |
| Can | `await` a DB/fetch, read secrets | `useState`, `onClick`, browser APIs |
| Cannot | `useState`, event handlers | `await` data directly, touch secrets |

**Push `"use client"` as far down the tree as possible.** In this repo the whole
product page is server-rendered and only the ~1 KB `AddToCart` button is a
Client Component.

Props crossing the boundary are serialised as JSON — pass strings, numbers and
plain objects; not functions, class instances or Dates.

**SEO (Search Engine Optimization) note:** Client Component output *is* still server-rendered into the initial
HTML, so it is crawlable. What client components cost you is bundle size and
hydration time — which shows up as INP and LCP, i.e. Core Web Vitals.

---

## 1.4 Data fetching & caching

In Next 15+, `fetch` is **not** cached by default. You opt in:

```ts
fetch(url)                                   // not cached, re-fetched each render
fetch(url, { next: { revalidate: 3600 } })   // cached 1 hour
fetch(url, { next: { tags: ["products"] } }) // cached, purge with revalidateTag
fetch(url, { cache: "force-cache" })         // cached indefinitely
fetch(url, { cache: "no-store" })            // never cached → makes the route dynamic
```

Non-`fetch` data (Prisma, Drizzle, the filesystem) is not cached by anything.
Wrap it yourself:

```ts
import { unstable_cache } from "next/cache";
const getProducts = unstable_cache(
  async () => db.product.findMany(),
  ["products"],                          // cache key
  { revalidate: 3600, tags: ["products"] },
);
```

Next 16 adds the `"use cache"` directive with `cacheLife` / `cacheTag`, behind
the `cacheComponents` config flag. It is the intended replacement for
`unstable_cache`. This demo doesn't enable it — one flag, one concept, and
`revalidate` teaches the model more clearly.

**Request deduplication** is separate and automatic: calling `getProduct(slug)`
in both `generateMetadata` and the page component during one render performs one
underlying request. Fetch freely in the components that need the data instead of
prop-drilling it down.

---

## 1.5 Routing & file conventions

| File | Job | Notes |
|---|---|---|
| [`layout.tsx`](src/app/layout.tsx) | wraps a segment, persists across navigation | root one owns `<html>`/`<body>`; does **not** re-render on route change |
| [`page.tsx`](src/app/page.tsx) | the route's UI | makes the segment publicly routable |
| [`loading.tsx`](src/app/products/loading.tsx) | automatic `<Suspense>` fallback | shell streams instantly while data resolves |
| `error.tsx` | error boundary | must be `"use client"` |
| [`not-found.tsx`](src/app/not-found.tsx) | 404 UI | serves a real 404 status — nearest one **above the failing boundary** wins |
| `route.ts` | API endpoint | can't share a folder with `page.tsx` |
| [`[slug]`](src/app/products/[slug]/page.tsx) | dynamic segment | `params` is a **Promise** — `await` it (Next 15+) |
| `[...slug]` | catch-all | `/a/b/c` → `{ slug: ["a","b","c"] }` |
| `(group)` | route group | organises folders without adding a URL segment |

`<Link>` renders a real `<a href>` — crawlers follow it, so internal linking (a
major ranking lever) keeps working — and prefetches the route when it scrolls
into view.

---

## 1.6 Metadata APIs

| API | Use when | File here |
|---|---|---|
| `export const metadata` | values known at build | [`layout.tsx:27`](src/app/layout.tsx#L27) · [`products/page.tsx:14`](src/app/products/page.tsx#L14) |
| `export async function generateMetadata()` | values depend on `params`/data | [`[slug]/page.tsx:51`](src/app/products/[slug]/page.tsx#L51) |
| `sitemap.ts` | → `/sitemap.xml` | [`app/sitemap.ts`](src/app/sitemap.ts) |
| `robots.ts` | → `/robots.txt` | [`app/robots.ts`](src/app/robots.ts) |
| `opengraph-image.tsx` | generated PNG + auto-injected tags | [`[slug]/opengraph-image.tsx`](src/app/products/[slug]/opengraph-image.tsx) |

Metadata merges down the tree: children override, they don't replace. Set
`metadataBase` once in the root layout and every relative URL below resolves
against it.

Both run **on the server, during render** — so the tags are in the initial HTML.
Never set meta tags with `useEffect`; a crawler may never run your JS.

---

# Part 2 — SEO ranked by impact

Ranked by what actually moves rankings, highest first. Work top-down. **Tier 4
work while Tier 0 is broken is wasted work** — and Tier 4 is where most teams
spend their time.

---

## Tier 0 — Prerequisites (binary: pass, or nothing else counts)

If any of these fail, the page cannot rank at all. Check these first, always.

| # | Requirement | How to verify | This repo |
|---|---|---|---|
| 0.1 | Page returns **200** | `curl -o /dev/null -w '%{http_code}'` | ✅ |
| 0.2 | Missing pages return **404**, not 200 | same curl on a bogus slug | ✅ [`[slug]/page.tsx:119`](src/app/products/[slug]/page.tsx#L119) |
| 0.3 | Not blocked in `robots.txt` | `/robots.txt` | ✅ [`app/robots.ts:22`](src/app/robots.ts#L22) |
| 0.4 | No stray `noindex` | `curl \| grep 'name="robots"'` | ✅ [`layout.tsx:58`](src/app/layout.tsx#L58) |
| 0.5 | Content in the **initial HTML** | `curl` the URL, look for your `<h1>` | ✅ every page is a Server Component — [`[slug]/page.tsx:121`](src/app/products/[slug]/page.tsx#L121) |
| 0.6 | One self-referencing **canonical** | `grep 'rel="canonical"'` | ✅ [`[slug]/page.tsx:77`](src/app/products/[slug]/page.tsx#L77) |
| 0.7 | Stable URLs — never rename a live slug | — | ✅ [`src/lib/products.ts`](src/lib/products.ts) — slug is the ID |

> **0.5 is why the App Router matters.** A client-rendered SPA gives the crawler
> an empty `<div id="root">` and hopes Google's second-pass rendering shows up.
> Server rendering removes the gamble.

> **0.7:** changing a URL creates a *new* page as far as Google is concerned and
> discards everything the old one earned. If you must change one, ship a **301**.

---

## Tier 1 — Highest impact (this is where rankings are won)

| # | Practice | Why it ranks | Where |
|---|---|---|---|
| 1.1 | **Content that matches search intent** | The whole game. No technical work substitutes for it. | your copy |
| 1.2 | **Unique title per page**, keyword front-loaded, ≤60 chars | Strongest single on-page signal | [`layout.tsx:31`](src/app/layout.tsx#L31) template · [`[slug]/page.tsx:66`](src/app/products/[slug]/page.tsx#L66) |
| 1.3 | **One `<h1>`** stating the page topic | Confirms topic; heading outline drives comprehension | [`page.tsx:27`](src/app/page.tsx#L27) · [`[slug]/page.tsx:204`](src/app/products/[slug]/page.tsx#L204) |
| 1.4 | **Internal linking** with descriptive anchor text | Distributes authority; "click here" transmits nothing | [`page.tsx:43`](src/app/page.tsx#L43) · [`products/page.tsx:58`](src/app/products/page.tsx#L58) |
| 1.5 | **Flat architecture** — every product ≤3 clicks from home | Deep pages get crawled rarely and rank worse | `/` → `/products` → `/products/[slug]` — [`src/app/`](src/app) |
| 1.6 | **Unique product copy**, not the manufacturer's | Thousands of stores paste the same paragraph; none of them rank for it | [`src/lib/products.ts`](src/lib/products.ts) |
| 1.7 | **Mobile-first** | Google indexes the mobile version. Full stop. | responsive Tailwind — [`layout.tsx:68`](src/app/layout.tsx#L68) |

---

## Tier 2 — High impact for e-commerce specifically

| # | Practice | Why | Where |
|---|---|---|---|
| 2.1 | **`Product` JSON-LD** (JavaScript Object Notation for Linked Data) — price, availability, SKU, brand, rating | Earns rich results: stars and price under your listing. Huge CTR lift. | [`[slug]/page.tsx:147`](src/app/products/[slug]/page.tsx#L147) |
| 2.2 | **Structured data must match visible content** | Mismatch is a *manual action*, not a warning. Never mark up a rating you don't show. | one source: [`src/lib/products.ts`](src/lib/products.ts) |
| 2.3 | **Canonical strategy for facets & variants** | `?color=red&sort=price` generates near-infinite duplicates that split your signals | [`[slug]/page.tsx:77`](src/app/products/[slug]/page.tsx#L77) + [`robots.ts:22`](src/app/robots.ts#L22) |
| 2.4 | **Don't let crawlers into filter URLs** | Crawl budget burned on 40,000 filter permutations means your new products go unindexed | [`robots.ts:22`](src/app/robots.ts#L22) |
| 2.5 | **Image `alt` text**, written for a human | Google Images is real traffic for physical products | [`[slug]/page.tsx:230`](src/app/products/[slug]/page.tsx#L230) |
| 2.6 | **Handle out-of-stock properly** — keep the page, mark `OutOfStock` | Deleting it throws away the ranking; 404ing seasonal stock is self-harm | [`[slug]/page.tsx:166`](src/app/products/[slug]/page.tsx#L166) |
| 2.7 | **Breadcrumbs + `BreadcrumbList`** | Replaces the raw URL in results with a readable trail | [`[slug]/page.tsx:176`](src/app/products/[slug]/page.tsx#L176) markup · [`:195`](src/app/products/[slug]/page.tsx#L195) visible |
| 2.8 | **Reviews on-page** | Content depth, freshness, long-tail queries, and the star rating | [`[slug]/page.tsx:156`](src/app/products/[slug]/page.tsx#L156) |

---

## Tier 3 — Medium impact (tiebreakers, and they compound)

| # | Practice | Reality check | Where |
|---|---|---|---|
| 3.1 | **Core Web Vitals (CWV)** — LCP (Largest Contentful Paint), INP (Interaction to Next Paint), CLS (Cumulative Layout Shift) | A confirmed ranking signal, but a weak one. Wins ties; won't beat better content. | [`[slug]/page.tsx:98`](src/app/products/[slug]/page.tsx#L98) + Server Components + `next/image` |
| 3.2 | **LCP** (Largest Contentful Paint): `priority` on the main product image | Lazy-loading your LCP element is the most common self-inflicted CWV wound | [`[slug]/page.tsx:233`](src/app/products/[slug]/page.tsx#L233) |
| 3.3 | **CLS** (Cumulative Layout Shift): always set image `width`/`height` | `next/image` enforces this | [`[slug]/page.tsx:228`](src/app/products/[slug]/page.tsx#L228) |
| 3.4 | **INP** (Interaction to Next Paint): ship less JavaScript | Fewer Client Components, pushed down the tree | [`AddToCart.tsx:1`](src/app/products/[slug]/AddToCart.tsx#L1) — the only one |
| 3.5 | **`sitemap.xml`**, generated from your data | Helps discovery; does **not** cause indexing. Only list canonical, 200, indexable URLs. | [`app/sitemap.ts`](src/app/sitemap.ts) |
| 3.6 | Truthful `lastmod` | Bumping it every deploy teaches Google to ignore the field | [`sitemap.ts:43`](src/app/sitemap.ts#L43) |
| 3.7 | **Clean, readable URLs** | Minor direct effect; real effect on CTR and links | [`src/lib/products.ts`](src/lib/products.ts) — `slug` is the URL |
| 3.8 | **Pagination** — real links, self-canonical per page | Infinite scroll with no crawlable links hides your catalogue | not in this demo |
| 3.9 | **`hreflang`** (language/region targeting) if multi-region | Mandatory if you have `/uk/` and `/us/`, irrelevant otherwise | not in the demo — `alternates.languages` |

---

## Tier 4 — Low direct impact (still do them — they're nearly free)

| # | Practice | Honest assessment |
|---|---|---|
| 4.1 | **Meta description** | **Not a ranking factor.** Affects CTR, and Google rewrites it ~70% of the time. Write it for the human; don't agonise. |
| 4.2 | **Open Graph (OG) / Twitter cards** | Zero ranking effect. Real effect on shares and clicks, which produce links, which *are* a ranking factor. |
| 4.3 | **Dynamic OG images** | Same — a nicer card gets clicked more. |
| 4.4 | `changefreq` / `priority` in the sitemap | Google has publicly said it ignores both. Harmless. |
| 4.5 | Keyword density / exact-match repetition | Not how ranking has worked for a decade. Write naturally. |
| 4.6 | `<meta name="keywords">` | Ignored by every major engine since ~2009. Don't bother. |

---

## The e-commerce failure list, ranked by how often it's the actual problem

1. **Soft 404s** — 200 status on a missing product (see `dynamicParams` above)
2. **Duplicate titles/meta descriptions** across thousands of products — templated with no variation
3. **Manufacturer copy** pasted verbatim — identical to every competitor
4. **Faceted-navigation explosion** — crawl budget gone, new products never indexed
5. **Deleted out-of-stock pages** — ranking discarded, rebuilt from zero each season
6. **Slug changes without 301s** — every rebrand does this once
7. **Structured data that lies** — marked-up rating that isn't on the page
8. **Client-rendered product data** — price and stock invisible to the crawler
9. **Missing/incorrect canonicals on variants** — five colours competing with each other
10. **Accidental `force-dynamic`** on the whole catalogue — slow TTFB (Time To First Byte) on every crawl

---

## Verify, don't assume

```bash
npm run build && npm start

# Tier 0 — the whole tier in four commands
curl -o /dev/null -w '%{http_code}\n' localhost:3000/products/hario-v60-ceramic-dripper   # 200
curl -o /dev/null -w '%{http_code}\n' localhost:3000/products/does-not-exist              # 404
curl -s localhost:3000/robots.txt
curl -s localhost:3000/products/hario-v60-ceramic-dripper | grep -E 'canonical|<title>|name="robots"'

# Tier 2 — structured data
curl -s localhost:3000/products/hario-v60-ceramic-dripper | grep -o 'application/ld+json.*'
```

Then, against the real domain:

| Tool | Checks |
|---|---|
| **Rich Results Test** | does the `Product` markup actually earn rich results |
| **Search Console → URL Inspection** | what Google *actually* rendered and indexed |
| **Search Console → Page Indexing** | soft 404s, duplicates, "crawled – not indexed" |
| **PageSpeed Insights** | Core Web Vitals, field data over lab data |
| **`site:yourdomain.com`** | roughly how many pages are indexed vs how many should be |

Search Console field data is the only ground truth here. Everything above is how
you avoid needing it.
