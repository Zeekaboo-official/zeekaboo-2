// Root of every page (shop and admin portal): document, fonts and the design system stylesheet.
// The shop's header and footer are in app/(shop)/layout.tsx; the admin portal has its own frame in app/admin/.
import type { Metadata, Viewport } from "next";
import "./globals.css";

// Every page is drawn for each visit with the current stock, prices and settings
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.BASE_URL || "https://zeekaboo.com"),
  title: { absolute: "Zeekaboo" },
  description: "Zeekaboo – a toy shop in Karachi. Thoughtfully chosen toys for every age, delivered across Pakistan.",
  openGraph: { images: [{ url: "/icons/og-default.png", width: 1200, height: 630, alt: "Zeekaboo – toys for every age" }] },
  icons: { icon: [{ url: "/icons/favicon.svg", type: "image/svg+xml" }, { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }], apple: "/icons/apple-touch-icon.png" },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { themeColor: "#2443D6", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/fonts/inter-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/bricolage-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  );
}
