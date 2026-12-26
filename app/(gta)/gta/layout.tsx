import type { Metadata } from "next";
import Link from "next/link";
import { FocusFrame } from "@/components/focus-frame";
import { ThemeToggle } from "@/components/theme-toggle";
import "./vice.css";

// Per bezoeker en altijd actueel; en niets hiervan hoort in een zoekmachine.
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: { default: "GTA 6", template: "%s | GTA 6" },
  robots: { index: false, follow: false },
};

export default function GtaLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="vice">
      <a href="#inhoud" className="skip">
        Naar de inhoud
      </a>
      <header className="site-header wrap">
        <Link href="/gta" className="brand">
          GTA 6
        </Link>
        <nav aria-label="Hoofdmenu">
          <Link href="/">Portfolio</Link>
          <Link href="/gta/albums" className="tape">
            Albums
          </Link>
          <Link href="/gta/fotos" className="tape">
            Alle foto’s
          </Link>
          <ThemeToggle />
        </nav>
      </header>
      <main id="inhoud">{children}</main>
      <footer className="site-footer">
        <div className="wrap">
          <p>
            Een fanproject. Niet verbonden aan Rockstar Games of Take-Two Interactive; GTA 6 en alle
            beelden uit het spel zijn van hun rechthebbenden.
          </p>
          <Link href="/admin?deel=gta">Beheer</Link>
        </div>
      </footer>
      <FocusFrame />
    </div>
  );
}
