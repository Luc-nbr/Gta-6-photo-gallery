import Link from "next/link";
import { Porthole } from "@/components/flight/porthole";
import { Envelope } from "@/components/folio/envelope";
import { Hero } from "@/components/folio/hero";
import { PhotoRows } from "@/components/folio/photo-rows";
import { Rip } from "@/components/folio/rip";
import { StorySpread } from "@/components/folio/story-spread";
import { Wall } from "@/components/folio/wall";
import { layOut } from "@/lib/collage";
import { today } from "@/lib/dates";
import { albumPath, countLabel } from "@/lib/photo";
import { getProfile, getPublicStories, getSeries, getShowcase, getTexts } from "@/lib/queries";

export default async function PortfolioPage() {
  const [photos, sky, stories, series, profile, texts] = await Promise.all([
    getShowcase("portfolio", 33),
    getShowcase("flightsim", 16),
    getPublicStories(4),
    getSeries(4),
    getProfile(),
    getTexts(),
  ]);
  // Wat al in een verhaal te zien is, hoeft er bij Flightsim niet nog eens bij.
  const told = new Set(stories.flatMap(({ story }) => story.scenes.map(({ photo }) => photo.id)));
  const fresh = sky.filter(({ id }) => !told.has(id));
  const flights = (fresh.length > 2 ? fresh : sky).slice(0, 12);
  const more = flights.length > 2 ? flights.slice(3) : flights;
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

      <section className="aloft">
        <div className="wrap" data-photos={flights.length > 2 || undefined}>
          <Link href="/flightsim" className="sealed-link">
            <span className="sealed-text">
              <strong>Flightsim</strong>
              <span>{texts["flightsim.uitnodiging"]}</span>
              <span className="torn-button">{texts["flightsim.knop"]}</span>
            </span>
            <Porthole />
          </Link>
          {flights.length > 2 && <Wall photos={flights.slice(0, 3)} torn={false} />}
        </div>
        {more.length > 0 && <PhotoRows photos={more} strip torn={false} />}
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
