/** Leeg is een concept, een moment in de toekomst is ingepland; zonder kolom staat alles online. */
export type Status = "online" | "concept" | "gepland";

export function statusOf(published: string | null | undefined): Status {
  if (published === undefined) return "online";
  if (published === null) return "concept";
  return new Date(published).getTime() > Date.now() ? "gepland" : "online";
}
