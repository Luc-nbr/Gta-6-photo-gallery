"use client";

import type { FormEvent } from "react";
import { changePassword } from "@/lib/admin-api";
import { useAction } from "./use-action";

export function PasswordForm() {
  const { busy, error, run } = useAction();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const saved = await run(
      () => changePassword(String(values.get("current")), String(values.get("next"))),
      "Je wachtwoord is gewijzigd. Andere apparaten zijn uitgelogd.",
    );
    if (saved) form.reset();
  }

  return (
    <form className="form" onSubmit={save}>
      <label>
        Huidig wachtwoord
        <input name="current" type="password" autoComplete="current-password" required />
      </label>
      <label>
        Nieuw wachtwoord
        <input
          name="next"
          type="password"
          autoComplete="new-password"
          minLength={12}
          maxLength={72}
          required
        />
        <span className="hint">Minstens 12 tekens</span>
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" className="button" disabled={busy}>
          {busy ? "Wijzigen…" : "Wachtwoord wijzigen"}
        </button>
      </div>
    </form>
  );
}
