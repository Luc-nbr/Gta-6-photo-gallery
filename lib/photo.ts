import { supabaseUrl } from "./env";
import { sections, type Section } from "./site";
import type { Photo } from "./types";

export const THUMB_WIDTH = 960;
export const LARGE_WIDTH = 2560;

/**
 * Foto's uit het portfolio en de flightsim staan in een openbare map en hebben die naam in hun pad. De rest hoort
 * bij GTA 6 en zit op slot; die bestanden komen alleen via app/gta/beeld.
 */
export function fileSpot(path: string) {
  return path.startsWith("portfolio/")
    ? { bucket: "portfolio", key: path.slice("portfolio/".length) }
    : { bucket: "photos", key: path };
}

export function photoUrl(path: string) {
  const { bucket, key } = fileSpot(path);
  return bucket === "portfolio"
    ? `${supabaseUrl}/storage/v1/object/public/${bucket}/${key}`
    : `/gta/beeld/${key}`;
}

/** Laat de browser het bestand opslaan in plaats van openen. */
export function downloadUrl(photo: Photo) {
  const path = photo.original_path ?? photo.large_path;
  const name = (photo.title || "gta-6").replace(/[\\/:*?"<>|]+/g, "-");
  const extension = path.slice(path.lastIndexOf("."));
  return `${photoUrl(path)}?download=${encodeURIComponent(name + extension)}`;
}

export function photoPath(photo: { id: string; section: Section }) {
  return `${sections[photo.section].photo}/${photo.id}`;
}
export function albumPath(album: { slug: string; section: Section }) {
  return `${sections[album.section].albums}/${album.slug}`;
}

export function photoAlt(photo: Photo) {
  return (
    photo.title ||
    photo.caption ||
    photo.location ||
    {
      gta: "Screenshot uit GTA 6",
      flightsim: "Screenshot uit de flightsim",
      portfolio: "Foto van Ruigrok Fotografie",
    }[photo.section]
  );
}

export function photoFiles(photo: Photo) {
  return [photo.thumb_path, photo.large_path, photo.original_path].filter((path): path is string =>
    Boolean(path),
  );
}

export function countLabel(count: number) {
  return count === 1 ? "1 foto" : `${count} foto’s`;
}
