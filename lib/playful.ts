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
