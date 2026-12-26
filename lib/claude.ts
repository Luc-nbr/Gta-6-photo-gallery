import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { albumPath, fileSpot } from "./photo";
import { sections, site } from "./site";
import { statusOf } from "./status";
import { MAX_SCENES, storyThemes } from "./story";
import { publicClient } from "./supabase/server";
import type { Album } from "./types";

/*
 * De gereedschappen die Claude krijgt via /mcp. De sleutel gaat bij elke aanroep mee
 * naar de database; die controleert hem en laat alleen de verhalen aanpassen.
 */

const PHOTOS_PER_PAGE = 200;
const PHOTOS_PER_LOOK = 4;

type StoredScene = { photo_id: string; heading: string; body: string };
type StoredStory = {
  album_id: string;
  title: string;
  intro: string;
  theme: string;
  is_live: boolean;
  scenes: StoredScene[];
};

const themeIds = storyThemes.map((theme) => theme.id) as [string, ...string[]];
const themeList = storyThemes.map(({ id, name, hint }) => `${id}: ${name}. ${hint}`).join("\n");

const album = z.string().describe("Webadres (slug) van het album, uit albums_bekijken");
const photoId = z.uuid().describe("Id van de foto, uit album_bekijken");
const heading = z.string().trim().max(80).describe("Korte kop boven de scène, hoogstens 80 tekens");
const body = z
  .string()
  .trim()
  .max(500)
  .describe("Wat er gebeurt, hoogstens 500 tekens; één tot drie zinnen leest het prettigst");

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

const json = (value: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(value, null, 1) }],
});

export function claudeServer(key: string, origin: string, cms: string) {
  const server = new McpServer(
    { name: "leonida", title: site.name, version: "1.0.0" },
    {
      instructions:
        `${site.name} heeft drie onderdelen: een openbaar portfolio, een openbare flightsim-afdeling, en GTA 6 (18+, alleen voor de gastenlijst). Bij elk album kan één verhaal horen: een reeks scènes, elk met een foto, ` +
        "een kop en een tekst, afgespeeld in een thema. Bekijk eerst het album en de foto's zelf (fotos_zien), zodat " +
        "de tekst klopt met wat er te zien is. Schrijf in het Nederlands, tenzij de gebruiker iets anders vraagt. " +
        "Een nieuw verhaal is verborgen; maak het alleen zichtbaar als de gebruiker dat wil.",
    },
  );
  // Met de sleutel erbij laat de database ook de afgeschermde albums zien.
  const database = publicClient({ "x-claude-key": key });

  async function find(slug: string) {
    const { data: found, error } = await database
      .from("album_overview")
      .select("*")
      .eq("slug", slug)
      .maybeSingle<Album>();
    check(error);
    if (!found) throw new Error(`Er is geen album "${slug}". Kijk in albums_bekijken.`);
    return found;
  }
  async function stories(albumId?: string) {
    const { data, error } = await database.rpc("claude_stories", {
      claude_key: key,
      for_album: albumId ?? null,
    });
    check(error);
    return data as StoredStory[];
  }
  async function save(album: Album, patch: Partial<StoredStory>) {
    const { error } = await database.rpc("claude_save_story", {
      claude_key: key,
      for_album: album.id,
      patch,
    });
    check(error);
    const [story] = await stories(album.id);
    const visible = story.is_live && story.scenes.length > 0;
    return json({
      opgeslagen: summary(story),
      bekijken: visible
        ? `${origin}${albumPath(album)}/verhaal`
        : `${cms}/admin/albums/${album.id}/verhaal (nog verborgen; alleen de beheerder ziet het)`,
    });
  }

  server.registerTool(
    "albums_bekijken",
    {
      title: "Albums bekijken",
      description: "Alle albums, met het aantal foto's en of er al een verhaal bij hoort.",
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => {
      const [albums, all] = await Promise.all([
        database
          .from("album_overview")
          .select("*")
          .order("section", { ascending: false })
          .order("sort_order")
          .order("created_at", { ascending: false })
          .overrideTypes<Album[], { merge: false }>(),
        stories(),
      ]);
      check(albums.error);
      return json(
        (albums.data ?? []).map(
          ({ id, section, slug, title, description, photo_count, published_at }) => {
            const story = all.find((item) => item.album_id === id);
            return {
              album: slug,
              onderdeel: sections[section].name,
              titel: title,
              beschrijving: description,
              status: statusOf(published_at),
              fotos: photo_count,
              verhaal: story ? summary(story) : null,
            };
          },
        ),
      );
    },
  );

  server.registerTool(
    "album_bekijken",
    {
      title: "Album en verhaal bekijken",
      description:
        "De foto's van een album (nieuwste eerst) met titel, bijschrift en plek, en het hele verhaal met alle scènes op volgorde.",
      inputSchema: {
        album,
        vanaf: z
          .int()
          .min(0)
          .default(0)
          .describe(`Sla zoveel foto's over; er komen er ${PHOTOS_PER_PAGE} per keer`),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ album: slug, vanaf }) => {
      const found = await find(slug);
      const [photos, [story]] = await Promise.all([
        vanaf < found.photo_count
          ? database
              .from("photos")
              .select("id, title, caption, location, width, height")
              .eq("album_id", found.id)
              .order("created_at", { ascending: false })
              .order("id")
              .range(vanaf, vanaf + PHOTOS_PER_PAGE - 1)
          : { data: [], error: null },
        stories(found.id),
      ]);
      check(photos.error);
      return json({
        titel: found.title,
        beschrijving: found.description,
        aantal_fotos: found.photo_count,
        fotos: photos.data,
        verhaal: story ? { ...summary(story), scenes: story.scenes } : null,
      });
    },
  );

  server.registerTool(
    "fotos_zien",
    {
      title: "Foto's zien",
      description: `Laat de foto's zelf zien, hoogstens ${PHOTOS_PER_LOOK} per keer.`,
      inputSchema: { foto_ids: z.array(photoId).min(1).max(PHOTOS_PER_LOOK) },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ foto_ids }) => {
      const { data, error } = await database
        .from("photos")
        .select("id, title, thumb_path")
        .in("id", foto_ids);
      check(error);
      const shown = await Promise.all(
        foto_ids.map(async (id) => {
          const photo = data?.find((row) => row.id === id);
          if (!photo) return [{ type: "text" as const, text: `${id}: deze foto bestaat niet.` }];
          const { bucket, key: file } = fileSpot(photo.thumb_path);
          const { data: image } = await database.storage.from(bucket).download(file);
          if (!image) return [{ type: "text" as const, text: `${id}: laden is niet gelukt.` }];
          return [
            { type: "text" as const, text: `${id}: ${photo.title || "zonder titel"}` },
            {
              type: "image" as const,
              data: Buffer.from(await image.arrayBuffer()).toString("base64"),
              mimeType: image.type || "image/webp",
            },
          ];
        }),
      );
      return { content: shown.flat() };
    },
  );

  server.registerTool(
    "verhaal_opslaan",
    {
      title: "Verhaal opslaan",
      description:
        "Maakt het verhaal bij een album of past het aan. Wat je weglaat blijft zoals het was. Geef je scenes mee, dan vervangen die " +
        "de hele lijst, in de volgorde waarin je ze geeft; neem dus ook de scènes op die moeten blijven.",
      inputSchema: {
        album,
        titel: z.string().trim().max(120).optional(),
        openingszin: z.string().trim().max(400).optional(),
        thema: z
          .enum(themeIds)
          .optional()
          .describe(`Hoe het verhaal wordt afgespeeld:\n${themeList}`),
        scenes: z
          .array(z.object({ foto_id: photoId, kop: heading.default(""), tekst: body.default("") }))
          .max(MAX_SCENES)
          .refine((list) => new Set(list.map((scene) => scene.foto_id)).size === list.length, {
            message: "Een foto kan maar één keer in een verhaal voorkomen.",
          })
          .optional()
          .describe("Foto's uit dit album, elk hoogstens één keer"),
        zichtbaar: z.boolean().optional().describe("Of bezoekers het verhaal op de site zien"),
      },
      annotations: { destructiveHint: true, idempotentHint: true, openWorldHint: false },
    },
    async ({ album: slug, titel, openingszin, thema, scenes, zichtbaar }) => {
      const found = await find(slug);
      return save(found, {
        title: titel,
        intro: openingszin,
        theme: thema,
        is_live: zichtbaar,
        scenes: scenes?.map((scene) => ({
          photo_id: scene.foto_id,
          heading: scene.kop,
          body: scene.tekst,
        })),
      });
    },
  );

  server.registerTool(
    "scene_aanpassen",
    {
      title: "Eén scène aanpassen",
      description: "Verandert de kop of tekst van één scène; de rest van het verhaal blijft staan.",
      inputSchema: { album, foto_id: photoId, kop: heading.optional(), tekst: body.optional() },
      annotations: { destructiveHint: true, idempotentHint: true, openWorldHint: false },
    },
    async ({ album: slug, foto_id, kop, tekst }) => {
      const found = await find(slug);
      const [story] = await stories(found.id);
      if (!story?.scenes.some((scene) => scene.photo_id === foto_id)) {
        throw new Error("Deze foto zit niet in het verhaal. Voeg hem toe met verhaal_opslaan.");
      }
      return save(found, {
        scenes: story.scenes.map((scene) =>
          scene.photo_id === foto_id
            ? { ...scene, heading: kop ?? scene.heading, body: tekst ?? scene.body }
            : scene,
        ),
      });
    },
  );

  server.registerTool(
    "verhaal_verwijderen",
    {
      title: "Verhaal verwijderen",
      description:
        "Gooit het verhaal bij een album voorgoed weg. De foto's en het album blijven. Vraag de gebruiker eerst of dat de bedoeling is; " +
        "verbergen kan ook, met verhaal_opslaan en zichtbaar: false.",
      inputSchema: { album },
      annotations: { destructiveHint: true, idempotentHint: true, openWorldHint: false },
    },
    async ({ album: slug }) => {
      const found = await find(slug);
      const { data, error } = await database.rpc("claude_delete_story", {
        claude_key: key,
        for_album: found.id,
      });
      check(error);
      return json(data ? "Het verhaal is verwijderd." : "Dit album had geen verhaal.");
    },
  );

  return server;
}

function summary(story: StoredStory) {
  return {
    titel: story.title,
    openingszin: story.intro,
    thema: story.theme,
    zichtbaar: story.is_live,
    aantal_scenes: story.scenes.length,
  };
}
