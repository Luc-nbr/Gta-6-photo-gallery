import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource/b612/latin-400.css";
import "@fontsource/b612/latin-700.css";
import "@fontsource/b612-mono/latin-700.css";
import { Runway } from "@/components/flight/runway";
import { ThemeToggle } from "@/components/theme-toggle";
import { sections, site } from "@/lib/site";
import "./flight.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: {
    default: `${sections.flightsim.name} | ${site.name}`,
    template: `%s | ${sections.flightsim.name}, ${site.name}`,
  },
  description:
    "Foto’s vanuit de cockpit, de cabine en ver boven de wolken, gemaakt in de flightsim.",
};

export default function FlightLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flight">
      <a href="#inhoud" className="skip">
        Naar de inhoud
      </a>
      <header className="flight-head wrap">
        <Link href="/flightsim" className="sign here">
          Flightsim
        </Link>
        <nav aria-label="Hoofdmenu">
          <Link href="/" className="sign">
            <span aria-hidden>←</span> Portfolio
          </Link>
          <ThemeToggle />
        </nav>
      </header>
      <main id="inhoud">{children}</main>
      <footer className="flight-foot">
        <Runway />
        <div className="wrap">
          <p>
            {site.name}, {new Date().getFullYear()}
          </p>
          <Link href="/">Portfolio</Link>
          <Link href="/admin?deel=flightsim">Beheer</Link>
        </div>
      </footer>
    </div>
  );
}
