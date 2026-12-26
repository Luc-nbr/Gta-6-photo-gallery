export const site = {
  name: "Ruigrok Fotografie",
  description: "Het portfolio van Ruigrok Fotografie.",
  timeZone: "Europe/Amsterdam",
  photosPerPage: 60,
};

/** De onderdelen: portfolio en flightsim zijn openbaar, GTA 6 is alleen voor de gastenlijst. */
export const sections = {
  portfolio: { name: "Portfolio", albums: "/werk", photo: "/foto" },
  flightsim: { name: "Flightsim", albums: "/flightsim/vlucht", photo: "/flightsim/foto" },
  gta: { name: "GTA 6", albums: "/gta/albums", photo: "/gta/foto" },
} as const;
export type Section = keyof typeof sections;

export function sectionOf(value: unknown): Section {
  return value === "gta" || value === "flightsim" ? value : "portfolio";
}

/** Zoveel losse foto's liggen er rond de foto van de dag. */
export const TABLE_PHOTOS = 7;
