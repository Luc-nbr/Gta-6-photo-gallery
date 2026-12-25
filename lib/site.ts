export const site = {
  name: "Ruigrok Fotografie",
  description: "Het portfolio van Ruigrok Fotografie.",
  timeZone: "Europe/Amsterdam",
  photosPerPage: 60,
};

/** De twee onderdelen: het portfolio is openbaar, GTA 6 alleen voor de gastenlijst. */
export const sections = {
  portfolio: { name: "Portfolio", albums: "/werk", photo: "/foto" },
  gta: { name: "GTA 6", albums: "/gta/albums", photo: "/gta/foto" },
} as const;
export type Section = keyof typeof sections;

export function sectionOf(value: unknown): Section {
  return value === "gta" ? "gta" : "portfolio";
}

/** Zoveel losse foto's liggen er rond de foto van de dag. */
export const TABLE_PHOTOS = 7;
