/*
 * De kaart is een vel van 4000 breed in Mercator, waarop landen hun eigen vorm houden hoe ver je
 * ook inzoomt. scripts/atlas.mjs tekent met dezelfde maten.
 */
export const SHEET = { width: 4000, height: 2620, top: 1840 };

export function project(lat: number, lng: number) {
  const phi = (Math.max(-60, Math.min(83.8, lat)) * Math.PI) / 180;
  return {
    x: ((lng + 180) / 360) * SHEET.width,
    y: SHEET.top - (Math.log(Math.tan(Math.PI / 4 + phi / 2)) / (2 * Math.PI)) * SHEET.width,
  };
}

export function unproject(x: number, y: number) {
  const up = ((SHEET.top - y) / SHEET.width) * 2 * Math.PI;
  return {
    lat: (Math.atan(Math.sinh(up)) * 180) / Math.PI,
    lng: (x / SHEET.width) * 360 - 180,
  };
}
