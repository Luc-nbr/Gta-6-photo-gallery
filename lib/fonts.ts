import type { CSSProperties } from "react";

export const DEFAULT_FONT = "shrikhand";

/**
 * Lettertypes waaruit je per album kiest. `scale` trekt de maten gelijk: de ene letter
 * valt veel breder uit dan de andere. De bestanden zelf staan in app/layout.tsx.
 */
export const albumFonts = [
  { id: DEFAULT_FONT, name: "Zwierig", family: '"Shrikhand"', scale: 1 },
  { id: "pacifico", name: "Strandtent", family: '"Pacifico"', scale: 0.86 },
  { id: "tilt-neon", name: "Neonreclame", family: '"Tilt Neon"', scale: 1 },
  { id: "limelight", name: "Art deco", family: '"Limelight"', scale: 0.92 },
  { id: "italiana", name: "Chique", family: '"Italiana"', scale: 1.08 },
  { id: "anton", name: "Filmposter", family: '"Anton"', scale: 1.08 },
  { id: "rye", name: "Saloon", family: '"Rye"', scale: 0.84 },
  { id: "permanent-marker", name: "Graffiti", family: '"Permanent Marker"', scale: 0.92 },
  { id: "caveat-brush", name: "Handgeschreven", family: '"Caveat Brush"', scale: 1.2 },
  { id: "press-start-2p", name: "Speelhal", family: '"Press Start 2P"', scale: 0.52 },
];

/** Zet het lettertype van een album klaar voor alles met de klasse `album-type`. */
export function fontStyle(id: string | undefined) {
  const font = albumFonts.find((item) => item.id === id) ?? albumFonts[0];
  return { "--album-font": font.family, "--album-scale": font.scale } as CSSProperties;
}
