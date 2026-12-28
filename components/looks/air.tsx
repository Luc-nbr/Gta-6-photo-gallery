import type { CSSProperties } from "react";
import { chance } from "@/lib/playful";

/** Wat er door de lucht gaat: vorm (in een vak van 24), kleur en manier van bewegen. */
export const kinds: Record<
  string,
  { d: string; color: string; move: string; count: number; size: number }
> = {
  sneeuw: {
    d: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z",
    color: "W",
    move: "fall",
    count: 26,
    size: 9,
  },
  regen: { d: "M12 0l1.2 24h-2.4z", color: "W", move: "rain", count: 30, size: 26 },
  blad: { d: "M3 21C3 9 9 3 21 3c0 12-6 18-18 18z", color: "C", move: "fall", count: 12, size: 16 },
  bloesem: {
    d: "M12 21C4 17 3 9 8 4l4 4 4-4c5 5 4 13-4 17z",
    color: "C",
    move: "fall",
    count: 14,
    size: 13,
  },
  veer: {
    d: "M4 22C5 10 11 3 21 2 20 13 14 19 6 19z",
    color: "C",
    move: "fall",
    count: 9,
    size: 18,
  },
  confetti: { d: "M4 6l16-2 1 12-15 3z", color: "", move: "fall", count: 28, size: 11 },
  hartje: {
    d: "M12 21C4 15 2 10 4 6c2-3 6-3 8 1 2-4 6-4 8-1 2 4 0 9-8 15z",
    color: "C",
    move: "rise",
    count: 12,
    size: 18,
  },
  bel: {
    d: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zm-3 4a3 3 0 0 1 0 5a3 3 0 0 1 0-5z",
    color: "W",
    move: "rise",
    count: 14,
    size: 13,
  },
  noot: {
    d: "M8 17a4 3 0 1 0 2 2.5V7l9-2v9a4 3 0 1 0 2 2.5V1L8 4z",
    color: "D",
    move: "rise",
    count: 9,
    size: 24,
  },
  vonk: { d: "M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14z", color: "C", move: "rise", count: 22, size: 7 },
  ster: {
    d: "M12 0l2.2 9.8 9.8 2.2-9.8 2.2L12 24l-2.2-9.8L0 12l9.8-2.2z",
    color: "W",
    move: "blink",
    count: 34,
    size: 12,
  },
  lampje: {
    d: "M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16z",
    color: "Y",
    move: "blink",
    count: 18,
    size: 7,
  },
  vuurvlieg: {
    d: "M12 6a6 6 0 1 0 0 12a6 6 0 1 0 0-12z",
    color: "Y",
    move: "wander",
    count: 14,
    size: 9,
  },
  vlinder: {
    d: "M12 11C9 3 2 2 2 7c0 4 5 5 8 5-4 1-6 4-4 7s5 0 6-5c1 5 4 8 6 5s0-6-4-7c3 0 8-1 8-5 0-5-7-4-10 4z",
    color: "C",
    move: "wander",
    count: 5,
    size: 22,
  },
  stof: {
    d: "M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10z",
    color: "W",
    move: "wander",
    count: 12,
    size: 6,
  },
  vogel: {
    d: "M0 8c5-3 9-1 12 5 3-6 7-8 12-5-5-1-9 2-12 9C9 10 5 7 0 8z",
    color: "D",
    move: "cross",
    count: 5,
    size: 26,
  },
  zwaluw: {
    d: "M0 5c6 0 10 3 12 7 2-4 6-7 12-7-5 2-8 6-10 10l2 7-4-5-4 5 2-7C8 11 5 7 0 5z",
    color: "D",
    move: "cross",
    count: 8,
    size: 20,
  },
  vleermuis: {
    d: "M0 6c4 0 5 3 7 2 1 0 2-3 3-5l2 2 2-2c1 2 2 5 3 5 2 1 3-2 7-2-3 3-3 8-5 9-3-2-5 0-7 5-2-5-4-7-7-5-2-1-2-6-5-9z",
    color: "K",
    move: "cross",
    count: 7,
    size: 30,
  },
  wolk: {
    d: "M3 18c-4-1-3-7 1-7 0-5 7-7 9-2 4-2 7 1 6 4 4 0 4 5 0 5z",
    color: "W",
    move: "drift",
    count: 4,
    size: 110,
  },
};

/** Vaste "toevalligheid": de server en de browser tekenen precies hetzelfde. */
export function Air({ look, kind }: { look: string; kind: string }) {
  const air = kinds[kind];
  if (!air) return null;
  return (
    <span className="look-air" data-move={air.move} aria-hidden>
      {Array.from({ length: air.count }, (_, i) => {
        const part = (salt: number) => (chance(look, 700 + i * 5 + salt) + 1) / 2;
        return (
          <svg
            key={i}
            viewBox="0 0 24 24"
            style={
              {
                "--x": `${((i + part(0)) / air.count) * 100}%`,
                "--y": `${part(1) * 62}%`,
                "--t": part(2).toFixed(2),
                "--s": `${Math.round(air.size * (0.65 + part(3) * 0.7))}px`,
                fill: `var(--k-${air.color || ["A", "C", "Y", "B"][i % 4]})`,
              } as CSSProperties
            }
          >
            <path d={air.d} />
          </svg>
        );
      })}
    </span>
  );
}
