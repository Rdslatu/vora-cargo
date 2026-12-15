import type { Metadata } from "next";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Vora Cargo | Freight to and from Timor-Leste",
    template: "%s | Vora Cargo",
  },
  description:
    "Sea, air and road freight to and from Timor-Leste. Cleared, delivered and tracked by one team in Dili. Get a quote, book online and track every shipment.",
  openGraph: { type: "website", siteName: "Vora Cargo", images: ["/logo.png"] },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        {/* Fonts are loaded at runtime (no build-time fetch), so builds work offline / behind proxies. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Michroma&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
