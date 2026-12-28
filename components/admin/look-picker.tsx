"use client";

import { useState } from "react";
import { Scene } from "@/components/looks/scene";
import { getLook, lookGroups, lookVars, type Look } from "@/lib/looks";

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Kies een thema voor een album: per soort, of zoek op naam. */
export function LookPicker({
  value,
  onPick,
}: {
  value: string | null;
  onPick: (id: string | null) => void;
}) {
  const [group, setGroup] = useState<string>(getLook(value)?.group ?? lookGroups[0][0]);
  const [search, setSearch] = useState("");
  const wanted = plain(search.trim());
  const looks = lookGroups
    .filter(([name]) => wanted || name === group)
    .flatMap(([, rows]) => rows.map(([id]) => getLook(id)!))
    // Op het id zoeken vindt ook een andere schrijfwijze, zoals Kiev.
    .filter(({ id, name }) => plain(name).includes(wanted) || id.includes(wanted));

  return (
    <fieldset className="choices look-picker" onChange={(event) => event.stopPropagation()}>
      <legend>Thema</legend>
      <div className="look-tools">
        <input
          type="search"
          value={search}
          placeholder="Zoek een stad of thema"
          aria-label="Zoek een thema"
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            // Enter zoekt al; het formulier hoeft daar niet van te worden opgeslagen.
            if (event.key === "Enter") event.preventDefault();
          }}
        />
        <label className="check">
          <input
            type="checkbox"
            checked={value === null}
            onChange={() => onPick(value === null ? looks[0]?.id : null)}
          />
          <span>Geen thema</span>
        </label>
      </div>
      {!wanted && (
        <div className="look-tabs">
          {lookGroups.map(([name, rows]) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === group}
              onClick={() => setGroup(name)}
            >
              {name} <small>{rows.length}</small>
            </button>
          ))}
        </div>
      )}
      <div className="look-choices" role="radiogroup" aria-label="Thema’s">
        {looks.map((look) => (
          <LookCard key={look.id} look={look} chosen={look.id === value} onPick={onPick} />
        ))}
        {looks.length === 0 && <p className="hint">Geen thema met “{search.trim()}”.</p>}
      </div>
    </fieldset>
  );
}

function LookCard({
  look,
  chosen,
  onPick,
}: {
  look: Look;
  chosen: boolean;
  onPick: (id: string) => void;
}) {
  return (
    <label className="look" style={lookVars(look)}>
      <input type="radio" name="look" checked={chosen} onChange={() => onPick(look.id)} />
      <span className="look-thumb">
        <Scene look={look} small />
      </span>
      <strong>{look.name}</strong>
    </label>
  );
}
