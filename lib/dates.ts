import { site } from "./site";

/** De datum van vandaag (jjjj-mm-dd) in de tijdzone van de site. */
export function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: site.timeZone }).format(new Date());
}

/** Een kale datum formatteren zonder dat de tijdzone hem een dag verschuift. */
export function formatDay(day: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("nl-NL", { ...options, timeZone: "UTC" }).format(
    new Date(`${day}T00:00:00Z`),
  );
}

export function formatDate(timestamp: string) {
  return new Intl.DateTimeFormat("nl-NL", {
    dateStyle: "long",
    timeZone: site.timeZone,
  }).format(new Date(timestamp));
}

export function formatMoment(timestamp: string) {
  return new Intl.DateTimeFormat("nl-NL", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: site.timeZone,
  }).format(new Date(timestamp));
}
