import type { MouseEvent } from "react";

/** Vast "toeval" tussen -1 en 1: dezelfde foto ligt op server en client even scheef. */
export function chance(id: string, salt: number) {
  let hash = 2166136261 ^ (salt * 7919);
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619);
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
  return ((hash >>> 0) / 4294967295) * 2 - 1;
}

/** Ctrl/cmd-klik moet gewoon een nieuw tabblad blijven openen. */
export function isPlainClick(event: MouseEvent) {
  return !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
}

export function prefersCalm() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

type Side = "top" | "right" | "bottom" | "left";

/**
 * Een met de hand gescheurde rand als clip-path. Dezelfde foto scheurt altijd hetzelfde;
 * `layer` geeft een net iets andere scheur, voor het papier achter het beeld.
 */
export function tear(id: string, side: Side, depth: number, layer = 0, steps = 30) {
  const wave = (salt: number) => (chance(id, salt + layer) + 1) * Math.PI;
  const edge = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    // Een trage golf, een snellere, en korrel van de vezels.
    const cut =
      0.5 +
      0.26 * Math.sin(t * 7.3 + wave(11)) +
      0.12 * Math.sin(t * 23 + wave(12)) +
      0.12 * chance(id, 100 + i + layer * 50);
    const along = `${+(t * 100).toFixed(1)}%`;
    const inward = `${+(cut * depth).toFixed(1)}px`;
    if (side === "top") return `${along} ${inward}`;
    if (side === "bottom") return `${along} calc(100% - ${inward})`;
    if (side === "left") return `${inward} ${along}`;
    return `calc(100% - ${inward}) ${along}`;
  }).join(",");
  const rest = {
    top: "100% 100%,0 100%",
    right: "0 100%,0 0",
    bottom: "100% 0,0 0",
    left: "100% 100%,100% 0",
  }[side];
  return `polygon(${edge},${rest})`;
}

/** Aan welke kant een afdruk gescheurd is. */
export function tornSide(id: string): Side {
  return (["bottom", "right", "left", "bottom", "top"] as const)[
    Math.floor(((chance(id, 21) + 1) / 2) * 4.999)
  ];
}
