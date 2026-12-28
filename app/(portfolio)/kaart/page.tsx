import type { Metadata } from "next";
import { Atlas } from "@/components/atlas/atlas";
import { Letters } from "@/components/letters";
import { Figure } from "@/components/looks/figure";
import { getTrips } from "@/lib/atlas/trips";

export const metadata: Metadata = {
  title: "Op de kaart",
  description: "Alle plekken waar de foto’s van Ruigbeeld zijn gemaakt, op een kaart van papier.",
};

export default async function MapPage({ searchParams }: PageProps<"/kaart">) {
  const [{ album }, trips] = await Promise.all([searchParams, getTrips()]);
  const places = new Set(trips.map((trip) => trip.place)).size;
  const countries = new Set(trips.map((trip) => trip.countryId).filter(Boolean)).size;
  return (
    <Atlas
      trips={trips}
      start={typeof album === "string" ? album : undefined}
      plane={<Figure name="above" />}
    >
      <h1>
        <Letters text="Op de kaart" />
      </h1>
      <p>
        {trips.length === 0
          ? "Hier zit nog geen speldje in. Kom gauw terug."
          : `${places} ${places === 1 ? "plek" : "plekken"} in ${countries} ${
              countries === 1 ? "land" : "landen"
            }`}
      </p>
    </Atlas>
  );
}
