/*
 * Uit zes gekozen kleuren volgt de rest: de nachtversie van het decor en een rustige
 * pagina eromheen. Alle leesbare combinaties worden hier op contrast gezet.
 */
type Lch = [lightness: number, chroma: number, hue: number];

function parse(hex: string) {
  const full = hex.length === 3 ? hex.replace(/./g, "$&$&") : hex;
  return [0, 2, 4].map((at) => {
    const value = parseInt(full.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
}
function toLch(hex: string): Lch {
  const [r, g, b] = parse(hex);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const c = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    Math.hypot(a, c),
    Math.atan2(c, a),
  ];
}
function toRgb([lightness, chroma, hue]: Lch) {
  const a = chroma * Math.cos(hue);
  const b = chroma * Math.sin(hue);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
function toHex([lightness, chroma, hue]: Lch) {
  // Buiten het bereik van een scherm: net zo lang grijzer tot het past.
  let rgb = toRgb([lightness, chroma, hue]);
  for (let c = chroma; c > 0 && rgb.some((v) => v < -0.002 || v > 1.002); c -= 0.004) {
    rgb = toRgb([lightness, Math.max(0, c), hue]);
  }
  return `#${rgb
    .map((value) => {
      const v = Math.min(1, Math.max(0, value));
      const shown = v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
      return Math.round(shown * 255)
        .toString(16)
        .padStart(2, "0");
    })
    .join("")}`;
}
const light = (hex: string) => {
  const [r, g, b] = parse(hex.replace("#", ""));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export function contrast(a: string, b: string) {
  const [high, low] = [light(a), light(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}
/** Schuift de lichtheid op tot het goed leesbaar is. */
function readable([l, c, h]: Lch, on: string, least: number) {
  const step = light(on) > 0.3 ? -0.01 : 0.01;
  let hex = toHex([l, c, h]);
  for (let now = l; contrast(hex, on) < least && now > 0 && now < 1; now += step) {
    hex = toHex([now, c, h]);
  }
  return hex;
}

type Palette = Record<string, string>;
export type Shades = { day: Palette; night: Palette; page: Record<string, [string, string]> };

/** Het groen van bomen en gras: wat het thema zelf al aan groen heeft, of een gewoon blad. */
function leaf(own: Lch[], dusk: boolean): Lch {
  const green = own.find(([l, c, h]) => c > 0.03 && h > 1.75 && h < 2.95 && l < 0.72);
  return green ?? toLch(dusk ? "2f5a4a" : "5c8350");
}

/** Een warme lucht wordt 's nachts blauw; bruin gemaakt oranje oogt modderig. */
function evening([l, c, h]: Lch): Lch {
  return h > 0.2 && h < 2.3 ? [l, Math.max(0.034, c * 0.4), 4.85] : [l, c, h];
}

export function shades(colors: string[], plate: string[], tinted: boolean): Shades {
  const [sky, far, a, b, c, ground] = colors.map(toLch);
  const [bg, ink, edge] = plate.map((hex) => toHex(toLch(hex)));
  // Een thema dat zelf al donker is, blijft overdag ook donker.
  const dusk = sky[0] < 0.5;
  const dim =
    (base: number, reach: number, grey = 0.75) =>
    ([l, chroma, hue]: Lch) =>
      toHex([base + l * reach, chroma * grey, hue]);
  const window: Lch = [a[0] > 0.62 ? a[0] - 0.3 : a[0] + 0.32, a[1] * 0.5, a[2]];
  const plant = tinted ? a : leaf([a, ground, b], dusk);
  const day: Palette = {
    A: toHex(a),
    B: toHex(b),
    C: toHex(c),
    D: toHex(ground),
    F: toHex(far),
    G: toHex(plant),
    K: "#1b1a1d",
    L: dusk ? "#ffd982" : toHex(window),
    S: toHex(sky),
    W: "#fbf8f1",
    Y: "#efb93f",
    bg,
    ink,
    edge,
  };
  const night: Palette = dusk
    ? { ...day, S: toHex([sky[0] * 0.8, sky[1], sky[2]]) }
    : {
        A: dim(0.2, 0.44)(a),
        B: dim(0.18, 0.42)(b),
        C: dim(0.22, 0.52, 0.9)(c),
        D: dim(0.1, 0.18)(ground),
        F: dim(0.17, 0.2)(evening(far)),
        G: dim(0.17, 0.36)(plant),
        // Zwart papier moet ook tegen een nachtlucht zichtbaar blijven.
        K: "#4b4953",
        L: "#ffcf6e",
        S: dim(0.09, 0.16, 1)(evening(sky)),
        W: "#b9b6b0",
        Y: "#f2c04c",
        bg,
        ink,
        edge,
      };
  const tint = Math.min(0.026, sky[1] * 0.5 + 0.004);
  const paper = toHex([0.968, tint, sky[2]]);
  const dusky = evening(sky);
  const dark = toHex([0.165, Math.min(0.022, dusky[1] * 0.35 + 0.004), dusky[2]]);
  // Het vlak van een knop krijgt de felste kleur van het thema.
  const strong = [c, a, b].find(([, chroma]) => chroma > 0.05) ?? c;
  const button = (on: string): [string, string] => {
    const fill = readable(strong, on, 1.9);
    if (contrast(fill, "#14110b") >= 4.5) return [fill, "#14110b"];
    return [readable(toLch(fill.slice(1)), "#ffffff", 4.5), "#ffffff"];
  };
  const [goldDay, onDay] = button(paper);
  const [goldNight, onNight] = button(dark);
  const both = (make: (on: string, isDay: boolean) => string): [string, string] => [
    make(paper, true),
    make(dark, false),
  ];
  return {
    day,
    night,
    page: {
      bg: [paper, dark],
      ink: both((on, isDay) =>
        readable([isDay ? 0.24 : 0.94, 0.02, (isDay ? sky : dusky)[2]], on, 11),
      ),
      soft: both((on, isDay) =>
        readable([isDay ? 0.46 : 0.76, 0.025, (isDay ? sky : dusky)[2]], on, 5.2),
      ),
      line: both((_, isDay) => toHex([isDay ? 0.86 : 0.31, 0.02, (isDay ? sky : dusky)[2]])),
      gold: [goldDay, goldNight],
      "gold-bright": [toHex(shift(goldDay)), toHex(shift(goldNight))],
      "gold-text": both((on) => readable(strong, on, 4.8)),
      "on-gold": [onDay, onNight],
    },
  };
}
const shift = (hex: string): Lch => {
  const [l, c, h] = toLch(hex.slice(1));
  return [Math.min(0.96, l + (l < 0.55 ? 0.05 : 0.04)), c, h];
};
