import { formatMoment } from "@/lib/dates";
import { statusOf } from "@/lib/status";

/** Wat online staat is gewoon; alleen de rest krijgt een merkje. */
export function StatusBadge({ published }: { published: string | null | undefined }) {
  const status = statusOf(published);
  if (status === "online") return null;
  return (
    <span className="badge" data-status={status}>
      {status === "concept" ? "Concept" : `Vanaf ${formatMoment(published!)}`}
    </span>
  );
}
