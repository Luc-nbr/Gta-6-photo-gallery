"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { enter } from "@/app/(portfolio)/gta/toegang/actions";
import { prefersCalm } from "@/lib/playful";
import { Envelope } from "./envelope";

export function Door({ to, email, inside }: { to: string; email: string; inside: boolean }) {
  const [state, action, busy] = useActionState(enter, {});
  const code = useRef<HTMLInputElement>(null);

  // De code in een persoonlijke link staat achter het hekje en bereikt de server zo nooit vanzelf.
  useEffect(() => {
    if (!location.hash || !code.current) return;
    code.current.value = decodeURIComponent(location.hash.slice(1));
    history.replaceState(null, "", location.pathname + location.search);
  }, []);

  useEffect(() => {
    const target = state.open;
    if (!target) return;
    // Eerst het zegel breken, dan naar binnen.
    const timer = setTimeout(() => location.assign(target), prefersCalm() ? 0 : 1500);
    return () => clearTimeout(timer);
  }, [state.open]);

  // Al eerder binnen geweest (en niet net nu het zegel verbroken).
  if (inside && !state.open) {
    return (
      <div className="wrap door">
        <Envelope open />
        <div>
          <h1>Je bent al binnen</h1>
          <Link href="/gta" className="torn-button">
            Naar GTA 6
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap door">
      <Envelope open={Boolean(state.open)} />
      <div>
        <h1>{state.open ? "Het zegel is verbroken" : "Deze envelop is verzegeld"}</h1>
        {!state.open && (
          <p className="folio-lead">
            Hierin zitten mijn foto’s uit GTA 6. Je komt binnen met je eigen code, vanaf 18 jaar.
          </p>
        )}
        <form action={action} className="door-form" inert={Boolean(state.open)}>
          <input type="hidden" name="naar" value={to} />
          <label>
            Jouw code
            <input
              ref={code}
              name="code"
              required
              maxLength={40}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-describedby={state.error ? "deur-fout" : undefined}
            />
          </label>
          <label className="check">
            <input type="checkbox" name="adult" required />
            <span>Ik ben 18 jaar of ouder</span>
          </label>
          {state.error && (
            <p id="deur-fout" className="error" role="alert">
              {state.error}
            </p>
          )}
          <button type="submit" className="torn-button" disabled={busy || Boolean(state.open)}>
            {state.open ? "Kom binnen" : "Verbreek het zegel"}
          </button>
        </form>
        {email && !state.open && (
          <p className="door-ask">
            Geen code?{" "}
            <a href={`mailto:${email}?subject=Code%20voor%20GTA%206`} className="pencil-link">
              Vraag er een aan
            </a>
          </p>
        )}
      </div>
    </div>
  );
}
