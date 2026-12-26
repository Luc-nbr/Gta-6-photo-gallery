import Link from "next/link";
import { Porthole } from "@/components/flight/porthole";
import { Envelope } from "@/components/folio/envelope";
import { Hero } from "@/components/folio/hero";
import { PhotoRows } from "@/components/folio/photo-rows";
import { Rip } from "@/components/folio/rip";
import { albumPath, countLabel } from "@/lib/photo";
import { getFeaturedPhotos, getLatestPhotos, getProfile, getSeries, getTexts } from "@/lib/queries";

export default async function PortfolioPage() {
  const [featured, latest, series, profile, texts] = await Promise.all([
    getFeaturedPhotos("portfolio", 10),
    getLatestPhotos("portfolio", 6),
    getSeries(4),
    getProfile(),
    getTexts(),
  ]);
  const stack = featured.length > 0 ? featured : latest;
  // Voor de scheur het liefst een liggende foto die niet al boven op de stapel ligt.
  const ripped = stack.slice(1).find((photo) => photo.width > photo.height * 1.2) ?? stack[0];

  return (
    <>
      <Hero photos={stack}>
        {(profile.intro || stack.length === 0) && (
          <p>{profile.intro || "Het papier ligt klaar. De eerste foto’s komen eraan."}</p>
        )}
        {stack.length > 0 && (
          <Link href="/werk" className="torn-button">
            {texts["portfolio.knop"]}
          </Link>
        )}
      </Hero>

      {ripped && <Rip photo={ripped} />}

      {series.map(({ album, photos }) => (
        <section key={album.id} className="serie">
          <div className="wrap serie-head">
            <h2>
              <Link href={albumPath(album)} className="pencil-link">
                {album.title}
              </Link>
            </h2>
            {album.description && <p>{album.description}</p>}
          </div>
          <PhotoRows photos={photos} strip>
            <Link href={albumPath(album)} className="pencil-link">
              {album.photo_count > photos.length
                ? `Alle ${countLabel(album.photo_count)}`
                : "Naar de serie"}
            </Link>
          </PhotoRows>
        </section>
      ))}

      {(profile.email || profile.phone) && (
        <section className="reach wrap">
          <h2>{profile.email ? texts["portfolio.contact"] : "Bel me gerust"}</h2>
          {profile.email && (
            <a href={`mailto:${profile.email}`} className="reach-mail pencil-link">
              {profile.email}
            </a>
          )}
          {profile.phone && (
            <a href={`tel:${profile.phone.replace(/[^+\d]/g, "")}`} className="pencil-link">
              {profile.phone}
            </a>
          )}
        </section>
      )}

      <section className="aloft wrap">
        <Link href="/flightsim" className="sealed-link">
          <span className="sealed-text">
            <strong>Flightsim</strong>
            <span>{texts["flightsim.uitnodiging"]}</span>
            <span className="torn-button">{texts["flightsim.knop"]}</span>
          </span>
          <Porthole />
        </Link>
      </section>

      <section className="sealed wrap">
        <Link href="/gta" className="sealed-link">
          <Envelope />
          <span className="sealed-text">
            <strong>GTA 6</strong>
            <span>{texts["gta.uitnodiging"]}</span>
            <span className="torn-button">{texts["gta.knop"]}</span>
          </span>
        </Link>
      </section>
    </>
  );
}
