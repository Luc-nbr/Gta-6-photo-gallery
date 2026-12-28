import countries from "./countries.json";
import { project } from "./projection";

/*
 * In welk land ligt een plek? Het antwoord komt uit dezelfde tekening als de kaart, zodat altijd
 * het land kleurt waar het speldje in zit.
 */
type Ring = [x: number, y: number][];
export type Country = { id: string; name: string };

let shapes: { country: Country; rings: Ring[] }[] | null = null;

function load() {
  return (countries as [string, string, string][]).map(([id, name, d]) => ({
    country: { id, name },
    rings: d
      .split("M")
      .slice(1)
      .map((part) => {
        const [start, rest] = part.replace("z", "").split("l");
        let [x, y] = start.split(" ").map(Number);
        const ring: Ring = [[x, y]];
        const steps = rest.trim().split(" ").map(Number);
        for (let i = 0; i + 1 < steps.length; i += 2) {
          ring.push([(x += steps[i]), (y += steps[i + 1])]);
        }
        return ring;
      }),
  }));
}

/** Binnen de lijnen, en zo niet: hoe ver van de dichtstbijzijnde kust. */
function distance(rings: Ring[], x: number, y: number) {
  let inside = false;
  let nearest = Infinity;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, ay] = ring[i];
      const [bx, by] = ring[j];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
      const length = (bx - ax) ** 2 + (by - ay) ** 2;
      const t = length
        ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / length))
        : 0;
      nearest = Math.min(nearest, Math.hypot(ax + t * (bx - ax) - x, ay + t * (by - ay) - y));
    }
  }
  return inside ? 0 : nearest;
}

/** Een klein eiland kan van de kaart gevallen zijn; dan telt het land dat er vlakbij ligt. */
const REACH = 12;
const answers = new Map<string, Country | null>();
const names = new Set((countries as string[][]).map(([, name]) => name));

/** Vaticaanstad en Monaco zijn zelf al een land. */
export const isCountry = (place: string) => names.has(place);

export function countryAt(lat: number, lng: number): Country | null {
  const key = `${lat},${lng}`;
  if (!answers.has(key)) answers.set(key, search(lat, lng));
  return answers.get(key)!;
}

function search(lat: number, lng: number): Country | null {
  const { x, y } = project(lat, lng);
  let best: Country | null = null;
  let closest = REACH;
  for (const { country, rings } of (shapes ??= load())) {
    const away = distance(rings, x, y);
    // Een dwergstaat ligt soms in een gat dat te klein is om te knippen; het kleinste land wint.
    if (away < closest || (away === 0 && best && rings.length === 1 && rings[0].length < 12)) {
      closest = away;
      best = country;
    }
  }
  return best;
}
