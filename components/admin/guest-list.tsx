"use client";

import { useState, type FormEvent } from "react";
import { deleteGuest, newGuestCode } from "@/lib/admin-api";
import { formatMoment } from "@/lib/dates";
import type { Guest } from "@/lib/types";
import { CopyField } from "./copy-field";
import { useAction } from "./use-action";

export function GuestList({ guests, door }: { guests: Guest[]; door: string }) {
  const [fresh, setFresh] = useState<{ name: string; code: string } | null>(null);
  const { busy, error, run } = useAction();

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = String(new FormData(form).get("name")).trim();
    if (await run(async () => setFresh({ name, code: await newGuestCode(name) }))) form.reset();
  }

  return (
    <div className="guests">
      <form className="guest-form" onSubmit={add}>
        <label>
          Wie mag erbij?
          <input name="name" maxLength={80} pattern=".*\S.*" required placeholder="Naam" />
        </label>
        <button type="submit" className="button" disabled={busy}>
          Op de lijst zetten
        </button>
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {fresh && (
        <section className="guest-fresh" aria-live="polite">
          <h2>Voor {fresh.name}</h2>
          <CopyField key={fresh.code} label="Persoonlijke link" value={`${door}#${fresh.code}`} />
          <CopyField key={`${fresh.code}-code`} label="Of alleen de code" value={fresh.code} />
          <p className="hint">
            Stuur dit alleen naar {fresh.name}. Je ziet de code maar één keer; kwijt is geen ramp,
            dan maak je een nieuwe.
          </p>
        </section>
      )}

      <ul className="rows">
        {guests.map((guest) => (
          <li key={guest.id}>
            <div className="row-text">
              <strong>{guest.name}</strong>
              <span>
                {guest.last_seen_at
                  ? `Bevestigde 18+, voor het laatst binnengekomen op ${formatMoment(guest.last_seen_at)}`
                  : "Nog niet binnen geweest"}
              </span>
            </div>
            <div className="row-actions">
              <button
                type="button"
                className="text-button"
                disabled={busy}
                aria-label={`Nieuwe code voor ${guest.name}`}
                onClick={() => {
                  if (!window.confirm(`De oude code van ${guest.name} werkt dan niet meer.`))
                    return;
                  run(async () =>
                    setFresh({ name: guest.name, code: await newGuestCode(guest.name, guest.id) }),
                  );
                }}
              >
                Nieuwe code
              </button>
              <button
                type="button"
                className="text-button danger"
                disabled={busy}
                aria-label={`${guest.name} van de lijst halen`}
                onClick={() => {
                  if (!window.confirm(`${guest.name} van de lijst halen?`)) return;
                  run(async () => {
                    await deleteGuest(guest.id);
                    setFresh(null);
                  });
                }}
              >
                Van de lijst
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
