import type { Metadata, Viewport } from "next";
import "@fontsource/shrikhand/latin-400.css";
import "@fontsource/shrikhand/latin-ext-400.css";
import "@fontsource-variable/ysabeau-office/wght.css";
import { Setup } from "@/components/setup";
import { isConfigured } from "@/lib/env";
import { site } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${site.name}, ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.description,
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0a08" },
  ],
};

// Voor de eerste verf: anders flitst de pagina in het verkeerde thema.
const themeScript = `try{var t=localStorage.getItem("thema");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{isConfigured ? children : <Setup />}</body>
    </html>
  );
}
