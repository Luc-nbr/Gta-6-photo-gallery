import type { Metadata, Viewport } from "next";
import "@fontsource-variable/josefin-sans/wght.css";
import "@fontsource-variable/instrument-sans/wght.css";
import { Setup } from "@/components/setup";
import { isConfigured } from "@/lib/env";
import { site } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${site.name}, ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.description,
};

export const viewport: Viewport = { themeColor: "#fbe3dd" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl">
      <body>{isConfigured ? children : <Setup />}</body>
    </html>
  );
}
