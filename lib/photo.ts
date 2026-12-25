import { supabaseUrl } from "./env";
import type { Photo } from "./types";

export const BUCKET = "photos";
export const THUMB_WIDTH = 960;
export const LARGE_WIDTH = 2560;

export function photoUrl(path: string) {
  return `${supabaseUrl}/storage/v1/object/public/${BUCKET}/${path}`;
}

/** Laat de browser het bestand opslaan in plaats van openen. */
export function downloadUrl(photo: Photo) {
  const path = photo.original_path ?? photo.large_path;
  const name = (photo.title || "gta-6").replace(/[\\/:*?"<>|]+/g, "-");
  const extension = path.slice(path.lastIndexOf("."));
  return `${photoUrl(path)}?download=${encodeURIComponent(name + extension)}`;
}

export function photoAlt(photo: Photo) {
  return photo.title || photo.caption || photo.location || "Screenshot uit GTA 6";
}

export function photoFiles(photo: Photo) {
  return [photo.thumb_path, photo.large_path, photo.original_path].filter(
    (path): path is string => Boolean(path),
  );
}

export function countLabel(count: number) {
  return count === 1 ? "1 foto" : `${count} foto’s`;
}
