/*
 * Maakt het kaartmateriaal voor /kaart uit Natural Earth (publiek domein). Alleen nodig als de
 * kaart zelf anders moet; het resultaat staat gewoon in de repository.
 *
 *   node scripts/atlas.mjs <map met de vier geojson-bestanden>
 *
 * De bestanden komen van github.com/nvkelso/natural-earth-vector (map geojson), en in die map
 * moeten topojson-server, topojson-simplify en topojson-client zijn geïnstalleerd.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const folder = resolve(process.argv[2] ?? ".");
const load = createRequire(folder + "/");
const { topology } = load("topojson-server");
const { presimplify, simplify } = load("topojson-simplify");
const { feature } = load("topojson-client");
const read = (name) => JSON.parse(readFileSync(`${folder}/${name}.json`, "utf8")).features;

const WIDTH = 4000;
const TOP = 1840;
const x = (lng) => ((lng + 180) / 360) * WIDTH;
const y = (lat) => {
  const phi = (Math.max(-60, Math.min(83.8, lat)) * Math.PI) / 180;
  return TOP - (Math.log(Math.tan(Math.PI / 4 + phi / 2)) / (2 * Math.PI)) * WIDTH;
};
const round = (value) => Math.round(value * 10) / 10;

/* ------------------------------------------------------------------ landen */

const shapes = read("ne_50m_admin_0_countries").filter(
  ({ properties }) => properties.ADM0_A3 !== "ATA",
);
const flat = (points) => points.map(([lng, lat]) => [x(lng), y(lat)]);
for (const { geometry } of shapes) {
  geometry.coordinates =
    geometry.type === "Polygon"
      ? geometry.coordinates.map(flat)
      : geometry.coordinates.map((part) => part.map(flat));
}
// Europa wordt fijner geknipt dan de rest: daar zoom je het verst in.
const europe = ([px, py]) => px > x(-26) && px < x(42) && py > y(71.5) && py < y(34);
const weight = ([a, b, c]) => {
  const area = Math.abs((a[0] - c[0]) * (b[1] - a[1]) - (a[0] - b[0]) * (c[1] - a[1])) / 2;
  return area * (europe(b) ? 14 : 1);
};
const topo = simplify(
  presimplify(topology({ land: { type: "FeatureCollection", features: shapes } }), weight),
  2.6,
);

const size = (ring) =>
  Math.abs(
    ring.reduce((sum, [px, py], i) => {
      const [qx, qy] = ring[(i + 1) % ring.length];
      return sum + px * qy - qx * py;
    }, 0),
  ) / 2;
const path = (rings) =>
  rings
    .map((ring) => {
      let [px, py] = ring[0].map(round);
      let d = `M${px} ${py}l`;
      for (const point of ring.slice(1, -1)) {
        const [nx, ny] = point.map(round);
        d += `${round(nx - px)} ${round(ny - py)} `;
        [px, py] = [nx, ny];
      }
      return d.trimEnd() + "z";
    })
    .join("");

const countries = feature(topo, topo.objects.land)
  .features.map(({ geometry, properties }) => {
    const parts = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
    const kept = parts
      .filter(([ring]) => ring.length > 3)
      .sort((a, b) => size(b[0]) - size(a[0]))
      // Snippers vallen weg, behalve als een land niets anders heeft.
      .filter(([ring], index) => index === 0 || size(ring) > (europe(ring[0]) ? 0.25 : 2.5));
    return { id: properties.ADM0_A3, name: properties.NAME_NL, d: path(kept.flat()) };
  })
  .filter(({ d }) => d)
  .sort((a, b) => a.id.localeCompare(b.id));

writeFileSync(
  "lib/atlas/countries.json",
  JSON.stringify(countries.map((c) => [c.id, c.name, c.d])),
);
writeFileSync(
  "public/atlas/wereld.svg",
  `<svg xmlns="http://www.w3.org/2000/svg"><g id="land">${countries
    .map(({ id, d }) => `<path id="${id}" d="${d}"/>`)
    .join("")}</g></svg>`,
);

/* ---------------------------------------------- plekken om op te zoeken in het beheer */

const names = new Map(shapes.map(({ properties: p }) => [p.ADM0_A3, p.NAME_NL]));
const spot = (name, extra, country, lat, lng) => [
  name,
  extra,
  names.get(country) ?? "",
  Math.round(lat * 1000) / 1000,
  Math.round(lng * 1000) / 1000,
];
const towns = read("ne_10m_populated_places")
  .map(({ properties: p }) => p)
  .sort((a, b) => b.POP_MAX - a.POP_MAX);
const airports = read("ne_10m_airports").filter(({ properties: p }) => p.iata_code);
writeFileSync(
  "public/atlas/plekken.json",
  JSON.stringify([
    ...towns.map((p) =>
      spot(
        p.NAME_NL || p.NAME,
        p.NAMEASCII === p.NAME_NL ? "" : p.NAMEASCII,
        p.ADM0_A3,
        p.LATITUDE,
        p.LONGITUDE,
      ),
    ),
    ...airports.map(({ properties: p, geometry }) =>
      spot(p.name_nl || p.name_en || p.name, p.iata_code, "", ...geometry.coordinates.toReversed()),
    ),
  ]),
);
console.log(`${countries.length} landen, ${towns.length} plaatsen, ${airports.length} vliegvelden`);
