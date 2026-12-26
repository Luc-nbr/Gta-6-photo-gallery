/**
 * De teksten die je in het beheer kunt aanpassen. In de database staat alleen wat afwijkt;
 * leeg betekent de standaardtekst hieronder.
 */
export const textGroups = [
  {
    name: "Portfolio",
    texts: [
      {
        key: "portfolio.google",
        label: "Omschrijving voor Google",
        max: 160,
        long: true,
        standard: "Het fotoportfolio van Ruigbeeld.",
      },
      { key: "portfolio.knop", label: "Knop naar je werk", max: 40, standard: "Bekijk het werk" },
      {
        key: "portfolio.contact",
        label: "Kop boven je contactgegevens",
        max: 60,
        standard: "Mail me gerust",
      },
      {
        key: "werk.intro",
        label: "Inleiding op de pagina Werk",
        max: 400,
        long: true,
        standard: "",
      },
    ],
  },
  {
    name: "Flightsim",
    texts: [
      {
        key: "flightsim.uitnodiging",
        label: "Uitnodiging op de voorpagina",
        max: 200,
        long: true,
        standard: "Foto’s van boven de wolken, gemaakt in de simulator.",
      },
      { key: "flightsim.knop", label: "Knop", max: 40, standard: "Vlieg mee" },
      {
        key: "flightsim.google",
        label: "Omschrijving voor Google",
        max: 160,
        long: true,
        standard:
          "Foto’s vanuit de cockpit, de cabine en ver boven de wolken, gemaakt in de flightsim.",
      },
    ],
  },
  {
    name: "GTA 6",
    texts: [
      {
        key: "gta.uitnodiging",
        label: "Uitnodiging op de voorpagina",
        max: 200,
        long: true,
        standard: "Een aparte serie, gemaakt in de game. Op uitnodiging en vanaf 18 jaar.",
      },
      { key: "gta.knop", label: "Knop", max: 40, standard: "Ik heb een code" },
      {
        key: "gta.deur",
        label: "Tekst bij de deur",
        max: 300,
        long: true,
        standard:
          "Hierin zitten mijn foto’s uit GTA 6. Je komt binnen met je eigen code, vanaf 18 jaar.",
      },
    ],
  },
] as const satisfies {
  name: string;
  texts: { key: string; label: string; max: number; long?: boolean; standard: string }[];
}[];

export type TextKey = (typeof textGroups)[number]["texts"][number]["key"];
export type Texts = Record<TextKey, string>;

export function fillTexts(changed: { key: string; value: string }[]) {
  const own = new Map(changed.map(({ key, value }) => [key, value]));
  return Object.fromEntries(
    textGroups.flatMap(({ texts }) =>
      texts.map(({ key, standard }) => [key, own.get(key) ?? standard]),
    ),
  ) as Texts;
}
