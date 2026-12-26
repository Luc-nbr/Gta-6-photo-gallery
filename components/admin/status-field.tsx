"use client";

import { useState } from "react";
import { statusOf, type Status } from "@/lib/status";

/** Een moment zoals een datum-tijdveld het wil, in de tijd van deze computer. */
function local(moment: Date) {
  return new Date(moment.getTime() - moment.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

/** Kiest tussen online, concept en inplannen. */
export function StatusField({
  value,
  onChange,
}: {
  value: string | null | undefined;
  onChange: (value: string | null) => void;
}) {
  const [first] = useState(value);
  const [status, setStatus] = useState<Status>(statusOf(value));

  function choose(next: Status) {
    setStatus(next);
    if (next === "concept") onChange(null);
    else if (next === "online") {
      // Wat al online stond houdt zijn eigen datum.
      onChange(first && statusOf(first) === "online" ? first : new Date().toISOString());
    } else {
      const morning = new Date();
      morning.setDate(morning.getDate() + 1);
      morning.setHours(9, 0, 0, 0);
      onChange(morning.toISOString());
    }
  }

  return (
    <fieldset className="status-field">
      <legend>Op de site</legend>
      <div className="segments">
        {(
          [
            ["online", "Online"],
            ["concept", "Concept"],
            ["gepland", "Inplannen"],
          ] as const
        ).map(([id, name]) => (
          <label key={id}>
            <input type="radio" name="status" checked={status === id} onChange={() => choose(id)} />
            <span>{name}</span>
          </label>
        ))}
      </div>
      {status === "gepland" && value && (
        <label>
          Online vanaf
          <input
            type="datetime-local"
            value={local(new Date(value))}
            required
            onChange={(event) =>
              event.target.value && onChange(new Date(event.target.value).toISOString())
            }
          />
        </label>
      )}
      {status === "concept" && <p className="hint">Alleen jij ziet dit, hier in het beheer.</p>}
    </fieldset>
  );
}
