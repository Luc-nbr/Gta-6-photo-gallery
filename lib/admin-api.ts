import { fileSpot } from "./photo";
import { processImage } from "./process-image";
import { STORY_PHOTO, type Story, type StoryPhoto } from "./story";
import type { Section } from "./site";
import { browserClient } from "./supabase/client";
import type { Album, Photo, Profile, TrashItem } from "./types";

/*
 * Alle wijzigingen gaan rechtstreeks van de browser naar Supabase. De beveiliging
 * zit in de database (row level security), niet in deze code.
 */

function check(error: { message: string; code?: string } | null) {
  if (!error) return;
  if (error.code === "42501" || /row-level security/i.test(error.message)) {
    throw new Error("Je bent niet (meer) ingelogd als beheerder. Log opnieuw in.");
  }
  // De kolom, tabel of functie bestaat nog niet.
  if (["PGRST202", "PGRST204", "PGRST205"].includes(error.code ?? "")) {
    const file = /'(place|lat|lng|visited_on|on_map)'/.test(error.message)
      ? "20270102000000_wereldkaart.sql"
      : /'look'/.test(error.message)
        ? "20270101000000_albumthema.sql"
        : /published_at|trash|site_texts/.test(error.message)
          ? "20261231000000_beheer.sql"
          : /guest|profile/.test(error.message)
            ? "20261229000000_ruigrok.sql"
            : /claude/.test(error.message)
              ? "20261228000000_claude.sql"
              : /stor(y|ies)/.test(error.message)
                ? "20261227000000_verhalen.sql"
                : "20261226000000_albums_en_fototafel.sql";
    throw new Error(`Je database mist een update. Voer ${file} uit in de SQL Editor van Supabase.`);
  }
  if (error.code === "23514" && /_section_/.test(error.message)) {
    throw new Error(
      "De database kent Flightsim nog niet. Voer 20261230000000_flightsim.sql uit in Supabase.",
    );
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

async function removeFiles(paths: string[]) {
  let problem = null;
  for (const name of ["portfolio", "photos"]) {
    const keys = paths.map(fileSpot).flatMap(({ bucket, key }) => (bucket === name ? [key] : []));
    if (keys.length === 0) continue;
    const { error } = await browserClient().storage.from(name).remove(keys);
    problem ??= error;
  }
  return problem;
}

export async function uploadPhoto(
  file: File,
  options: { section: Section; albumId: string | null; keepOriginal: boolean; draft: boolean },
) {
  const image = await processImage(file);
  const supabase = browserClient();
  const id = crypto.randomUUID();
  const files: [name: string, body: Blob][] = [
    ["thumb", image.thumb],
    ["large", image.large],
  ];
  if (options.keepOriginal) files.push(["original", file]);
  const folder = options.section === "gta" ? "" : "portfolio/";
  const paths = files.map(([name, body]) => `${folder}${id}/${name}.${EXTENSIONS[body.type]}`);

  try {
    for (const [index, [, body]] of files.entries()) {
      const { bucket, key } = fileSpot(paths[index]);
      const { error } = await supabase.storage.from(bucket).upload(key, body, {
        contentType: body.type,
        cacheControl: "31536000",
      });
      check(error);
    }
    const { error } = await supabase.from("photos").insert({
      id,
      section: options.section,
      album_id: options.albumId,
      thumb_path: paths[0],
      large_path: paths[1],
      original_path: paths[2] ?? null,
      width: image.width,
      height: image.height,
      color: image.color,
      // Zonder keuze zet de database hem meteen online.
      ...(options.draft && { published_at: null }),
    });
    check(error);
  } catch (error) {
    // Geen losse bestanden achterlaten als het halverwege misgaat.
    await removeFiles(paths);
    throw error;
  }
}

export async function updatePhotos(
  ids: string[],
  values: Partial<
    Pick<Photo, "title" | "caption" | "location" | "album_id" | "is_featured" | "published_at">
  >,
) {
  const { data, error } = await browserClient()
    .from("photos")
    .update(values)
    .in("id", ids)
    .select("id");
  check(error);
  checkRows(data, ids.length);
}

/** Naar de prullenbak; geeft terug waarmee je het weer ongedaan maakt. */
export async function trashPhotos(ids: string[]) {
  const { data, error } = await browserClient().rpc("trash_photos", { photo_ids: ids });
  check(error);
  checkRows(data, ids.length);
  return data as string[];
}

export async function trashAlbum(id: string) {
  const { data, error } = await browserClient().rpc("trash_album", { album: id });
  check(error);
  checkRows(data, 1);
  return data as string[];
}

export async function restoreTrash(ids: string[]) {
  const { data, error } = await browserClient().rpc("restore_trash", { trash_ids: ids });
  check(error);
  if (data !== ids.length) throw new Error("Dit staat niet meer in de prullenbak.");
}

/** Voorgoed weg. Eerst de bestanden: lukt dat niet, dan blijft het in de prullenbak staan. */
export async function destroyTrash(items: TrashItem[]) {
  for (let from = 0; from < items.length; from += 50) {
    const part = items.slice(from, from + 50);
    check(await removeFiles(part.flatMap((item) => item.files)));
    const { data, error } = await browserClient()
      .from("trash")
      .delete()
      .in(
        "id",
        part.map((item) => item.id),
      )
      .select("id");
    check(error);
    checkRows(data, part.length);
  }
}

/** Slaat op wat afwijkt van de standaardtekst; een lege waarde zet de standaard terug. */
export async function saveTexts(values: { key: string; value: string }[]) {
  const table = () => browserClient().from("site_texts");
  const own = values.filter(({ value }) => value !== "");
  const standard = values.filter(({ value }) => value === "").map(({ key }) => key);
  if (own.length > 0) check((await table().upsert(own)).error);
  if (standard.length > 0) check((await table().delete().in("key", standard)).error);
}

export async function changePassword(current: string, next: string) {
  const { auth } = browserClient();
  const { data } = await auth.getUser();
  if (!data.user?.email) throw new Error("Je bent uitgelogd. Log opnieuw in.");
  const { error: wrong } = await auth.signInWithPassword({
    email: data.user.email,
    password: current,
  });
  if (wrong) throw new Error("Je huidige wachtwoord klopt niet.");
  const { error } = await auth.updateUser({ password: next });
  if (error) {
    throw new Error(
      error.code === "same_password"
        ? "Dit is je huidige wachtwoord. Kies een ander."
        : error.code === "weak_password"
          ? "Dit wachtwoord is te makkelijk te raden. Maak het langer."
          : `Wijzigen lukt niet: ${error.message}`,
    );
  }
  // Andere apparaten moeten met het nieuwe wachtwoord opnieuw inloggen.
  await auth.signOut({ scope: "others" });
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

type AlbumValues = Pick<
  Album,
  "title" | "description" | "is_featured" | "font" | "look" | "published_at"
> &
  Partial<Pick<Album, "place" | "lat" | "lng" | "visited_on" | "on_map">>;

export const PICK_PAGE = 48;
export type PickPhoto = StoryPhoto;

/** Foto's om uit te kiezen, nieuwste eerst; zonder album alle foto's uit GTA 6. */
export async function getPickPhotos(albumId: string | undefined, from: number) {
  let query = browserClient().from("photos").select(STORY_PHOTO);
  query = albumId ? query.eq("album_id", albumId) : query.eq("section", "gta");
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .order("id")
    .range(from, from + PICK_PAGE - 1);
  check(error);
  return (data ?? []) as PickPhoto[];
}

export async function createAlbum(values: AlbumValues & { section: Section }) {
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

export async function planDailyPhoto(day: string, photoId: string) {
  const { error } = await browserClient().from("daily_photos").upsert({ day, photo_id: photoId });
  check(error);
}

export type DayPlan = { big: PickPhoto | null; loose: PickPhoto[] };

/** Wat de beheerder voor een dag koos; leeg betekent dat de site zelf kiest. */
export async function getDayPlan(day: string): Promise<DayPlan> {
  const supabase = browserClient();
  const [big, loose] = await Promise.all([
    supabase
      .from("daily_photos")
      .select(`photo:photos!inner(${STORY_PHOTO})`)
      .eq("day", day)
      .maybeSingle(),
    supabase
      .from("daily_table")
      .select(`photo:photos!inner(${STORY_PHOTO})`)
      .eq("day", day)
      .order("position"),
  ]);
  check(big.error);
  // Zonder de database-update is er nog niets gekozen; opslaan legt dan uit wat er mist.
  if (loose.error?.code !== "PGRST205") check(loose.error);
  return {
    big: (big.data?.photo as unknown as PickPhoto) ?? null,
    loose: (loose.data ?? []).map((row) => row.photo as unknown as PickPhoto),
  };
}

export async function saveDayPlan(day: string, plan: DayPlan) {
  const supabase = browserClient();
  if (plan.loose.length > 0) {
    const { error } = await supabase
      .from("daily_table")
      .upsert(plan.loose.map((photo, position) => ({ day, photo_id: photo.id, position })));
    check(error);
  }
  let rest = supabase.from("daily_table").delete().eq("day", day);
  if (plan.loose.length > 0) {
    rest = rest.not("photo_id", "in", `(${plan.loose.map((photo) => photo.id).join(",")})`);
  }
  const { error: restError } = await rest;
  if (plan.loose.length > 0 || restError?.code !== "PGRST205") check(restError);

  if (plan.big) await planDailyPhoto(day, plan.big.id);
  else {
    const { error } = await supabase.from("daily_photos").delete().eq("day", day);
    check(error);
  }
}

export async function saveStory(albumId: string, story: Story) {
  const supabase = browserClient();
  const { scenes, ...values } = story;
  const { error } = await supabase.from("stories").upsert({ album_id: albumId, ...values });
  check(error);
  if (scenes.length > 0) {
    const { error: scenesError } = await supabase.from("story_scenes").upsert(
      scenes.map((scene, position) => ({
        album_id: albumId,
        photo_id: scene.photo.id,
        position,
        heading: scene.heading.trim(),
        body: scene.body.trim(),
      })),
    );
    check(scenesError);
  }
  let rest = supabase.from("story_scenes").delete().eq("album_id", albumId);
  if (scenes.length > 0) {
    rest = rest.not("photo_id", "in", `(${scenes.map((scene) => scene.photo.id).join(",")})`);
  }
  const { error: restError } = await rest;
  check(restError);
}

/** De nieuwe sleutel komt maar één keer langs; de database bewaart alleen een vingerafdruk. */
export async function newClaudeKey() {
  const { data, error } = await browserClient().rpc("new_claude_key");
  check(error);
  return data as string;
}

export async function deleteClaudeKey() {
  const { data, error } = await browserClient()
    .from("claude_keys")
    .delete()
    .eq("is_only", true)
    .select("is_only");
  check(error);
  checkRows(data, 1);
}

/** Zet iemand op de gastenlijst, of geeft een bestaande gast een nieuwe code. */
export async function newGuestCode(name: string, id?: string) {
  const { data, error } = await browserClient().rpc("new_guest_code", {
    guest_name: name,
    guest: id ?? null,
  });
  check(error);
  return data as string;
}

export async function deleteGuest(id: string) {
  const { data, error } = await browserClient().from("guests").delete().eq("id", id).select("id");
  check(error);
  checkRows(data, 1);
}

export async function saveProfile(profile: Profile) {
  const { error } = await browserClient()
    .from("profile")
    .upsert({ is_only: true, ...profile });
  check(error);
}
