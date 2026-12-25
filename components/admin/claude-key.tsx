"use client";

import { useState } from "react";
import { deleteClaudeKey, newClaudeKey } from "@/lib/admin-api";
import { formatMoment } from "@/lib/dates";
import type { ClaudeKeyInfo } from "@/lib/types";
import { useAction } from "./use-action";

export function ClaudeKey({
  address,
  current,
}: {
  address: string;
  current: ClaudeKeyInfo | null;
}) {
  const [key, setKey] = useState<string | null>(null);
  const { busy, error, run } = useAction();

  function create() {
    if (current && !window.confirm("De oude sleutel werkt daarna niet meer. Doorgaan?")) return;
    run(async () => setKey(await newClaudeKey()));
  }
  function remove() {
    if (!window.confirm("Claude kan er dan niet meer bij. Sleutel intrekken?")) return;
    run(async () => {
      await deleteClaudeKey();
      setKey(null);
    });
  }

  return (
    <div className="claude-key">
      <section aria-labelledby="claude-sleutel">
        <h2 id="claude-sleutel">Jouw sleutel</h2>
        {key ? (
          <>
            <CopyField label="Sleutel" value={key} />
            <p className="hint">
              Kopieer hem nu: je ziet hem maar één keer. Deel hem met niemand, ook niet in een
              gesprek.
            </p>
          </>
        ) : (
          <p>
            {current
              ? `Gemaakt op ${formatMoment(current.created_at)}. ${
                  current.last_used_at
                    ? `Claude was hier voor het laatst op ${formatMoment(current.last_used_at)}.`
                    : "Claude heeft hem nog niet gebruikt."
                }`
              : "Je hebt nog geen sleutel."}
          </p>
        )}
        <div className="claude-buttons">
          <button
            type="button"
            className={key ? "text-button" : "button"}
            disabled={busy}
            onClick={create}
          >
            {current ? "Nieuwe sleutel maken" : "Sleutel maken"}
          </button>
          {current && (
            <button type="button" className="text-button" disabled={busy} onClick={remove}>
              Sleutel intrekken
            </button>
          )}
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </section>

      <section aria-labelledby="claude-stappen">
        <h2 id="claude-stappen">Koppelen in Claude</h2>
        <CopyField label="Adres" value={address} />
        <ol>
          <li>
            Open{" "}
            <a href="https://claude.ai/customize/connectors" target="_blank" rel="noreferrer">
              de connectors van Claude
            </a>{" "}
            en kies <b>Add</b>, <b>Add custom connector</b>.
          </li>
          <li>
            Plak het adres hierboven en klik op <b>Continue</b>.
          </li>
          <li>
            Kies bij <b>Sign-in method</b> voor <b>API key</b>, plak je sleutel en laat{" "}
            <b>Send as</b> op <b>Authorization: Bearer</b> staan.
          </li>
          <li>
            Klik op <b>Add</b> en daarna op <b>Connect</b>.
          </li>
          <li>Zet de connector in een gesprek aan via het plusje onder Connectors.</li>
        </ol>
      </section>
    </div>
  );
}

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      // Geen toegang tot het klembord: het veld is met een klik al geselecteerd.
      setCopied(false);
    }
  }
  return (
    <div className="copy-field">
      <label>
        {label}
        <input readOnly value={value} onFocus={(event) => event.target.select()} />
      </label>
      <button type="button" className="text-button" onClick={copy}>
        {copied ? "Gekopieerd" : "Kopiëren"}
      </button>
    </div>
  );
}
