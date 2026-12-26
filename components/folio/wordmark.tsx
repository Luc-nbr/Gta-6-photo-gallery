"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { photoUrl } from "@/lib/photo";
import { prefersCalm } from "@/lib/playful";
import type { Photo } from "@/lib/types";

/**
 * De naam als beeldmerk: "Ruig" is met de hand uit papier gescheurd, "beeld" is strak uit de
 * foto geknipt die boven op de stapel ligt.
 */
export function Wordmark({ photo }: { photo?: Photo }) {
  const rough = useRef<HTMLSpanElement>(null);

  // De scheur hoort bij de lettergrootte, en beweegt zolang je het woord aanwijst.
  useEffect(() => {
    const word = rough.current;
    const filter = document.getElementById("ruig");
    if (!word || !filter) return;
    const noises = [...filter.querySelectorAll("feTurbulence")];
    let timer: ReturnType<typeof setInterval> | undefined;
    let seed = 3;
    const sizes = new ResizeObserver(() => {
      const em = parseFloat(getComputedStyle(word).fontSize);
      const [rim, ink] = filter.querySelectorAll("feDisplacementMap");
      filter.querySelector("feMorphology")!.setAttribute("radius", (em * 0.014).toFixed(2));
      filter.querySelector("feOffset")!.setAttribute("dx", (em * 0.012).toFixed(2));
      filter.querySelector("feOffset")!.setAttribute("dy", (em * 0.016).toFixed(2));
      rim.setAttribute("scale", (em * 0.085).toFixed(2));
      ink.setAttribute("scale", (em * 0.06).toFixed(2));
      for (const noise of noises) noise.setAttribute("baseFrequency", (4.6 / em).toFixed(4));
    });
    sizes.observe(word);
    function rip() {
      seed = (seed % 9) + 1;
      noises.forEach((noise, index) => noise.setAttribute("seed", String(seed + index * 20)));
    }
    function start(event: PointerEvent) {
      if (event.pointerType !== "mouse" || prefersCalm()) return;
      clearInterval(timer);
      timer = setInterval(rip, 110);
    }
    const stop = () => clearInterval(timer);
    word.addEventListener("pointerenter", start);
    word.addEventListener("pointerleave", stop);
    return () => {
      stop();
      sizes.disconnect();
      word.removeEventListener("pointerenter", start);
      word.removeEventListener("pointerleave", stop);
    };
  }, []);

  return (
    <>
      <span className="sr-only">Ruigbeeld</span>
      <span className="wordmark" aria-hidden>
        <span ref={rough} className="mark-rough">
          Ruig
        </span>
        <span className="mark-image">
          <span className="mark-rim">beeld</span>
          <span
            key={photo?.id}
            className="mark-photo"
            style={
              photo &&
              ({
                backgroundImage: `url("${photoUrl(photo.large_path)}"), url("${photoUrl(photo.thumb_path)}")`,
              } as CSSProperties)
            }
          >
            beeld
          </span>
        </span>
      </span>
    </>
  );
}

/** De filters die letters een gescheurde rand geven: vezels van het papier, en daarop de inkt. */
export function RoughEdges() {
  return (
    <svg className="rough-edges" width="0" height="0" aria-hidden>
      <filter id="ruig" x="-8%" y="-8%" width="116%" height="116%">
        <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="4" seed="3" result="a" />
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.03"
          numOctaves="4"
          seed="23"
          result="b"
        />
        <feMorphology in="SourceAlpha" operator="dilate" radius="2" result="wide" />
        <feOffset in="wide" dx="2" dy="2" result="moved" />
        <feDisplacementMap
          in="moved"
          in2="a"
          scale="12"
          xChannelSelector="R"
          yChannelSelector="G"
          result="fibre"
        />
        <feFlood className="rough-paper" />
        <feComposite in2="fibre" operator="in" result="rim" />
        <feDisplacementMap
          in="SourceGraphic"
          in2="b"
          scale="9"
          xChannelSelector="R"
          yChannelSelector="G"
          result="ink"
        />
        <feMerge>
          <feMergeNode in="rim" />
          <feMergeNode in="ink" />
        </feMerge>
      </filter>
      <filter id="ruig-klein" x="-8%" y="-8%" width="116%" height="116%">
        <feTurbulence type="fractalNoise" baseFrequency="0.16" numOctaves="3" seed="5" result="a" />
        <feDisplacementMap
          in="SourceGraphic"
          in2="a"
          scale="3"
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
      <filter id="ruig-fijn" x="-8%" y="-8%" width="116%" height="116%">
        <feTurbulence type="fractalNoise" baseFrequency="0.16" numOctaves="3" seed="5" result="a" />
        <feDisplacementMap
          in="SourceGraphic"
          in2="a"
          scale="1.8"
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
    </svg>
  );
}
