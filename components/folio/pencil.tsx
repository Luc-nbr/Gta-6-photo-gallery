"use client";

import { useEffect, useRef } from "react";
import { chance } from "@/lib/playful";

/** Eén losse haal rond een foto, zoals een fotograaf die op een contactvel zet. */
function loop(width: number, height: number, turn: number) {
  const seed = String(turn);
  const start = -2 + chance(seed, 1) * 0.7;
  const points = Array.from({ length: 65 }, (_, i) => {
    const t = i / 64;
    // Iets verder dan rond, zodat de haal zichzelf voorbijschiet.
    const angle = start + t * Math.PI * 2.12;
    const wobble =
      0.95 + 0.05 * Math.sin(angle * 2 + chance(seed, 2) * 3) + (t - 0.5) * 0.07 * chance(seed, 3);
    // Tussen een ovaal en een rechthoek in.
    const bend = (value: number) => Math.sign(value) * Math.abs(value) ** 0.72 * wobble;
    const x = (width / 2) * (1 + bend(Math.cos(angle)));
    const y = (height / 2) * (1 + bend(Math.sin(angle)));
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  return `M${points.join("L")}`;
}

/** Een goudkleurig vetpotlood dat een cirkel zet om de foto onder de muis. */
export function Pencil() {
  const mark = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const element = mark.current;
    const path = element?.firstElementChild;
    if (
      !element ||
      !path ||
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    let subject: Element | null = null;
    let turn = 0;

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse" || !element || !path) return;
      const next = (event.target as Element).closest?.("[data-circle]") ?? null;
      if (next === subject) return;
      subject = next;
      if (!subject) {
        element.removeAttribute("data-on");
        return;
      }
      const target = subject.querySelector("img") ?? subject;
      const box = target.getBoundingClientRect();
      // Net binnen de rand: de haal blijft op de foto, ook in een strook.
      const inset = Math.min(box.width, box.height) * 0.07;
      Object.assign(element.style, {
        left: `${box.left + scrollX + inset}px`,
        top: `${box.top + scrollY + inset}px`,
        width: `${box.width - inset * 2}px`,
        height: `${box.height - inset * 2}px`,
      });
      // Op ware grootte tekenen: een uitgerekte lijn zou in stukken uiteenvallen.
      const width = box.width - inset * 2;
      const height = box.height - inset * 2;
      element.setAttribute("viewBox", `0 0 ${width} ${height}`);
      path.setAttribute("d", loop(width, height, turn++));
      element.setAttribute("data-on", "");
      path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
        duration: 620,
        easing: "cubic-bezier(.5,.1,.3,1)",
      });
    }
    function lift() {
      subject = null;
      element?.removeAttribute("data-on");
    }
    window.addEventListener("pointermove", move, { passive: true });
    // Schuift een strook opzij, dan klopt de plek niet meer.
    const slide = (event: Event) => {
      if (event.target !== document) lift();
    };
    document.addEventListener("scroll", slide, { capture: true, passive: true });
    document.documentElement.addEventListener("pointerleave", lift);
    return () => {
      window.removeEventListener("pointermove", move);
      document.removeEventListener("scroll", slide, { capture: true });
      document.documentElement.removeEventListener("pointerleave", lift);
    };
  }, []);

  return (
    <svg ref={mark} className="pencil" aria-hidden>
      <path pathLength={1} />
    </svg>
  );
}
