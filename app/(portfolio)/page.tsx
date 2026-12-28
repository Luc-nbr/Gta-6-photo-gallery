import Link from "next/link";
import { Atlas } from "@/components/atlas/atlas";
import { Envelope } from "@/components/folio/envelope";
import { Hero } from "@/components/folio/hero";
import { PhotoRows } from "@/components/folio/photo-rows";
import { Rip } from "@/components/folio/rip";
import { StorySpread } from "@/components/folio/story-spread";
import { Wall } from "@/components/folio/wall";
import { Band } from "@/components/looks/band";
import { Figure } from "@/components/looks/figure";
import { getTrips } from "@/lib/atlas/trips";
import { getLook, lookVars } from "@/lib/looks";
import { layOut } from "@/lib/collage";
import { tear } from "@/lib/playful";
import { today } from "@/lib/dates";
import { albumPath, countLabel } from "@/lib/photo";
import { getProfile, getPublicStories, getSeries, getShowcase, getTexts } from "@/lib/queries";

export default async function PortfolioPage() {
  const [photos, stories, series, profile, texts, trips] = await Promise.all([
    getShowcase("portfolio", 33),
    getPublicStories(4),
    getSeries(4),
    getProfile(),
    getTexts(),
    getTrips(),
  ]);
  const { stack, above, below, ripped, wall } = layOut(photos, today());

  return (
    <>
      <Hero photos={stack} above={above} below={below}>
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

      {stories.length > 0 && (
        <section className="stories wrap">
          <h2>Verhalen</h2>
          {stories.map((item) => (
            <StorySpread key={item.album.slug} {...item} />
          ))}
        </section>
      )}

      {wall.length > 0 && (
        <section className="wrap wall-part" aria-label="Foto’s">
          <Wall photos={wall}>
            <Link href="/werk" className="pencil-link">
              Alle foto’s bekijken
            </Link>
          </Wall>
        </section>
      )}

      {trips.length > 1 && (
        <section className="map-part">
          <div className="wrap">
            <h2>Op de kaart</h2>
          </div>
          <Link
            href="/kaart"
            className="map-link"
            style={{ clipPath: tear("kaart", "bottom", 16, 2, 70) }}
          >
            <Atlas trips={trips} still plane={<Figure name="above" />} />
            <span className="torn-button">Reis mee</span>
          </Link>
        </section>
      )}

      {series.map(({ album, photos }) => {
        const look = getLook(album.look);
        return (
          <section key={album.id} className="serie">
            {look && (
              <Band
                look={look}
                title={album.title}
                as="h2"
                small
                wrap={(sign) => <Link href={albumPath(album)}>{sign}</Link>}
              />
            )}
            <div className="wrap serie-head">
              {!look && (
                <h2>
                  <Link href={albumPath(album)} className="pencil-link">
                    {album.title}
                  </Link>
                </h2>
              )}
              {album.description && <p>{album.description}</p>}
            </div>
            <div
              className={look ? "look-photos" : undefined}
              data-frame={look?.frame}
              style={look ? lookVars(look) : undefined}
            >
              <PhotoRows photos={photos} strip torn={!look || look.frame === "scheur"}>
                <Link href={albumPath(album)} className="pencil-link">
                  {album.photo_count > photos.length
                    ? `Alle ${countLabel(album.photo_count)}`
                    : "Naar de serie"}
                </Link>
              </PhotoRows>
            </div>
          </section>
        );
      })}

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
    </>
  );
}
