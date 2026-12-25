import { BUCKET, photoFiles } from "./photo";
import { processImage } from "./process-image";
import { browserClient } from "./supabase/client";
import type { Album, Photo } from "./types";

/*
 * Alle wijzigingen gaan rechtstreeks van de browser naar Supabase. De beveiliging
 * zit in de database (row level security), niet in deze code.
 */

function check(error: { message: string; code?: string } | null) {
  if (!error) return;
  if (error.code === "42501" || /row-level security/i.test(error.message)) {
    throw new Error("Je bent niet (meer) ingelogd als beheerder. Log opnieuw in.");
  }
  throw new Error(error.message);
}

/** RLS weigert wijzigingen zonder foutmelding; het aantal geraakte rijen verraadt dat. */
function checkRows(rows: unknown[] | null, expected: number) {
  if ((rows?.length ?? 0) < expected) {
    throw new Error(
      "Niet alles is aangepast. Mogelijk ben je uitgelogd of is het al verwijderd; ververs de pagina.",
    );
  }
}

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

export async function uploadPhoto(
  file: File,
  options: { albumId: string | null; keepOriginal: boolean },
) {
  const image = await processImage(file);
  const supabase = browserClient();
  const id = crypto.randomUUID();
  const files: [name: string, body: Blob][] = [
    ["thumb", image.thumb],
    ["large", image.large],
  ];
  if (options.keepOriginal) files.push(["original", file]);
  const paths = files.map(([name, body]) => `${id}/${name}.${EXTENSIONS[body.type]}`);

  try {
    for (const [index, [, body]] of files.entries()) {
      const { error } = await supabase.storage.from(BUCKET).upload(paths[index], body, {
        contentType: body.type,
        cacheControl: "31536000",
      });
      check(error);
    }
    const { error } = await supabase.from("photos").insert({
      id,
      album_id: options.albumId,
      thumb_path: paths[0],
      large_path: paths[1],
      original_path: paths[2] ?? null,
      width: image.width,
      height: image.height,
      color: image.color,
    });
    check(error);
  } catch (error) {
    // Geen losse bestanden achterlaten als het halverwege misgaat.
    await supabase.storage.from(BUCKET).remove(paths);
    throw error;
  }
}

export async function updatePhotos(
  ids: string[],
  values: Partial<Pick<Photo, "title" | "caption" | "location" | "album_id" | "is_featured">>,
) {
  const { data, error } = await browserClient()
    .from("photos")
    .update(values)
    .in("id", ids)
    .select("id");
  check(error);
  checkRows(data, ids.length);
}

export async function deletePhotos(photos: Photo[]) {
  const supabase = browserClient();
  const { data, error } = await supabase
    .from("photos")
    .delete()
    .in(
      "id",
      photos.map((photo) => photo.id),
    )
    .select("id");
  check(error);
  const deleted = new Set((data ?? []).map((row) => row.id));
  const paths = photos.filter((photo) => deleted.has(photo.id)).flatMap(photoFiles);
  if (paths.length > 0) {
    const { error: storageError } = await supabase.storage.from(BUCKET).remove(paths);
    check(storageError);
  }
  checkRows(data, photos.length);
}

function slugify(title: string) {
  return (
    title
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "album"
  );
}

type AlbumValues = Pick<Album, "title" | "description" | "is_featured">;

export async function createAlbum(values: AlbumValues) {
  const supabase = browserClient();
  const slug = slugify(values.title);
  let { error } = await supabase.from("albums").insert({ ...values, slug });
  if (error?.code === "23505") {
    // Er bestaat al een album met deze naam: maak het webadres uniek.
    const suffix = crypto.randomUUID().slice(0, 4);
    ({ error } = await supabase.from("albums").insert({ ...values, slug: `${slug}-${suffix}` }));
  }
  check(error);
}

export async function updateAlbum(
  id: string,
  values: Partial<AlbumValues & Pick<Album, "cover_photo_id" | "sort_order">>,
) {
  const { data, error } = await browserClient()
    .from("albums")
    .update(values)
    .eq("id", id)
    .select("id");
  check(error);
  checkRows(data, 1);
}

export async function deleteAlbum(id: string) {
  const { data, error } = await browserClient().from("albums").delete().eq("id", id).select("id");
  check(error);
  checkRows(data, 1);
}

export async function planDailyPhoto(day: string, photoId: string) {
  const { error } = await browserClient().from("daily_photos").upsert({ day, photo_id: photoId });
  check(error);
}

export async function unplanDailyPhoto(day: string) {
  const { data, error } = await browserClient()
    .from("daily_photos")
    .delete()
    .eq("day", day)
    .select("day");
  check(error);
  checkRows(data, 1);
}
