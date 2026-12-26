import { cache } from "react";
import { today } from "./dates";
import { site, TABLE_PHOTOS, type Section } from "./site";
import { STORY_COLUMNS, toStory, type Story } from "./story";
import { publicClient, sessionClient } from "./supabase/server";
import { fillTexts } from "./texts";
import type {
  Album,
  ClaudeKeyInfo,
  CmsStats,
  Guest,
  Photo,
  PlannedDay,
  Profile,
  TrashItem,
} from "./types";

function check(error: { message: string } | null) {
  if (error) throw new Error(`Supabase: ${error.message}`);
}

/** Portfolio en flightsim mag iedereen lezen; voor GTA 6 gaat de code of de sessie van de bezoeker mee. */
async function reader(section: Section, all = false) {
  // Alleen het beheer vraagt met de sessie van de beheerder ook om concepten.
  return section === "gta" || all ? sessionClient() : publicClient();
}

/** De indeling in onderdelen bestaat pas na de database-update; tot dan blijft alles dicht. */
const isOutdated = (error: { code?: string } | null) => error?.code === "42703";

const UUID = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export async function getPhotoOfTheDay(): Promise<Photo | null> {
  const { data, error } = await (
    await sessionClient()
  ).rpc("photo_of_the_day", { for_day: today() });
  check(error);
  return (data as Photo[])[0] ?? null;
}

/** De losse foto's op de fototafel: elke dag een ander groepje, of wat de beheerder koos. */
export async function getTablePhotos(): Promise<Photo[]> {
  const { data, error } = await (
    await sessionClient()
  ).rpc("table_photos", { for_day: today(), amount: TABLE_PHOTOS });
  check(error);
  return data as Photo[];
}

export async function getAlbums(
  section: Section,
  options: { featured?: boolean; withPhotos?: boolean; previews?: boolean; all?: boolean } = {},
) {
  const supabase = await reader(section, options.all);
  let query = supabase
    .from("album_overview")
    .select("*")
    .eq("section", section)
    .order("sort_order")
    .order("created_at", { ascending: false });
  if (options.featured) query = query.eq("is_featured", true);
  if (options.withPhotos) query = query.gt("photo_count", 0);
  const { data, error } = await query;
  if (isOutdated(error)) return [];
  check(error);
  const albums = data as Album[];
  if (!options.previews || albums.length === 0) return albums;

  const { data: rows, error: previewError } = await supabase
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

export const getAlbum = cache(async (section: Section, slug: string): Promise<Album | null> => {
  const { data, error } = await (
    await reader(section)
  )
    .from("album_overview")
    .select("*")
    .eq("section", section)
    .eq("slug", slug)
    .maybeSingle();
  if (isOutdated(error)) return null;
  check(error);
  return data as Album | null;
});

/** Series voor de voorkant van het portfolio: elk album met zijn eerste foto's. */
export async function getSeries(limit: number) {
  const all = await getAlbums("portfolio", { withPhotos: true });
  const featured = all.filter((album) => album.is_featured);
  const albums = (featured.length > 0 ? featured : all).slice(0, limit);
  return Promise.all(
    albums.map(async (album) => {
      const { data, error } = await publicClient()
        .from("photos")
        .select("*")
        .eq("album_id", album.id)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(9);
      check(error);
      return { album, photos: data as Photo[] };
    }),
  );
}

/** Het verhaal bij een album; null als er geen is of als het nog niet live staat. */
export const getStory = cache(async (album: Album): Promise<Story | null> => {
  const { data, error } = await (
    await reader(album.section)
  )
    .from("stories")
    .select(STORY_COLUMNS)
    .eq("album_id", album.id)
    .order("position", { referencedTable: "story_scenes" })
    .maybeSingle();
  // De database-update voor verhalen is nog niet uitgevoerd.
  if (error?.code === "PGRST205") return null;
  check(error);
  return data && data.story_scenes.length > 0 ? toStory(data) : null;
});

export type PublicStory = { album: Pick<Album, "slug" | "title" | "section">; story: Story };

/** De nieuwste verhalen die iedereen mag zien; die van GTA 6 horen achter de gastenlijst. */
export async function getPublicStories(limit: number): Promise<PublicStory[]> {
  const { data, error } = await publicClient()
    .from("stories")
    .select(`${STORY_COLUMNS}, album:albums!inner(slug, title, section, created_at)`)
    .eq("is_live", true)
    .in("album.section", ["portfolio", "flightsim"])
    .order("position", { referencedTable: "story_scenes" });
  if (error?.code === "PGRST205" || isOutdated(error)) return [];
  check(error);
  return (data ?? [])
    .map((row) => ({
      album: row.album as unknown as Album,
      story: toStory(row as unknown as Parameters<typeof toStory>[0]),
    }))
    .filter(({ story }) => story.scenes.length > 0)
    .sort((a, b) => b.album.created_at.localeCompare(a.album.created_at))
    .slice(0, limit);
}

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
    section: Section,
    id: string,
    all = false,
  ): Promise<(Photo & { album: { slug: string; title: string } | null }) | null> => {
    if (!UUID.test(id)) return null;
    const { data, error } = await (
      await reader(section, all)
    )
      .from("photos")
      .select("*, album:albums!photos_album_id_fkey(slug, title)")
      .eq("section", section)
      .eq("id", id)
      .maybeSingle();
    if (isOutdated(error)) return null;
    check(error);
    return data;
  },
);

export async function getFeaturedPhotos(section: Section, limit: number) {
  const { data, error } = await (
    await reader(section)
  )
    .from("photos")
    .select("*")
    .eq("section", section)
    .eq("is_featured", true)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(limit);
  if (isOutdated(error)) return [];
  check(error);
  return data as Photo[];
}

/** Genoeg foto's om een voorpagina mee te vullen: favorieten eerst, aangevuld met de nieuwste. */
export async function getShowcase(section: Section, limit: number) {
  const { data, error } = await (
    await reader(section)
  )
    .from("photos")
    .select("*")
    .eq("section", section)
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id")
    .limit(limit);
  if (isOutdated(error)) return [];
  check(error);
  return data as Photo[];
}

export async function getLatestPhotos(section: Section, limit: number, all = false) {
  const { data, error } = await (
    await reader(section, all)
  )
    .from("photos")
    .select("*")
    .eq("section", section)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(limit);
  if (isOutdated(error)) return [];
  check(error);
  return data as Photo[];
}

export const photoFilters = {
  concept: "Concepten",
  gepland: "Ingepland",
  favoriet: "Favorieten",
  titelloos: "Zonder titel",
} as const;
export type PhotoFilter = keyof typeof photoFilters;

/** Een pagina foto's; album "none" betekent: foto's zonder album. */
export async function getPhotoPage(
  section: Section,
  page: number,
  {
    album,
    filter,
    search,
    all,
  }: { album?: string; filter?: PhotoFilter; search?: string; all?: boolean } = {},
) {
  // Tekens die in een zoekopdracht iets betekenen tellen als spatie.
  const words = (search ?? "").replace(/[%_*\\"(),]+/g, " ").trim();
  const supabase = await reader(section, all);
  const from = (page - 1) * site.photosPerPage;
  const select = (head: boolean) => {
    let query = supabase
      .from("photos")
      .select("*", { count: "exact", head })
      .eq("section", section);
    if (album === "none") query = query.is("album_id", null);
    else if (album && UUID.test(album)) query = query.eq("album_id", album);
    if (filter === "concept") query = query.is("published_at", null);
    else if (filter === "gepland") query = query.gt("published_at", new Date().toISOString());
    else if (filter === "favoriet") query = query.eq("is_featured", true);
    else if (filter === "titelloos") query = query.eq("title", "");
    if (words) {
      query = query.or(
        ["title", "location", "caption"].map((name) => `${name}.ilike."%${words}%"`).join(","),
      );
    }
    return query;
  };
  // Eerst tellen: een bereik voorbij het einde geeft bij Supabase een fout.
  const { count, error: countError } = await select(true);
  // Een telling geeft bij een fout geen code terug; zonder update is er nog geen portfolio.
  if (countError && (section !== "gta" || filter))
    return { photos: [] as Photo[], total: 0, pages: 1 };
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
  const supabase = await sessionClient();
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

export async function getGuests(): Promise<Guest[]> {
  const { data, error } = await (
    await sessionClient()
  )
    .from("guests")
    .select("id, name, created_at, adult_since, last_seen_at")
    .order("name");
  check(error);
  return data ?? [];
}

const EMPTY_PROFILE: Profile = { intro: "", about: "", email: "", phone: "", instagram: "" };

export const getProfile = cache(async (): Promise<Profile> => {
  const { data, error } = await publicClient()
    .from("profile")
    .select("intro, about, email, phone, instagram")
    .maybeSingle();
  if (error?.code === "PGRST205") return EMPTY_PROFILE;
  check(error);
  return data ?? EMPTY_PROFILE;
});

/** De teksten van de site, met wat de beheerder heeft aangepast. */
export const getTexts = cache(async () => fillTexts(await getChangedTexts()));

export async function getChangedTexts(): Promise<{ key: string; value: string }[]> {
  const { data, error } = await publicClient().from("site_texts").select("key, value");
  if (error?.code === "PGRST205") return [];
  check(error);
  return data ?? [];
}

/** De cijfers voor het overzicht; null zolang de database-update voor het beheer mist. */
export const getStats = cache(async (): Promise<CmsStats | null> => {
  const { data, error } = await (await sessionClient()).rpc("cms_stats");
  if (error?.code === "PGRST202") return null;
  check(error);
  return data as CmsStats;
});

export const TRASH_PAGE = 200;

export async function getTrash(): Promise<TrashItem[] | null> {
  const { data, error } = await (
    await sessionClient()
  )
    .from("trash")
    .select("id, kind, title, section, thumb_path, files, deleted_at")
    .order("deleted_at", { ascending: false })
    .order("id")
    .limit(TRASH_PAGE);
  if (error?.code === "PGRST205") return null;
  check(error);
  return data as TrashItem[];
}

export function pageNumber(value: string | string[] | undefined) {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? Math.min(page, 100000) : 1;
}
