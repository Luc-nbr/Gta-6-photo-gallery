import { chance } from "./playful";
import type { Photo } from "./types";

const ratio = (photo: Photo) => photo.width / photo.height;

/**
 * Verdeelt de foto's over de voorpagina. Favorieten gaan voor; de rest ligt elke dag anders,
 * zodat er bij een volgend bezoek weer iets nieuws bovenaan ligt.
 */
export function layOut(photos: Photo[], day: string) {
  const order = (photo: Photo) => (photo.is_featured ? -2 : chance(photo.id + day, 3));
  const rest = [...photos].sort((a, b) => order(a) - order(b));
  const count = rest.length;
  const perBand = count < 12 ? 0 : count < 18 ? 4 : count < 30 ? 5 : 6;
  const stack = rest.splice(0, perBand === 0 ? 8 : count < 24 ? 4 : 6);
  const above = rest.splice(0, perBand);
  const below = rest.splice(0, perBand);
  // Voor de scheur een liggende foto die verder nergens ligt, als die er is.
  const wide = rest.findIndex((photo) => ratio(photo) > 1.2);
  const ripped =
    wide >= 0
      ? rest.splice(wide, 1)[0]
      : (stack.slice(1).find((photo) => ratio(photo) > 1.2) ?? stack[0]);
  return { stack, above, below, ripped, wall: rest };
}

export type Block = { photos: Photo[]; kind: "row" | "left" | "right" };

/** Wisselt rijen af met een grote foto naast twee kleine; er blijft nooit één foto over. */
export function blocks(photos: Photo[]): Block[] {
  const pattern = [
    { kind: "left", size: 3 },
    { kind: "row", size: 2 },
    { kind: "right", size: 3 },
    { kind: "row", size: 3 },
  ] as const;
  const result: Block[] = [];
  for (let from = 0, step = 0; from < photos.length; step++) {
    const { kind, size } = pattern[step % pattern.length];
    const left = photos.length - from;
    const take = left - size === 1 ? size + 1 : Math.min(size, left);
    const group = photos.slice(from, from + take);
    if (kind !== "row" && take === 3) {
      // De breedste foto krijgt de meeste ruimte.
      const big = group.reduce((best, photo) => (ratio(photo) > ratio(best) ? photo : best));
      result.push({ kind, photos: [big, ...group.filter((photo) => photo !== big)] });
    } else result.push({ kind: "row", photos: group });
    from += take;
  }
  return result;
}
