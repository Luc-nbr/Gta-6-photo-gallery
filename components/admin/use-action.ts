"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Voert een wijziging uit, toont een eventuele fout en ververst daarna de pagina. */
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Er ging iets mis. Probeer het opnieuw.");
      return false;
    } finally {
      setBusy(false);
      router.refresh();
    }
  }

  return { busy, error, run };
}
