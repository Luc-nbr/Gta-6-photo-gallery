import { cache } from "react";
import { getLook } from "@/lib/looks";
import { albumPath, photoUrl } from "@/lib/photo";
import { getAlbums } from "@/lib/queries";
import type { Album } from "@/lib/types";
import { cityCoords } from "./cities";
import { project } from "./projection";
import { countryAt, isCountry } from "./where";

/** Eén speldje: een album met de plek waar het is gemaakt. */
export type Trip = {
  slug: string;
  title: string;
  href: string;
  place: string;
  country: string;
  countryId: string;
  /** "mei 2026"; leeg als de fotograaf geen datum heeft ingevuld. */
  when: string;
  look: string | null;
  cover: string;
  count: number;
  x: number;
  y: number;
};

const month = new Intl.DateTimeFormat("nl-NL", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** De plek die de beheerder koos, of anders de stad van het thema; null als het nergens hoort. */
export function toTrip(album: Album): Trip | null {
  if (album.on_map === false || !album.cover_thumb_path) return null;
  const own = album.lat != null && album.lng != null;
  const [lat, lng] = own
    ? [album.lat!, album.lng!]
    : (album.look && cityCoords[album.look]) || [null, null];
  if (lat === null || lng === null) return null;
  const country = countryAt(lat, lng);
  const place = own ? album.place || album.title : getLook(album.look)!.name;
  return {
    slug: album.slug,
    title: album.title,
    href: albumPath(album),
    place,
    // Monaco in Monaco: één keer is genoeg.
    country: country && !isCountry(place) ? country.name : "",
    countryId: country?.id ?? "",
    when: album.visited_on ? month.format(new Date(album.visited_on)) : "",
    look: getLook(album.look)?.id ?? null,
    cover: photoUrl(album.cover_thumb_path),
    count: album.photo_count,
    ...project(lat, lng),
  };
}

/** Alle albums met een plek, op volgorde van de reis. Alleen uit het portfolio. */
export const getTrips = cache(async (): Promise<Trip[]> => {
  const albums = await getAlbums("portfolio", { withPhotos: true });
  const day = (album: Album) => album.visited_on ?? album.created_at.slice(0, 10);
  return albums
    .sort((a, b) => day(a).localeCompare(day(b)) || a.created_at.localeCompare(b.created_at))
    .flatMap((album) => toTrip(album) ?? []);
});
