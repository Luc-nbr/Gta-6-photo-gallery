import Link from "next/link";
import { FocusFrame } from "@/components/focus-frame";
import { ThemeToggle } from "@/components/theme-toggle";
import { site } from "@/lib/site";

// Altijd actueel: een nieuwe upload staat direct online.
export const dynamic = "force-dynamic";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#inhoud" className="skip">
        Naar de inhoud
      </a>
      <header className="site-header wrap">
        <Link href="/" className="brand">
          {site.name}
        </Link>
        <nav aria-label="Hoofdmenu">
          <Link href="/albums" className="tape">
            Albums
          </Link>
          <Link href="/fotos" className="tape">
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
          <Link href="/admin">Beheer</Link>
        </div>
      </footer>
      <FocusFrame />
    </>
  );
}
