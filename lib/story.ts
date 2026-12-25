import type { Photo } from "./types";

export type StoryPhoto = Pick<
  Photo,
  "id" | "title" | "thumb_path" | "large_path" | "width" | "height" | "color"
>;
/** De kolommen van een StoryPhoto, voor in een Supabase-select. */
export const STORY_PHOTO = "id, title, thumb_path, large_path, width, height, color";

export type Scene = { photo: StoryPhoto; heading: string; body: string };
export type Story = {
  title: string;
  intro: string;
  theme: string;
  is_live: boolean;
  scenes: Scene[];
};

export const MAX_SCENES = 40;

/** back, ink en face kleuren alleen het keuzekaartje in het beheer. */
export const storyThemes = [
  {
    id: "theater",
    name: "Theater",
    hint: "Doek open, spot aan, elke foto is een decor.",
    back: "#7d0f1d",
    ink: "#ecca7c",
    face: "",
  },
  {
    id: "politie",
    name: "Politieonderzoek",
    hint: "Bewijsstukken op een prikbord, met rood draad.",
    back: "#d9b577",
    ink: "#2c2113",
    face: "Special Elite",
  },
  {
    id: "nieuws",
    name: "Extra nieuws",
    hint: "Een live-uitzending met lopende nieuwsbalk.",
    back: "#0b2350",
    ink: "#ffffff",
    face: "Anton",
  },
  {
    id: "film",
    name: "Stomme film",
    hint: "Zwart-wit, krassen en tussentitels.",
    back: "#1b1917",
    ink: "#efe5cf",
    face: "Limelight",
  },
  {
    id: "strip",
    name: "Stripboek",
    hint: "Kaders, stippen en grote koppen.",
    back: "#ffd23c",
    ink: "#14110b",
    face: "Anton",
  },
  {
    id: "bewaking",
    name: "Bewakingscamera",
    hint: "Meekijken vanuit de meldkamer.",
    back: "#06140a",
    ink: "#a9f5b4",
    face: "VT323",
  },
  {
    id: "roadtrip",
    name: "Roadtrip",
    hint: "Een stapel ansichtkaarten van onderweg.",
    back: "#a9e0df",
    ink: "#143c42",
    face: "Pacifico",
  },
  {
    id: "videogame",
    name: "Videogame",
    hint: "Pixels, levels en een tekstvenster.",
    back: "#1c2b4a",
    ink: "#ffd23c",
    face: '"Press Start 2P"',
  },
  {
    id: "sprookje",
    name: "Sprookjesboek",
    hint: "Een oud boek waarvan je de bladzijden omslaat.",
    back: "#efe0bd",
    ink: "#4a1d17",
    face: "IM Fell English",
  },
  {
    id: "chat",
    name: "Groepschat",
    hint: "Het verhaal komt binnen als berichtjes.",
    back: "#1f6f54",
    ink: "#ffffff",
    face: "var(--body)",
  },
  {
    id: "museum",
    name: "Museum",
    hint: "Je wandelt langs een muur met ingelijste werken.",
    back: "#66766a",
    ink: "#ffffff",
    face: "Italiana",
  },
  {
    id: "doka",
    name: "Donkere kamer",
    hint: "De foto komt langzaam op in het ontwikkelbad.",
    back: "#4a0604",
    ink: "#ff9d85",
    face: "Permanent Marker",
  },
  {
    id: "vertrek",
    name: "Vertrekhal",
    hint: "Een groot bord vol ratelende klepjes.",
    back: "#22252a",
    ink: "#ffe169",
    face: "Anton",
  },
  {
    id: "krant",
    name: "Krant",
    hint: "Elke scène draait als voorpagina het beeld in.",
    back: "#e9e4d8",
    ink: "#1c1a17",
    face: "UnifrakturCook",
  },
  {
    id: "puzzel",
    name: "Legpuzzel",
    hint: "De stukjes schuiven op tafel in elkaar.",
    back: "#cfe0ee",
    ink: "#1f3f66",
    face: "Shrikhand",
  },
  {
    id: "gokkast",
    name: "Gokkast",
    hint: "Drie rollen draaien en vallen op de foto.",
    back: "#b3121d",
    ink: "#ffe9a8",
    face: "Limelight",
  },
  {
    id: "ruimte",
    name: "Ruimteschip",
    hint: "Uitzicht door de patrijspoort, met logboek.",
    back: "#e6dfcf",
    ink: "#b8431c",
    face: "Anton",
  },
  {
    id: "schatkaart",
    name: "Schatkaart",
    hint: "Een perkament rolt uit, X wijst de plek aan.",
    back: "#e3c78f",
    ink: "#5a2d14",
    face: "IM Fell English",
  },
  {
    id: "western",
    name: "Gezocht",
    hint: "Opsporingsposters aan de muur van de saloon.",
    back: "#6e4424",
    ink: "#f3dfb4",
    face: "Rye",
  },
  {
    id: "vinyl",
    name: "Platenspeler",
    hint: "De foto is de hoes, het verhaal de songtekst.",
    back: "#e0742a",
    ink: "#fff0d2",
    face: "Shrikhand",
  },
  {
    id: "kijkdoos",
    name: "Kijkdoos",
    hint: "Gluur door het gaatje in een kartonnen wereld.",
    back: "#c49a68",
    ink: "#3d2712",
    face: "Caveat Brush",
  },
  {
    id: "billboard",
    name: "Billboard",
    hint: "Kantelende latten langs de snelweg.",
    back: "#0d6b3f",
    ink: "#ffffff",
    face: "var(--body)",
  },
  {
    id: "veiling",
    name: "Veilinghuis",
    hint: "Bordjes omhoog, de prijs loopt op. Verkocht!",
    back: "#4b4a1f",
    ink: "#f5e6b0",
    face: "Italiana",
  },
  {
    id: "restaurant",
    name: "Restaurant",
    hint: "Onder elke stolp ligt de volgende gang.",
    back: "#faf7f0",
    ink: "#23372c",
    face: "Italiana",
  },
  {
    id: "lift",
    name: "Liftrit",
    hint: "Op elke verdieping gaan de deuren open.",
    back: "#1e4a4a",
    ink: "#e2b878",
    face: "Limelight",
  },
  {
    id: "computer",
    name: "Oude computer",
    hint: "Vensters stapelen zich op, in 256 kleuren.",
    back: "#0f7f80",
    ink: "#ffffff",
    face: "Tahoma, sans-serif",
  },
  {
    id: "zaklamp",
    name: "Zaklamp",
    hint: "Zoek in het donker met je eigen lichtbundel.",
    back: "#0e1112",
    ink: "#f6eec0",
    face: "Caveat Brush",
  },
  {
    id: "graffiti",
    name: "Straatkunst",
    hint: "De foto wordt op een bakstenen muur gespoten.",
    back: "#a4553c",
    ink: "#ffffff",
    face: "Permanent Marker",
  },
  {
    id: "sneeuwbol",
    name: "Sneeuwbol",
    hint: "Eén keer schudden en er staat een ander tafereel.",
    back: "#bcd9e4",
    ink: "#7a2230",
    face: "Pacifico",
  },
  {
    id: "fotohokje",
    name: "Fotohokje",
    hint: "Flits! De strook schuift een foto verder.",
    back: "#e9a81f",
    ink: "#2b1a0a",
    face: "Tilt Neon",
  },
] as const;

export type ThemeId = (typeof storyThemes)[number]["id"];

export function themeId(value: string): ThemeId {
  return storyThemes.find((theme) => theme.id === value)?.id ?? "theater";
}

/** Zet een rij uit de database om; de scènes komen al gesorteerd binnen. */
export function toStory(row: {
  title: string;
  intro: string;
  theme: string;
  is_live: boolean;
  story_scenes: unknown;
}): Story {
  const { story_scenes, ...story } = row;
  return { ...story, scenes: story_scenes as Scene[] };
}
export const STORY_COLUMNS = `title, intro, theme, is_live, story_scenes(heading, body, photo:photos!inner(${STORY_PHOTO}))`;
