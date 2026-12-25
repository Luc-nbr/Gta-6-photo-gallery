"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { browserClient } from "@/lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    const supabase = browserClient();
    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    if (loginError) {
      setBusy(false);
      setError(
        loginError.code === "invalid_credentials"
          ? "E-mailadres of wachtwoord klopt niet."
          : `Inloggen lukt niet: ${loginError.message}`,
      );
      return;
    }
    const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");
    if (adminError || !isAdmin) {
      await supabase.auth.signOut();
      setBusy(false);
      setError("Dit account is geen beheerder. In de README staat hoe je dat instelt.");
      return;
    }
    router.replace("/admin");
    router.refresh();
  }

  return (
    <form onSubmit={login} className="form">
      <label>
        E-mailadres
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label>
        Wachtwoord
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="button" disabled={busy}>
        {busy ? "Bezig met inloggen…" : "Inloggen"}
      </button>
    </form>
  );
}
