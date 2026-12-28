import type { ReactNode } from "react";
import { lookVars, type Look } from "@/lib/looks";
import { tear } from "@/lib/playful";
import { Air } from "./air";
import { Scene } from "./scene";
import { Sign } from "./sign";
import "./looks.css";

/** Het decor over de volle breedte met het titelbord erin. */
export function Band({
  look,
  title,
  as,
  small = false,
  wrap,
}: {
  look: Look;
  title: string;
  as?: "h1" | "h2" | "span";
  /** Lager en rustiger, voor op de voorpagina en in het beheer. */
  small?: boolean;
  wrap?: (inside: ReactNode) => ReactNode;
}) {
  return (
    <div className="look look-band" data-small={small || undefined} style={lookVars(look)}>
      <div className="look-sky" style={{ clipPath: tear(look.id, "bottom", 15, 3, 60) }}>
        <Air look={look.id} kind={look.air} />
        <Scene look={look} />
      </div>
      <Sign look={look} title={title} as={as} wrap={wrap} />
    </div>
  );
}
