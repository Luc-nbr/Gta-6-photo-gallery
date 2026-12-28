import { stencils } from "./stencils";

/*
 * Een klein tekendoosje voor papieren decors. Een tekening is een regel tekst: een
 * hoofdletter pakt een kleur, een kleine letter tekent een vorm, daarachter de maten.
 * x is het midden, y begint op de grond en loopt omhoog. Bijvoorbeeld: "A r 0 0 60 120 B t 0 120 70 40".
 */
export type Tone = "A" | "B" | "C" | "D" | "F" | "G" | "K" | "L" | "S" | "W" | "Y";
export type Shape = { tone: Tone; d: string };
type Point = readonly [number, number];
/** Een lijnstuk (1 punt) of een bocht (3 punten). */
type Outline = { from: Point; steps: Point[][] };

const ROUND = 0.5523;

function poly(points: Point[]): Outline {
  return { from: points[0], steps: points.slice(1).map((point) => [point]) };
}
const box = (x: number, y: number, w: number, h: number) =>
  poly([
    [x - w / 2, y],
    [x + w / 2, y],
    [x + w / 2, y + h],
    [x - w / 2, y + h],
  ]);
function oval(x: number, y: number, rx: number, ry: number): Outline {
  const [kx, ky] = [rx * ROUND, ry * ROUND];
  return {
    from: [x - rx, y],
    steps: [
      [
        [x - rx, y + ky],
        [x - kx, y + ry],
        [x, y + ry],
      ],
      [
        [x + kx, y + ry],
        [x + rx, y + ky],
        [x + rx, y],
      ],
      [
        [x + rx, y - ky],
        [x + kx, y - ry],
        [x, y - ry],
      ],
      [
        [x - kx, y - ry],
        [x - rx, y - ky],
        [x - rx, y],
      ],
    ],
  };
}
function dome(x: number, y: number, w: number, h: number): Outline {
  const kx = (w / 2) * ROUND;
  return {
    from: [x - w / 2, y],
    steps: [
      [
        [x - w / 2, y + h * ROUND],
        [x - kx, y + h],
        [x, y + h],
      ],
      [
        [x + kx, y + h],
        [x + w / 2, y + h * ROUND],
        [x + w / 2, y],
      ],
    ],
  };
}
function arch(x: number, y: number, w: number, h: number): Outline {
  const top = dome(x, y + Math.max(0, h - w / 2), w, Math.min(h, w / 2));
  return { from: [x - w / 2, y], steps: [[top.from], ...top.steps, [[x + w / 2, y]]] };
}
/** Spiegelt een rechterhelft om de as van x. */
function mirrored(x: number, base: Point, steps: Point[][]): Outline {
  const points = [base, ...steps.flat()];
  const flip = ([px, py]: Point): Point => [2 * x - px, py];
  const back: Point[][] = [];
  const all = points.map(flip).reverse();
  let at = 1;
  for (const step of [...steps].reverse()) {
    back.push(all.slice(at, at + step.length));
    at += step.length;
  }
  return { from: base, steps: [...steps, ...back] };
}
function smooth(points: Point[], closed: boolean): Outline {
  const n = points.length;
  const at = (i: number) =>
    closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))];
  const steps: Point[][] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    steps.push([
      [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6],
      [c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6],
      c,
    ]);
  }
  return { from: points[0], steps };
}
/** Een lijn met dikte, als vlak. */
function stroke(points: Point[], thick: number): Outline {
  const line: Point[] = [];
  const curve = smooth(points, false);
  let from = curve.from;
  line.push(from);
  for (const [a, b, c] of curve.steps) {
    for (let i = 1; i <= 6; i++) {
      const t = i / 6;
      const u = 1 - t;
      line.push(
        [0, 1].map(
          (k) => u ** 3 * from[k] + 3 * u * u * t * a[k] + 3 * u * t * t * b[k] + t ** 3 * c[k],
        ) as unknown as Point,
      );
    }
    from = c;
  }
  const side = (sign: number) =>
    line.map((point, i): Point => {
      const [p, q] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
      const length = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const k = (sign * thick) / 2 / length;
      return [point[0] - (q[1] - p[1]) * k, point[1] + (q[0] - p[0]) * k];
    });
  return poly([...side(1), ...side(-1).reverse()]);
}
const pairs = (n: number[]) => n.flatMap((value, i): Point[] => (i % 2 ? [] : [[value, n[i + 1]]]));
const row = <T>(x: number, w: number, n: number, make: (cx: number, step: number) => T) =>
  Array.from({ length: n }, (_, i) => make(x - w / 2 + (w / n) * (i + 0.5), w / n));

const shapes: Record<string, (...n: number[]) => Outline[]> = {
  /** recht blok */
  r: (x, y, w, h) => [box(x, y, w, h)],
  /** driehoek */
  t: (x, y, w, h) => [
    poly([
      [x - w / 2, y],
      [x + w / 2, y],
      [x, y + h],
    ]),
  ],
  /** koepel */
  d: (x, y, w, h) => [dome(x, y, w, h)],
  /** ui */
  o: (x, y, w, h) => [
    mirrored(
      x,
      [x + w * 0.3, y],
      [
        [
          [x + w * 0.62, y + h * 0.16],
          [x + w * 0.6, y + h * 0.5],
          [x + w * 0.2, y + h * 0.68],
        ],
        [
          [x + w * 0.08, y + h * 0.76],
          [x + w * 0.03, y + h * 0.88],
          [x, y + h],
        ],
      ],
    ),
  ],
  /** cirkel */
  c: (x, y, r) => [oval(x, y, r, r)],
  /** ovaal, y is het midden */
  e: (x, y, w, h) => [oval(x, y, w / 2, h / 2)],
  /** toelopend blok, k is de breedte bovenaan */
  h: (x, y, w, h, k) => [
    poly([
      [x - w / 2, y],
      [x + w / 2, y],
      [x + k / 2, y + h],
      [x - k / 2, y + h],
    ]),
  ],
  /** holle spits */
  s: (x, y, w, h) => [
    mirrored(
      x,
      [x + w / 2, y],
      [
        [
          [x + w * 0.24, y + h * 0.2],
          [x + w * 0.09, y + h * 0.5],
          [x, y + h],
        ],
      ],
    ),
  ],
  /** trapgevel */
  g: (x, y, w, h) => {
    const points: Point[] = [];
    for (let i = 0; i < 4; i++) {
      points.push([x + (w / 2) * (1 - i / 4.6), y + (h * i) / 4]);
      points.push([x + (w / 2) * (1 - i / 4.6), y + (h * (i + 1)) / 4]);
    }
    return [poly([...points, ...points.map(([px, py]): Point => [2 * x - px, py]).reverse()])];
  },
  /** klokgevel */
  b: (x, y, w, h) => [
    mirrored(
      x,
      [x + w / 2, y],
      [
        [
          [x + w * 0.46, y + h * 0.34],
          [x + w * 0.24, y + h * 0.3],
          [x + w * 0.24, y + h * 0.7],
        ],
        [
          [x + w * 0.22, y + h * 0.92],
          [x + w * 0.1, y + h],
          [x, y + h],
        ],
      ],
    ),
  ],
  /** boog, dicht */
  a: (x, y, w, h) => [arch(x, y, w, h)],
  /** rij van n bogen over breedte w */
  v: (x, y, w, h, n) => row(x, w, n, (cx, step) => arch(cx, y, step * 0.62, h)),
  /** ramen: nx bij ny */
  w: (x, y, w, h, nx, ny) =>
    row(x, w, nx, (cx, sx) =>
      row(y + h / 2, h, ny, (cy, sy) => box(cx, cy - sy * 0.3, sx * 0.46, sy * 0.6)),
    ).flat(),
  /** kantelen */
  m: (x, y, w, h, n) => row(x, w, n, (cx, step) => box(cx, y, step * 0.56, h)),
  /** zuilen */
  k: (x, y, w, h, n) => row(x, w, n, (cx, step) => box(cx, y, step * 0.36, h)),
  /** lijn */
  l: (x1, y1, x2, y2, thick) => [
    stroke(
      [
        [x1, y1],
        [x2, y2],
      ],
      thick,
    ),
  ],
  /** hoekig vlak */
  p: (...n) => [poly(pairs(n))],
  /** rond vlak door de punten */
  f: (...n) => [smooth(pairs(n), true)],
  /** ronde lijn: eerst de dikte */
  n: (thick, ...n) => [stroke(pairs(n), thick)],
  /** ring: straal en dikte */
  u: (x, y, r, thick) => [
    stroke(
      Array.from({ length: 13 }, (_, i): Point => {
        const turn = (i / 12) * Math.PI * 2;
        return [x + Math.cos(turn) * r, y + Math.sin(turn) * r];
      }),
      thick,
    ),
  ],
  /** n spaken binnen straal r */
  i: (x, y, r, thick, n) =>
    Array.from({ length: n }, (_, i) => {
      const turn = (i / n) * Math.PI * 2;
      return stroke(
        [
          [x, y],
          [x + Math.cos(turn) * r, y + Math.sin(turn) * r],
        ],
        thick,
      );
    }),
  /** ster met n punten */
  x: (x, y, r, n) => [
    poly(
      Array.from({ length: n * 2 }, (_, i): Point => {
        const turn = (i / n) * Math.PI + Math.PI / 2;
        const reach = i % 2 ? r * 0.44 : r;
        return [x + Math.cos(turn) * reach, y + Math.sin(turn) * reach];
      }),
    ),
  ],
};

export const WIDTH = 1600;
export const HEIGHT = 480;
const parsed = new Map<string, { tone: Tone; line: Outline }[]>();

function parse(drawing: string): { tone: Tone; line: Outline }[] {
  const known = parsed.get(drawing);
  if (known) return known;
  const lines: { tone: Tone; line: Outline }[] = [];
  let tone: Tone = "A";
  for (const [part] of drawing.matchAll(/[A-Z]|\*?[a-z]+[^a-zA-Z*]*/g)) {
    if (/^[A-Z]/.test(part)) {
      tone = part as Tone;
      continue;
    }
    const name = part.match(/[a-z]+/)![0];
    const numbers = (part.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    if (part.startsWith("*")) {
      // Een sjabloon: plek, maat, draaiing in graden, en -1 om te spiegelen.
      const [x, y, size = 1, degrees = 0, flip = 1] = numbers;
      const turn = (degrees * Math.PI) / 180;
      const [cos, sin] = [Math.cos(turn) * size, Math.sin(turn) * size];
      const move = ([px, py]: Point): Point => [
        x + (px * cos - py * sin) * flip,
        y + px * sin + py * cos,
      ];
      for (const item of parse(stencils[name])) {
        lines.push({
          tone: item.tone,
          line: {
            from: move(item.line.from),
            steps: item.line.steps.map((step) => step.map(move)),
          },
        });
      }
    } else {
      for (const line of shapes[name](...numbers)) lines.push({ tone, line });
    }
  }
  parsed.set(drawing, lines);
  return lines;
}

const say = ([x, y]: Point) => `${+x.toFixed(1)} ${+(HEIGHT - y).toFixed(1)}`;

/** Alles dezelfde kant op tekenen, anders vallen er gaten waar twee vormen overlappen. */
function wound({ from, steps }: Outline): Outline {
  const points = [from, ...steps.flat()];
  let area = 0;
  points.forEach(([x, y], i) => {
    const [nx, ny] = points[(i + 1) % points.length];
    area += x * ny - nx * y;
  });
  if (area >= 0) return { from, steps };
  const back = points.reverse();
  let at = 1;
  return {
    from: back[0],
    steps: [...steps].reverse().map((step) => back.slice(at, (at += step.length))),
  };
}

/** Hangt of vliegt dit stuk, los van de grond? */
export function floats(drawing: string) {
  return parse(drawing).every(({ line }) =>
    [line.from, ...line.steps.flat()].every(([, y]) => y > 58),
  );
}

/** Eén los figuurtje met een passend kader, om mee te laten reizen of vliegen. */
export function cutOut(name: string) {
  const points = parse(stencils[name]).flatMap(({ line }) => [line.from, ...line.steps.flat()]);
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => HEIGHT - y)];
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [width, height] = [Math.max(...xs) - left, Math.max(...ys) - top];
  return {
    box: [left, top, width, height].map(Math.round).join(" "),
    ratio: width / height,
    shapes: draw(stencils[name]),
  };
}

/** Van tekenregel naar SVG-paden, één per aaneengesloten kleur. */
export function draw(drawing: string): Shape[] {
  const result: Shape[] = [];
  for (const { tone, line: outline } of parse(drawing)) {
    const line = wound(outline);
    const d = `M${say(line.from)}${line.steps
      .map((step) => (step.length === 3 ? "C" : "L") + step.map(say).join(" "))
      .join("")}Z`;
    const last = result.at(-1);
    if (last?.tone === tone) last.d += d;
    else result.push({ tone, d });
  }
  return result;
}
