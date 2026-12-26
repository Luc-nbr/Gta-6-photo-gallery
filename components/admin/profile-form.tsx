"use client";

import { useState, type FormEvent } from "react";
import { saveProfile } from "@/lib/admin-api";
import type { Profile } from "@/lib/types";
import { useAction } from "./use-action";
import { useUnsaved } from "./use-unsaved";

export function ProfileForm({ profile }: { profile: Profile }) {
  const [dirty, setDirty] = useState(false);
  const { busy, error, run } = useAction();
  useUnsaved(dirty);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const saved = await run(
      () =>
        saveProfile({
          intro: text("intro"),
          about: text("about"),
          email: text("email"),
          phone: text("phone"),
          // Een geplakt adres of @naam mag ook.
          instagram: text("instagram")
            .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "")
            .replace(/^@|[/?].*$/g, ""),
        }),
      "Opgeslagen. Het staat meteen op de site.",
    );
    if (saved) setDirty(false);
  }

  return (
    <form className="form profile-form" onSubmit={save} onChange={() => setDirty(true)}>
      <label>
        Eén zin voor op de voorpagina
        <input
          name="intro"
          defaultValue={profile.intro}
          maxLength={200}
          placeholder="Wat fotografeer je het liefst?"
        />
      </label>
      <label>
        Over jou
        <textarea name="about" defaultValue={profile.about} rows={9} maxLength={4000} />
      </label>
      <label>
        E-mailadres voor klanten
        <input name="email" type="email" defaultValue={profile.email} maxLength={200} />
      </label>
      <label>
        Telefoon
        <input name="phone" type="tel" defaultValue={profile.phone} maxLength={40} />
      </label>
      <label>
        Instagram
        <input name="instagram" defaultValue={profile.instagram} maxLength={120} placeholder="@" />
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" className="button" disabled={busy}>
          {busy ? "Opslaan…" : "Opslaan"}
        </button>
      </div>
    </form>
  );
}
