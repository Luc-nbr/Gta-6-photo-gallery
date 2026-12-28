import type { Point } from "@/lib/atlas/map-view";

type Box = { x: number; y: number; w: number; h: number };
export type Side = "onder" | "rechts" | "links" | "boven";
/** Eén speld op de kaart: wie eronder zitten, en aan welke kant de afdruk hangt. */
export type Pin = { members: number[]; side: Side | null };

const hit = (a: Box, b: Box) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Dichterbij dan dit delen albums één speld. */
export const CROWD = 25;

function hang(side: Side, { x, y }: Point, w: number, h: number): Box {
  switch (side) {
    case "onder":
      return { x: x - w / 2, y: y + 7, w, h };
    case "boven":
      return { x: x - w / 2, y: y - 40 - h, w, h };
    case "rechts":
      return { x: x + 17, y: y - 18 - h / 2, w, h };
    case "links":
      return { x: x - 17 - w, y: y - 18 - h / 2, w, h };
  }
}

/** Verdeelt de spelden, en hangt een afdruk alleen op waar plek is. `first` gaat voor. */
export function arrange(points: Point[], sizes: { w: number; h: number }[], first: number | null) {
  const order = points.map((_, index) => index);
  if (first !== null) order.sort((a, b) => Number(b === first) - Number(a === first));
  const pins = new Map<number, Pin>();
  for (const index of order) {
    const near = [...pins.keys()].find(
      (leader) =>
        Math.hypot(points[leader].x - points[index].x, points[leader].y - points[index].y) < CROWD,
    );
    if (near === undefined) pins.set(index, { members: [index], side: null });
    else pins.get(near)!.members.push(index);
  }
  const taken: Box[] = [...pins.keys()].map((index) => ({
    x: points[index].x - 11,
    y: points[index].y - 34,
    w: 22,
    h: 38,
  }));
  for (const [index, pin] of pins) {
    const { w, h } = sizes[index];
    for (const side of ["onder", "rechts", "links", "boven"] as const) {
      const box = hang(side, points[index], w + 6, h + 6);
      if (taken.some((other) => hit(box, other))) continue;
      pin.side = side;
      taken.push(box);
      break;
    }
  }
  return pins;
}
