import { chance } from "@/lib/playful";

/*
 * De rij huizen, bomen of golven waar het hoofdstuk in staat. Elke bouwstijl tekent één
 * stuk van breedte w; waar het hoofdstuk staat blijft de rij laag.
 */
type Maker = (x: number, w: number, h: number, pick: (n: number) => number) => string;
const body = (n: number) => ["A", "F", "B", "A", "C"][n % 5];
const plant =
  (names: string[], unit: number, tone = ""): Maker =>
  (x, _, h, pick) =>
    `${tone}*${names[pick(1) % names.length]} ${x} 0 ${(h / unit).toFixed(2)}`;

const styles: Record<string, { w: number; h: [number, number]; make: Maker }> = {
  trap: { w: 62, h: [130, 215], make: (x, w, h, n) => {
    const roof = ["g", "b", "t", "g"][n(2) % 4];
    return `${body(n(1))} r ${x} 0 ${w - 3} ${h - 54} ${roof} ${x} ${h - 54} ${w - 3} 50 L w ${x} 34 ${w - 12} ${h - 92} 3 ${n(3) % 2 ? 3 : 4} D r ${x - 12} 0 13 26 L r ${x + 10} 6 18 18`;
  } },
  kleur: { w: 74, h: [130, 200], make: (x, w, h, n) =>
    `${["A", "B", "C", "F", "Y", "W"][n(1) % 6]} r ${x} 0 ${w - 2} ${h - 36} D p ${x - w / 2} ${h - 36} ${x + w / 2} ${h - 36} ${x + w / 4} ${h} ${x - w / 4} ${h} L w ${x} 34 ${w - 14} ${h - 78} 3 3 r ${x} ${h - 28} 12 16 D r ${x} 0 14 26` },
  mans: { w: 104, h: [140, 190], make: (x, w, h, n) =>
    `A r ${x} 0 ${w - 2} ${h - 46} B r ${x} ${h - 48} ${w} 5 D h ${x} ${h - 43} ${w - 6} 40 ${w - 34} r ${x + 30} ${h - 10} 9 20 L w ${x} 34 ${w - 14} ${h - 90} 5 ${n(1) % 2 ? 3 : 4} a ${x - 20} ${h - 40} 10 20 a ${x + 14} ${h - 40} 10 20 D v ${x} 0 ${w - 16} 24 4` },
  geo: { w: 84, h: [125, 160], make: (x, w, h, n) =>
    `${body(n(1))} r ${x} 0 ${w - 2} ${h - 16} D r ${x} ${h - 16} ${w} 5 r ${x - 26} ${h - 12} 16 20 r ${x + 26} ${h - 12} 16 20 L w ${x} 40 ${w - 14} ${h - 66} 3 3 C a ${x - 20} 0 15 32 W a ${x - 20} 32 15 8` },
  zuid: { w: 88, h: [85, 170], make: (x, w, h, n) =>
    `${["W", "A", "B", "A", "F"][n(1) % 5]} r ${x} 0 ${w} ${h - 16} C h ${x} ${h - 16} ${w + 8} 16 ${w - 20} L w ${x} 26 ${w - 20} ${h - 54} ${n(2) % 2 ? 2 : 3} ${h > 125 ? 3 : 2} D a ${x + 20} 0 15 24` },
  wit: { w: 92, h: [70, 170], make: (x, w, h, n) =>
    `W r ${x} 0 ${w} ${h - 26} ${n(1) % 3 === 0 ? `C d ${x} ${h - 26} ${w * 0.66} 40` : `r ${x - 18} ${h - 26} ${w * 0.5} 26`} L a ${x - 22} ${(h - 26) * 0.42} 12 24 C a ${x + 16} 0 18 34` },
  punt: { w: 82, h: [115, 185], make: (x, w, h, n) =>
    `${["W", "A", "B", "A"][n(1) % 4]} r ${x} 0 ${w - 4} ${h - 62} C t ${x} ${h - 62} ${w + 6} 60 L w ${x} 24 ${w - 16} ${h - 92} 3 2 r ${x} ${h - 50} 10 14` },
  vakwerk: { w: 82, h: [120, 180], make: (x, w, h, n) =>
    `W r ${x} 0 ${w - 4} ${h - 62} C t ${x} ${h - 62} ${w + 8} 60 B r ${x} ${h - 66} ${w} 5 r ${x} ${(h - 62) / 2} ${w - 4} 5 r ${x - w / 2 + 4} 0 5 ${h - 62} r ${x + w / 2 - 4} 0 5 ${h - 62} r ${x} 0 5 ${h - 62} l ${x - w / 2 + 6} ${(h - 62) / 2} ${x} ${h - 66} 4 l ${x + w / 2 - 6} ${(h - 62) / 2} ${x} ${h - 66} 4 L r ${x - 18} 14 14 20 r ${x + 18} 14 14 20 ${n(1) % 2 ? `r ${x} ${h - 48} 11 14` : ""}` },
  blok: { w: 96, h: [90, 210], make: (x, w, h, n) =>
    `${body(n(1))} r ${x} 0 ${w - 4} ${h} L w ${x} 14 ${w - 14} ${h - 24} ${n(2) % 2 ? 5 : 4} ${Math.round(h / 32)} D r ${x} ${h} ${w - 4} 4` },
  toren: { w: 78, h: [150, 330], make: (x, w, h, n) =>
    `${body(n(1))} ${n(2) % 3 === 0 ? `p ${x - w / 2 + 3} 0 ${x + w / 2 - 3} 0 ${x + w / 2 - 3} ${h} ${x - w / 2 + 3} ${h - 34}` : `r ${x} 0 ${w - 6} ${h}`} L w ${x} 14 ${w - 14} ${h - 50} 5 ${Math.round(h / 26)}` },
  hout: { w: 86, h: [115, 165], make: (x, w, h, n) =>
    `${["C", "A", "B", "W"][n(1) % 4]} p ${x - w / 2 + 2} 0 ${x + w / 2 - 2} 0 ${x + w / 2 - 2} ${h - 56} ${x} ${h} ${x - w / 2 + 2} ${h - 56} D l ${x - w / 2 - 3} ${h - 60} ${x} ${h + 3} 6 l ${x + w / 2 + 3} ${h - 60} ${x} ${h + 3} 6 L w ${x} 22 ${w - 16} ${h - 78} 3 2 r ${x} ${h - 46} 12 16` },
  schuur: { w: 200, h: [90, 130], make: (x, w, h, n) =>
    n(1) % 2
      ? `C p ${x - 70} 0 ${x + 70} 0 ${x + 70} ${h * 0.55} ${x + 44} ${h * 0.86} ${x} ${h} ${x - 44} ${h * 0.86} ${x - 70} ${h * 0.55} W r ${x} 0 40 46 L r ${x} ${h * 0.66} 18 16`
      : `*tree ${x} 0 0.9` },
  bos: { w: 62, h: [150, 260], make: plant(["pine", "pine", "tree", "pine"], 136) },
  den: { w: 58, h: [120, 260], make: plant(["pine"], 136) },
  loof: { w: 78, h: [120, 220], make: plant(["tree", "tree", "bush", "tree"], 126) },
  berk: { w: 56, h: [170, 280], make: plant(["birch"], 152) },
  kaal: { w: 84, h: [130, 220], make: plant(["bare"], 118) },
  palm: { w: 130, h: [170, 280], make: plant(["palm", "bush", "palm"], 200) },
  olijf: { w: 100, h: [80, 190], make: (x, _, h, n) => n(1) % 2 ? `*cypress ${x} 0 ${(h / 150).toFixed(2)}` : `*olive ${x} 0 ${(h / 130).toFixed(2)}` },
  cactus: { w: 170, h: [70, 170], make: (x, _, h, n) => n(1) % 3 ? `*cactus ${x} 0 ${(h / 130).toFixed(2)}` : `*rock ${x} 0 ${(h / 110).toFixed(2)}` },
  rots: { w: 130, h: [60, 130], make: plant(["rock"], 58) },
  riet: { w: 38, h: [90, 190], make: plant(["reed"], 125) },
  gras: { w: 34, h: [30, 80], make: plant(["grass"], 46) },
  tulp: { w: 27, h: [66, 104], make: (x, _, h, n) => `*tulip ${x} 0 ${(h / 78).toFixed(2)} ${(n(1) % 9) - 4}` },
  zon: { w: 62, h: [120, 220], make: plant(["sunflower"], 142) },
  papaver: { w: 38, h: [54, 110], make: plant(["poppy", "grass", "poppy"], 68) },
  lavendel: { w: 34, h: [56, 90], make: plant(["lavender"], 68) },
  koraal: { w: 74, h: [60, 160], make: plant(["coral", "rock", "coral", "coral"], 90) },
  hek: { w: 168, h: [116, 117], make: (x) => `*fence ${x} 0 1.05` },
  boek: { w: 27, h: [110, 190], make: (x, w, h, n) =>
    `${["A", "B", "C", "D", "Y", "F"][n(1) % 6]} r ${x} 0 ${w - 3} ${h} ${n(1) % 2 ? "W" : "K"} r ${x} ${h - 26} ${w - 3} 4 r ${x} 20 ${w - 3} 4` },
  tribune: { w: 100, h: [80, 130], make: (x, w, h) =>
    `B r ${x} 0 ${w} ${h} A c ${x - 34} ${h} 13 C c ${x} ${h + 5} 13 W c ${x + 34} ${h - 2} 13 C c ${x - 18} ${h - 28} 13 A c ${x + 18} ${h - 26} 13 W c ${x - 40} ${h - 54} 13 A c ${x} ${h - 56} 13` },
  kraam: { w: 130, h: [110, 140], make: (x, w, h, n) =>
    `B r ${x} 0 ${w - 34} 46 r ${x - 42} 0 6 ${h - 34} r ${x + 42} 0 6 ${h - 34} ${n(1) % 2 ? "C" : "A"} h ${x} ${h - 36} ${w - 10} 34 ${w - 50} W p ${x - 20} ${h - 36} ${x + 2} ${h - 36} ${x + 2} ${h - 2} ${x - 13} ${h - 2} p ${x + 24} ${h - 36} ${x + 46} ${h - 36} ${x + 32} ${h - 2} ${x + 17} ${h - 2} Y c ${x - 20} 54 8 c ${x} 54 8 c ${x + 20} 54 8` },
};
export type Fill = keyof typeof styles;

/** De hele rij; `low` is het gebied waar het hoofdstuk staat. */
export function fill(id: string, style: string, low: [number, number]): string[] {
  const kind = styles[style];
  if (!kind) return [];
  const pieces: string[] = [];
  let x = -20;
  for (let i = 0; x < 1620; i++) {
    const w = Math.round(kind.w * (1 + chance(id, i * 3) * 0.16));
    const mid = x + w / 2;
    const near = mid > low[0] && mid < low[1];
    const [from, to] = kind.h;
    const tall = (chance(id, i * 3 + 1) + 1) / 2;
    const h = Math.round((from + (to - from) * tall) * (near ? 0.62 : 1));
    // Achter het hoofdstuk alleen laten staan wat ook in het klein nog klopt.
    pieces.push(
      kind.make(Math.round(mid), w, near ? Math.max(h, from * 0.72) : h, (salt) =>
        Math.floor(((chance(id, i * 3 + salt * 97) + 1) / 2) * 997),
      ),
    );
    x += w;
  }
  return pieces;
}

/** Wat er in de verte ligt, en wat er vooraan loopt. */
export const backs: Record<string, string> = {
  heuvels: "F f -100 -40 0 150 260 214 520 150 800 200 1080 260 1340 190 1700 230 1800 -60",
  alpen: "F p -40 0 -40 170 120 290 210 220 340 350 470 230 600 310 760 200 900 300 1040 400 1190 260 1330 370 1460 270 1640 340 1640 0 W p 340 350 296 306 330 312 348 296 366 314 386 308 p 1040 400 984 350 1022 356 1046 336 1070 360 1102 350 p 1330 370 1290 334 1318 340 1336 324 1356 342 1374 330 p 120 290 90 266 112 270 124 258 140 272 156 262",
  bergen: "F p -40 0 -40 120 160 240 330 140 560 280 760 160 980 330 1180 190 1360 290 1640 170 1640 0",
  fuji: "F p 700 0 1000 250 1050 300 1150 300 1200 250 1520 0 W p 966 222 1050 300 1150 300 1234 222 1200 212 1170 236 1130 204 1090 238 1050 206 1010 236 C c 820 330 56",
  zee: "F r 800 0 1700 120 W r 300 92 130 3 r 620 74 180 3 r 940 98 110 3 r 1300 80 190 3 r 120 56 150 3",
  duin: "F f -100 -40 40 130 340 180 620 90 900 150 1200 220 1500 120 1720 170 1800 -60",
  stad: "F r 60 0 110 190 r 180 0 80 240 r 290 0 120 150 r 420 0 90 210 r 540 0 120 170 r 660 0 80 250 r 790 0 130 180 r 920 0 80 230 r 1030 0 110 170 r 1160 0 90 260 r 1290 0 120 190 r 1400 0 80 230 r 1520 0 130 170",
  zon: "Y c 1080 210 150",
  maan: "Y c 1290 372 48",
  rots: "F p -40 0 -40 150 80 230 190 214 260 280 420 270 480 170 640 150 700 90 900 110 960 240 1120 300 1300 290 1380 210 1640 260 1640 0",
};
export const fronts: Record<string, string> = {
  grond: "D r 800 -20 1700 38",
  gras: "D f -100 -60 -40 30 300 44 700 26 1100 42 1500 28 1700 40 1720 -60",
  water: "D f -100 -60 -60 36 100 28 260 40 420 28 580 40 740 28 900 40 1060 28 1220 40 1380 28 1540 40 1700 28 1720 -60 W r 220 16 120 3 r 560 10 170 3 r 900 18 130 3 r 1240 8 190 3 r 1480 20 90 3",
  sneeuw: "W f -100 -60 -60 42 260 58 640 34 1040 54 1420 36 1700 50 1720 -60",
  zand: "D f -100 -60 -60 26 340 50 760 24 1180 48 1700 26 1720 -60",
  weg: "D r 800 -20 1700 50 W r 100 8 90 6 r 340 8 90 6 r 580 8 90 6 r 820 8 90 6 r 1060 8 90 6 r 1300 8 90 6 r 1540 8 90 6",
  spoor: "D r 800 -20 1700 34 B r 800 16 1700 5 w 800 2 1700 14 60 1",
  kade: "D r 800 -20 1700 52 S v 800 -10 1700 34 24",
  plank: "B r 800 -20 1700 44 D r 800 22 1700 3 r 800 6 1700 3",
};
