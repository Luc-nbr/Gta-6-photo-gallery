import { cache } from "react";
import { today } from "./dates";
import { site, TABLE_PHOTOS } from "./site";
import { STORY_COLUMNS, toStory, type Story } from "./story";
import { publicClient, sessionClient } from "./supabase/server";
import type { Album, ClaudeKeyInfo, Photo, PlannedDay } from "./types";

function check(error: { message: string } | null) {
  if (error) throw new Error(`Supabase: ${error.message}`);
}

const UUID = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export async function getPhotoOfTheDay(): Promise<Photo | null> {
  const { data, error } = await publicClient().rpc("photo_of_the_day", { for_day: today() });
  check(error);
  return (data as Photo[])[0] ?? null;
}

/** De losse foto's op de fototafel: elke dag een ander groepje, of wat de beheerder koos. */
export async function getTablePhotos(): Promise<Photo[]> {
  const { data, error } = await publicClient().rpc("table_photos", {
    for_day: today(),
    amount: TABLE_PHOTOS,
  });
  // De database-update is nog niet uitgevoerd: neem zolang de nieuwste.
  if (error?.code === "PGRST202") return getLatestPhotos(TABLE_PHOTOS + 1);
  check(error);
  return data as Photo[];
}

export async function getAlbums(
  options: { featured?: boolean; withPhotos?: boolean; previews?: boolean } = {},
) {
  let query = publicClient()
    .from("album_overview")
    .select("*")
    .order("sort_order")
    .order("created_at", { ascending: false });
  if (options.featured) query = query.eq("is_featured", true);
  if (options.withPhotos) query = query.gt("photo_count", 0);
  const { data, error } = await query;
  check(error);
  const albums = data as Album[];
  if (!options.previews || albums.length === 0) return albums;

  const { data: rows, error: previewError } = await publicClient()
    .from("albums")
    .select("id, photos!photos_album_id_fkey(thumb_path)")
    .in(
      "id",
      albums.map((album) => album.id),
    )
    .order("created_at", { referencedTable: "photos", ascending: false })
    .limit(6, { referencedTable: "photos" });
  check(previewError);
  const previews = new Map(
    (rows ?? []).map((row) => [row.id, row.photos.map((photo) => photo.thumb_path as string)]),
  );
  return albums.map((album) => ({ ...album, previews: previews.get(album.id) }));
}

export const getAlbum = cache(async (slug: string): Promise<Album | null> => {
  const { data, error } = await publicClient()
    .from("album_overview")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  check(error);
  return data as Album | null;
});

/** Het verhaal bij een album; null als er geen is of als het nog niet live staat. */
export const getStory = cache(async (albumId: string): Promise<Story | null> => {
  const { data, error } = await publicClient()
    .from("stories")
    .select(STORY_COLUMNS)
    .eq("album_id", albumId)
    .order("position", { referencedTable: "story_scenes" })
    .maybeSingle();
  // De database-update voor verhalen is nog niet uitgevoerd.
  if (error?.code === "PGRST205") return null;
  check(error);
  return data && data.story_scenes.length > 0 ? toStory(data) : null;
});

/** Voor het beheer: ook een verhaal dat nog niet live staat. */
export async function getStoryDraft(albumId: string) {
  if (!UUID.test(albumId)) return null;
  const supabase = await sessionClient();
  const [album, story] = await Promise.all([
    supabase.from("album_overview").select("*").eq("id", albumId).maybeSingle(),
    supabase
      .from("stories")
      .select(STORY_COLUMNS)
      .eq("album_id", albumId)
      .order("position", { referencedTable: "story_scenes" })
      .maybeSingle(),
  ]);
  check(album.error);
  if (story.error?.code !== "PGRST205") check(story.error);
  if (!album.data) return null;
  return { album: album.data as Album, story: story.data ? toStory(story.data) : null };
}

/** Voor het beheer: is er een sleutel voor Claude, en wanneer is die gebruikt? */
export async function getClaudeKey(): Promise<ClaudeKeyInfo | null> {
  const { data, error } = await (
    await sessionClient()
  )
    .from("claude_keys")
    .select("created_at, last_used_at")
    .maybeSingle();
  // De database-update is nog niet uitgevoerd; een sleutel maken legt dan uit wat er mist.
  if (error?.code === "PGRST205") return null;
  check(error);
  return data;
}

export const getPhoto = cache(
  async (
    id: string,
  ): Promise<(Photo & { album: { slug: string; title: string } | null }) | null> => {
    if (!UUID.test(id)) return null;
    const { data, error } = await publicClient()
      .from("photos")
      .select("*, album:albums!photos_album_id_fkey(slug, title)")
      .eq("id", id)
      .maybeSingle();
    check(error);
    return data;
  },
);

export async function getFeaturedPhotos(limit: number) {
  const { data, error } = await publicClient()
    .from("photos")
    .select("*")
    .eq("is_featured", true)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(limit);
  check(error);
  return data as Photo[];
}

export async function getLatestPhotos(limit: number) {
  const { data, error } = await publicClient()
    .from("photos")
    .select("*")
    .order("created_at", { ascending: false })
    .order("id")
    .limit(limit);
  check(error);
  return data as Photo[];
}

/** Een pagina foto's; album "none" betekent: foto's zonder album. */
export async function getPhotoPage(page: number, album?: string) {
  const from = (page - 1) * site.photosPerPage;
  const select = (head: boolean) => {
    let query = publicClient().from("photos").select("*", { count: "exact", head });
    if (album === "none") query = query.is("album_id", null);
    else if (album && UUID.test(album)) query = query.eq("album_id", album);
    return query;
  };
  // Eerst tellen: een bereik voorbij het einde geeft bij Supabase een fout.
  const { count, error: countError } = await select(true);
  check(countError);
  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / site.photosPerPage));
  if (from >= total) return { photos: [] as Photo[], total, pages };
  const { data, error } = await select(false)
    .order("created_at", { ascending: false })
    .order("id")
    .range(from, from + site.photosPerPage - 1);
  check(error);
  return { photos: data as Photo[], total, pages };
}

/** Dagen vanaf vandaag waarvoor de beheerder zelf iets koos. */
export async function getPlannedDays(): Promise<PlannedDay[]> {
  const supabase = publicClient();
  const [big, loose] = await Promise.all([
    supabase.from("daily_photos").select("day, photo:photos!inner(*)").gte("day", today()),
    supabase.from("daily_table").select("day").gte("day", today()),
  ]);
  check(big.error);
  if (loose.error?.code !== "PGRST205") check(loose.error);
  const days = new Map<string, PlannedDay>();
  for (const row of big.data as unknown as { day: string; photo: Photo }[]) {
    days.set(row.day, { ...row, loose: 0 });
  }
  for (const { day } of loose.data ?? []) {
    const plan = days.get(day) ?? { day, photo: null, loose: 0 };
    days.set(day, { ...plan, loose: plan.loose + 1 });
  }
  return [...days.values()].sort((a, b) => a.day.localeCompare(b.day));
}

export function pageNumber(value: string | string[] | undefined) {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? Math.min(page, 100000) : 1;
}
