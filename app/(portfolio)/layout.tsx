import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource/sansita/latin-400.css";
import "@fontsource/sansita/latin-ext-400.css";
import "@fontsource/sansita/latin-700.css";
import "@fontsource/sansita/latin-ext-700.css";
import { NavLink } from "@/components/folio/nav-link";
import { Pencil } from "@/components/folio/pencil";
import { RoughEdges } from "@/components/folio/wordmark";
import { ThemeToggle } from "@/components/theme-toggle";
import { getTrips } from "@/lib/atlas/trips";
import { getProfile, getTexts } from "@/lib/queries";
import { site } from "@/lib/site";
import "./portfolio.css";

// Altijd actueel: een nieuwe upload staat direct online.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { description: (await getTexts())["portfolio.google"] };
}

export default async function PortfolioLayout({ children }: { children: React.ReactNode }) {
  const [profile, trips] = await Promise.all([getProfile(), getTrips()]);
  const hasAbout = Boolean(profile.about || profile.email || profile.phone || profile.instagram);
  return (
    <div className="folio">
      <a href="#inhoud" className="skip">
        Naar de inhoud
      </a>
      <header className="folio-head wrap">
        <Link href="/" className="folio-brand">
          <span>Ruig</span>beeld
        </Link>
        <nav aria-label="Hoofdmenu">
          <NavLink href="/werk">Werk</NavLink>
          {trips.length > 0 && <NavLink href="/kaart">Kaart</NavLink>}
          {hasAbout && <NavLink href="/over">Over mij</NavLink>}
          <NavLink href="/flightsim">Flightsim</NavLink>
          <NavLink href="/gta">
            GTA 6 <small>18+</small>
          </NavLink>
          <ThemeToggle />
        </nav>
      </header>
      <main id="inhoud">{children}</main>
      <footer className="folio-foot wrap">
        <p>
          {site.name}, {new Date().getFullYear()}
        </p>
        {profile.email && (
          <a href={`mailto:${profile.email}`} className="pencil-link">
            {profile.email}
          </a>
        )}
        {profile.instagram && (
          <a href={`https://www.instagram.com/${profile.instagram}/`} className="pencil-link">
            Instagram
          </a>
        )}
      </footer>
      <Pencil />
      <RoughEdges />
    </div>
  );
}
