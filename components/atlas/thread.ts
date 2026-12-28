import type { Point } from "@/lib/atlas/map-view";

type Bend = [from: Point, over: Point, to: Point];

const between = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

/** Een los gespannen draad tussen twee spelden; om en om naar links en naar rechts. */
function bend(from: Point, to: Point, index: number): Bend {
  const middle = between(from, to, 0.5);
  const side = index % 2 ? 0.13 : -0.17;
  return [from, { x: middle.x - (to.y - from.y) * side, y: middle.y + (to.x - from.x) * side }, to];
}

const say = ({ x, y }: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** De draad langs alle punten, tot en met `length` stukken; 2,5 is halverwege het derde stuk. */
export function threadPath(points: Point[], length: number) {
  let d = points[0] ? `M${say(points[0])}` : "";
  for (let i = 0; i < Math.min(points.length - 1, Math.ceil(length)); i++) {
    const [from, over, to] = bend(points[i], points[i + 1], i);
    const t = Math.min(1, length - i);
    const half = between(from, over, t);
    d += `Q${say(half)} ${say(between(half, between(over, to, t), t))}`;
  }
  return d;
}

/** Waar het vliegtuigje hangt, en welke kant het op kijkt. */
export function onThread(points: Point[], length: number) {
  const index = Math.max(0, Math.min(points.length - 2, Math.floor(length)));
  const [from, over, to] = bend(points[index], points[index + 1], index);
  const t = Math.min(1, length - index);
  const [a, b] = [between(from, over, t), between(over, to, t)];
  return { ...between(a, b, t), angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 90 };
}
