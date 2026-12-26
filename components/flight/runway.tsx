"use client";

import { useEffect, useRef } from "react";

/** De landingsbaan waar de pagina op eindigt. Markeringen en lampen staan zoals op een echte baan. */
export function Runway() {
  const area = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = area.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    function approach() {
      raf = 0;
      const box = element!.getBoundingClientRect();
      const near = Math.min(1, Math.max(0, (innerHeight - box.top) / box.height));
      element!.style.setProperty("--near", near.toFixed(3));
    }
    const later = () => (raf ||= requestAnimationFrame(approach));
    approach();
    window.addEventListener("scroll", later, { passive: true });
    window.addEventListener("resize", later);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", later);
      window.removeEventListener("resize", later);
    };
  }, []);

  const pairs = (list: number[]) => list.flatMap((x) => [x, -x]);
  return (
    <div ref={area} className="runway" aria-hidden>
      <div className="runway-ground">
        <svg viewBox="-300 0 600 2236" preserveAspectRatio="xMidYMax meet">
          <rect className="tar" x="-100" width="200" height="2140" />
          <g className="chalk">
            <rect x="-94" width="2.5" height="2136" />
            <rect x="91.5" width="2.5" height="2136" />
            {/* Drempel: acht balken aan elke kant */}
            {pairs([14, 24, 34, 44, 54, 64, 74, 84]).map((x) => (
              <rect key={x} x={x - 3} y="2010" width="6" height="110" />
            ))}
            <text x="0" y="1975" textAnchor="middle">
              27
            </text>
            {Array.from({ length: 16 }, (_, index) => (
              <rect key={index} x="-2" y={1800 - index * 118} width="4" height="66" />
            ))}
            {/* Landingszone en richtpunt */}
            {pairs([30, 39, 48]).map((x) => (
              <rect key={x} x={x - 2.5} y="1640" width="5" height="70" />
            ))}
            {pairs([42]).map((x) => (
              <rect key={x} x={x - 11} y="1330" width="22" height="130" />
            ))}
          </g>
          {Array.from({ length: 26 }, (_, index) => (
            <g key={index} className="edge">
              <circle cx="-108" cy={2120 - index * 84} r="4" />
              <circle cx="108" cy={2120 - index * 84} r="4" />
            </g>
          ))}
          {Array.from({ length: 23 }, (_, index) => (
            <circle key={index} className="threshold" cx={-99 + index * 9} cy="2142" r="3" />
          ))}
          {/* Naderingslichten rennen naar de baan toe */}
          {Array.from({ length: 4 }, (_, index) => (
            <g key={index} className="rabbit" style={{ animationDelay: `${(3 - index) * 120}ms` }}>
              {[-12, -4, 4, 12].map((x) => (
                <circle key={x} cx={x} cy={2162 + index * 21} r="2.4" />
              ))}
            </g>
          ))}
          {/* Twee wit, twee rood: precies op het juiste glijpad */}
          {[0, 1, 2, 3].map((index) => (
            <circle
              key={index}
              className={index < 2 ? "papi" : "papi low"}
              cx={-176 + index * 15}
              cy="1420"
              r="5"
            />
          ))}
        </svg>
      </div>
    </div>
  );
}
