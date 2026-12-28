import type { CSSProperties } from "react";
import { cutOut } from "@/lib/looks/kit";

/** Eén los figuurtje uit papier: een tram, een bij, een ballon. */
export function Figure({ name }: { name: string }) {
  const { box, ratio, shapes } = cutOut(name);
  // Even groot in oppervlak: een vliegtuig wordt lang, een giraffe hoog.
  const style = { "--fw": Math.sqrt(ratio).toFixed(3), "--fr": ratio.toFixed(3) } as CSSProperties;
  return (
    <svg className="look-figure" viewBox={box} style={style} aria-hidden>
      {shapes.map(({ tone, d }, index) => (
        <path key={index} d={d} fill={`var(--k-${tone})`} />
      ))}
    </svg>
  );
}
