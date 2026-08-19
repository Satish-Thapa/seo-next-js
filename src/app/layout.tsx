import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { SITE_NAME, SITE_URL } from "@/lib/site";

/**
 * ---------------------------------------------------------------------------
 * CONCEPT: ROOT LAYOUT (app/layout.tsx)
 * ---------------------------------------------------------------------------
 * Renders once and wraps every route. It is the ONLY place that may render
 * <html> and <body>. Layouts do not re-render on navigation — React keeps them
 * mounted and swaps only the changing segment below them, which is why the nav
 * below never flashes when you click between pages.
 *
 * It is a Server Component (the default in the App Router): its code never
 * ships to the browser, so importing a heavy library here costs 0 KB of JS.
 */

/**
 * ---------------------------------------------------------------------------
 * SEO: STATIC METADATA EXPORT
 * ---------------------------------------------------------------------------
 * Next turns this object into <title>, <meta>, <link rel="canonical"> etc. in
 * the server-rendered HTML — i.e. present on first byte, which is what crawlers
 * read. Never set tags with useEffect; a crawler may never run your JS.
 */
export const metadata: Metadata = {
  // Base for resolving every relative URL below (and in child pages).
  metadataBase: new URL(SITE_URL),

  title: {
    // `default` is used by pages that export no title of their own.
    default: `${SITE_NAME} — Specialty Coffee Gear`,
    // `template` wraps child titles: "Hario V60" -> "Hario V60 | Brewpoint".
    // Keep the final string under ~60 chars or Google truncates it.
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Hand-picked brewing equipment for people who take coffee seriously. Free shipping over $50.",

  // Tells crawlers which URL is the "real" one. Critical for e-commerce, where
  // the same product is reachable via filters, tracking params and pagination.
  alternates: { canonical: "/" },

  // Open Graph = link previews on Facebook/LinkedIn/Slack/iMessage. Not a
  // ranking factor, but it drives click-through, which is.
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    url: "/",
    title: `${SITE_NAME} — Specialty Coffee Gear`,
    description: "Hand-picked brewing equipment for people who take coffee seriously.",
  },
  twitter: { card: "summary_large_image" },

  // Explicit crawl directives. Defaults are fine for most sites; shown here so
  // you know where to flip them (e.g. noindex a staging deploy).
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // `lang` is not decoration: it drives hreflang, screen readers and
    // language-targeted search results.
    <html lang="en">
      <body className="min-h-screen bg-white text-neutral-900 antialiased dark:bg-neutral-950 dark:text-neutral-100">
        <header className="border-b border-neutral-200 dark:border-neutral-800">
          <nav className="mx-auto flex max-w-3xl items-center gap-6 px-6 py-4 text-sm">
            {/*
              CONCEPT: <Link> vs <a>
              - Renders a real <a href> — crawlers follow it, so internal
                linking (a big SEO lever) still works.
              - In the browser it does a client-side transition and prefetches
                the target route when the link scrolls into view.
            */}
            <Link href="/" className="font-semibold">
              {SITE_NAME}
            </Link>
            <Link href="/products" className="hover:underline">
              Products
            </Link>
          </nav>
        </header>
        <main className="mx-auto max-w-3xl px-6 py-10">{children}</main>
      </body>
    </html>
  );
}
