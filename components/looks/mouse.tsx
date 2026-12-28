"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { Moves } from "@/lib/looks/moves";
import { prefersCalm } from "@/lib/playful";
import { kinds } from "./air";
import { mouseEffects } from "./mouse-effects";

/** De muisanimatie van een thema. Alles hierin is versiering en laat klikken gewoon door. */
export function Mouse({
  moves: { mouse, with: param },
  style,
  children,
}: {
  moves: Moves;
  style: CSSProperties;
  /** Het figuurtje dat achter de muis aan komt. */
  children?: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!root.current || prefersCalm()) return;
    return mouseEffects[mouse](root.current, kinds[param]);
  }, [mouse, param]);

  return (
    <div ref={root} className="look look-mouse" data-mouse={mouse} style={style} aria-hidden>
      {mouse === "volg" && <span className="mouse-pal">{children}</span>}
      {mouse === "zoek" && (
        <span className="mouse-finder">
          <i />
          <i />
          <i />
          <i />
        </span>
      )}
      {mouse === "lamp" && <span className="mouse-lamp" />}
    </div>
  );
}
