import Link from "next/link";
import { Porthole } from "@/components/flight/porthole";
import { Envelope } from "@/components/folio/envelope";
import { PhotoRows } from "@/components/folio/photo-rows";
import { BlankStack, PrintStack } from "@/components/folio/print-stack";
import { Letters } from "@/components/letters";
import { albumPath, countLabel } from "@/lib/photo";
import { getFeaturedPhotos, getLatestPhotos, getProfile, getSeries } from "@/lib/queries";
import { site } from "@/lib/site";

export default async function PortfolioPage() {
  const [featured, latest, series, profile] = await Promise.all([
    getFeaturedPhotos("portfolio", 10),
    getLatestPhotos("portfolio", 6),
    getSeries(4),
    getProfile(),
  ]);
  const stack = featured.length > 0 ? featured : latest;

  return (
    <>
      <section className="hero wrap">
        <div className="hero-text">
          <h1>
            <Letters text={site.name} />
          </h1>
          {(profile.intro || stack.length === 0) && (
            <p>{profile.intro || "Het papier ligt klaar. De eerste foto’s komen eraan."}</p>
          )}
          {stack.length > 0 && (
            <Link href="/werk" className="torn-button">
              Bekijk het werk
            </Link>
          )}
        </div>
        {stack.length > 0 ? <PrintStack photos={stack} /> : <BlankStack />}
      </section>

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
          <h2>{profile.email ? "Mail me gerust" : "Bel me gerust"}</h2>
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
            <span>Foto’s van boven de wolken, gemaakt in de simulator.</span>
            <span className="torn-button">Vlieg mee</span>
          </span>
          <Porthole />
        </Link>
      </section>

      <section className="sealed wrap">
        <Link href="/gta" className="sealed-link">
          <Envelope />
          <span className="sealed-text">
            <strong>GTA 6</strong>
            <span>Een aparte serie, gemaakt in de game. Op uitnodiging en vanaf 18 jaar.</span>
            <span className="torn-button">Ik heb een code</span>
          </span>
        </Link>
      </section>
    </>
  );
}
