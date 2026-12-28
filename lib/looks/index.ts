import type { CSSProperties } from "react";
import { cities } from "./cities";
import { shades, type Shades } from "./color";
import { backs, fill, fronts } from "./fills";
import { lookFonts } from "./fonts";
import { getMoves, type Moves } from "./moves";
import {
  animals,
  buildings,
  life,
  nature,
  parties,
  seasons,
  spotting,
  styles,
  travel,
} from "./themes";
import type { Row } from "./types";

/** Een sfeer voor een album: een papieren decor, een titelbord, kleuren, letters en lijstjes. */
export type Look = {
  id: string;
  name: string;
  group: string;
  sign: string;
  shades: Shades;
  font: { family: string; weight: number; scale: number };
  back: string;
  row: string[];
  hero: string[];
  front: string;
  air: string;
  frame: string;
  moves: Moves;
};

/** Hoe de foto's erbij hangen, als het thema zelf niets voorschrijft. */
const FRAMES: Record<string, string> = {
  tegel: "tegel",
  marmer: "wit",
  steen: "wit",
  hout: "wit",
  lijst: "goud",
  plaat: "wit",
  papier: "scheur",
  krijt: "wit",
};

/** Hier doen de bomen en planten mee in de kleur van het thema, in plaats van groen te zijn. */
const TINTED = new Set(
  "herfst heide bergen mist sneeuwstorm winter sterren zonsondergang zonsopkomst jaren-tachtig delfts-blauw safari motoren western spot-gouden-uur ufo sprookje".split(
    " ",
  ),
);

const toLook =
  (group: string) =>
  ([id, name, font, sign, colors, back, style, front, hero, air, frame]: Row): Look => {
    const [kind, ...plate] = sign.split(" ");
    return {
      id,
      name,
      group,
      sign: kind,
      shades: shades(colors.split(" "), plate, TINTED.has(id)),
      font: lookFonts[font],
      back: backs[back] ?? "",
      row: fill(id, style, [890, 1280]),
      hero: hero.split("|").filter(Boolean),
      front: fronts[front] ?? "",
      air: air ?? "",
      moves: getMoves(id),
      frame: frame ?? FRAMES[kind] ?? "strak",
    };
  };

export const lookGroups = [
  ["Steden", cities],
  ["Vliegtuigspotten", spotting],
  ["Natuur", nature],
  ["Dieren", animals],
  ["Seizoen en weer", seasons],
  ["Feest", parties],
  ["Onderweg", travel],
  ["Gebouwen", buildings],
  ["Stijl en tijd", styles],
  ["Leven", life],
] as const satisfies readonly (readonly [string, Row[]])[];

const rows = new Map(
  lookGroups.flatMap(([group, list]) => list.map((row) => [row[0], { group, row }] as const)),
);
const made = new Map<string, Look>();

/** Het thema bij een id; null als het album er geen heeft of als het niet (meer) bestaat. */
export function getLook(id: string | null | undefined): Look | null {
  const entry = id ? rows.get(id) : undefined;
  if (!entry) return null;
  let look = made.get(entry.row[0]);
  if (!look) made.set(entry.row[0], (look = toLook(entry.group)(entry.row)));
  return look;
}

/** De kleuren van een thema als CSS-variabelen, voor overdag en voor 's nachts. */
export function lookVars({ shades: { day, night }, font }: Look) {
  return {
    ...Object.fromEntries(
      Object.entries(day).map(([key, value]) => [
        `--k-${key}`,
        value === night[key] ? value : `light-dark(${value}, ${night[key]})`,
      ]),
    ),
    "--look-font": font.family,
    "--look-weight": font.weight,
    "--look-scale": font.scale,
  } as CSSProperties;
}

/** Zet de hele pagina in de kleuren van het thema, ook het menu en de voet. */
export function pageColors({ shades: { page } }: Look) {
  return `:root{${Object.entries(page)
    .map(([key, [day, night]]) => `--${key}:light-dark(${day},${night})`)
    .join(";")}}`;
}
