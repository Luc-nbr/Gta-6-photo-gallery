import type { Metadata, Viewport } from "next";
import "@fontsource/shrikhand/latin-400.css";
import "@fontsource/shrikhand/latin-ext-400.css";
import "@fontsource-variable/ysabeau-office/wght.css";
// Lettertypes voor albums; de browser haalt alleen op wat op de pagina gebruikt wordt.
import "@fontsource/pacifico/latin-400.css";
import "@fontsource/pacifico/latin-ext-400.css";
import "@fontsource/tilt-neon/latin-400.css";
import "@fontsource/tilt-neon/latin-ext-400.css";
import "@fontsource/limelight/latin-400.css";
import "@fontsource/limelight/latin-ext-400.css";
import "@fontsource/italiana/latin-400.css";
import "@fontsource/anton/latin-400.css";
import "@fontsource/anton/latin-ext-400.css";
import "@fontsource/rye/latin-400.css";
import "@fontsource/rye/latin-ext-400.css";
import "@fontsource/permanent-marker/latin-400.css";
import "@fontsource/caveat-brush/latin-400.css";
import "@fontsource/caveat-brush/latin-ext-400.css";
import "@fontsource/press-start-2p/latin-400.css";
import "@fontsource/press-start-2p/latin-ext-400.css";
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
