"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "@/lib/toast";

/** Voert een wijziging uit, toont een eventuele fout en ververst daarna de pagina. */
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>, done?: string) {
    setBusy(true);
    setError(null);
    try {
      await action();
      if (done) toast({ message: done });
      return true;
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "";
      setError(
        /failed to fetch|networkerror|load failed/i.test(message)
          ? "Geen verbinding. Er is niets opgeslagen; probeer het zo nog eens."
          : message || "Er ging iets mis. Probeer het opnieuw.",
      );
      return false;
    } finally {
      setBusy(false);
      router.refresh();
    }
  }

  return { busy, error, run };
}
