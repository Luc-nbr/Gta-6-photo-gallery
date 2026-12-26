"use client";

import { useEffect, useState } from "react";
import { onToast, type Toast } from "@/lib/toast";
import { useAction } from "./use-action";

export function Toaster() {
  const [current, setCurrent] = useState<Toast | null>(null);
  const { busy, error, run } = useAction();

  useEffect(() => onToast(setCurrent), []);
  useEffect(() => {
    if (!current || busy || error) return;
    const timer = setTimeout(() => setCurrent(null), current.undo ? 9000 : 3500);
    return () => clearTimeout(timer);
  }, [current, busy, error]);

  return (
    <div className="toaster" role="status">
      {current && (
        <p className="toast">
          <span>{error ?? current.message}</span>
          {current.undo && !error && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                if (await run(current.undo!)) setCurrent({ message: "Teruggezet." });
              }}
            >
              Ongedaan maken
            </button>
          )}
          <button type="button" aria-label="Melding sluiten" onClick={() => setCurrent(null)}>
            Sluiten
          </button>
        </p>
      )}
    </div>
  );
}
