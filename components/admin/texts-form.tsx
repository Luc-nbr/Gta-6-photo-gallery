"use client";

import { useState, type FormEvent } from "react";
import { saveTexts } from "@/lib/admin-api";
import { textGroups } from "@/lib/texts";
import { useAction } from "./use-action";
import { useUnsaved } from "./use-unsaved";

export function TextsForm({ changed }: { changed: { key: string; value: string }[] }) {
  const [dirty, setDirty] = useState(false);
  const { busy, error, run } = useAction();
  useUnsaved(dirty);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Array.from(new FormData(event.currentTarget), ([key, value]) => ({
      key,
      value: String(value).trim(),
    }));
    if (await run(() => saveTexts(values), "Opgeslagen. Het staat meteen op de site.")) {
      setDirty(false);
    }
  }

  return (
    <form className="texts-form" onSubmit={save} onChange={() => setDirty(true)}>
      {textGroups.map((group) => (
        <fieldset key={group.name} className="form">
          <legend>{group.name}</legend>
          {group.texts.map((text) => {
            const field = {
              name: text.key,
              defaultValue: changed.find(({ key }) => key === text.key)?.value,
              placeholder: text.standard,
              maxLength: text.max,
            };
            return (
              <label key={text.key}>
                {text.label}
                {"long" in text ? <textarea {...field} rows={2} /> : <input {...field} />}
              </label>
            );
          })}
        </fieldset>
      ))}
      <div className="save-bar">
        <button type="submit" className="button" disabled={busy}>
          {busy ? "Opslaan…" : "Opslaan"}
        </button>
        {dirty && <span className="hint">Nog niet opgeslagen</span>}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </div>
    </form>
  );
}
