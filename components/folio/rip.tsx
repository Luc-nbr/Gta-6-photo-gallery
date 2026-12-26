"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { PhotoImage } from "@/components/photo-image";
import { chance } from "@/lib/playful";
import type { Photo } from "@/lib/types";

/** Een verticale scheur op --cut; alles rechts ervan is weg. */
function seam(id: string, depth: number, layer: number) {
  const wave = (salt: number) => (chance(id, salt + layer) + 1) * Math.PI;
  const steps = 70;
  const edge = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const slow = 15 * Math.sin(t * 5.2 + wave(31)) + 6 * Math.sin(t * 17 + wave(32));
    const fray = depth * (0.5 + 0.5 * chance(id, 300 + i + layer * 90));
    return `calc(var(--cut) + ${((slow + fray) / 11).toFixed(2)}cqw) ${(t * 100).toFixed(1)}%`;
  });
  return `polygon(-1px 0,${edge.join(",")},-1px 100%)`;
}

/**
 * Van ruig naar beeld: links een ruwe zwart-witafdruk, rechts de foto zelf, met een
 * gescheurde rand ertussen die je verschuift.
 */
export function Rip({ photo }: { photo: Photo }) {
  const [cut, setCut] = useState(100);
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    // Zodra hij in beeld is, scheurt de ruwe afdruk open.
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watch.disconnect();
        setCut(46);
      },
      { threshold: 0.45 },
    );
    watch.observe(element);
    return () => watch.disconnect();
  }, []);

  return (
    <section
      className="rip wrap"
      style={{ "--ratio": photo.width / photo.height } as CSSProperties}
    >
      <div ref={frame} className="rip-frame" style={{ "--cut": `${cut}%` } as CSSProperties}>
        <PhotoImage photo={photo} sizes="94vw" />
        <div className="rip-fibre" style={{ clipPath: seam(photo.id, 13, 0) }} aria-hidden />
        <div className="rip-rough" style={{ clipPath: seam(photo.id, 5, 0) }} aria-hidden>
          <PhotoImage photo={photo} sizes="94vw" />
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={0.5}
          value={cut}
          onChange={(event) => setCut(Number(event.target.value))}
          aria-label="Verschuif de scheur tussen de ruwe afdruk en het beeld"
        />
      </div>
      <p className="rip-words" aria-hidden>
        <span className="mark-rough" data-far={cut < 12 || undefined}>
          Ruig
        </span>
        <span data-far={cut > 88 || undefined}>Beeld</span>
      </p>
    </section>
  );
}
