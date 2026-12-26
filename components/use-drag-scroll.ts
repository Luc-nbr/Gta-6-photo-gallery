"use client";

import { useEffect, useRef } from "react";

/** Maakt een strook die je met de muis vastpakt en die daarna nog even doorglijdt. */
export function useDragScroll<Element extends HTMLElement>(active = true) {
  const list = useRef<Element>(null);
  const dragged = useRef(false);

  // Met de muis kun je de strook vastpakken; op een touchscreen schuift hij vanzelf.
  useEffect(() => {
    const element = list.current;
    if (!element || !active) return;
    let held: { x: number; from: number } | null = null;
    let speed = 0;
    let last = 0;
    let raf = 0;
    function glide() {
      if (!element || Math.abs(speed) < 0.3) return;
      element.scrollLeft -= speed;
      speed *= 0.94;
      raf = requestAnimationFrame(glide);
    }
    function down(event: PointerEvent) {
      dragged.current = false;
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      cancelAnimationFrame(raf);
      held = { x: event.clientX, from: element!.scrollLeft };
      last = event.clientX;
      speed = 0;
    }
    function move(event: PointerEvent) {
      if (!held) return;
      if (!dragged.current && Math.abs(event.clientX - held.x) < 7) return;
      dragged.current = true;
      element!.dataset.held = "";
      element!.scrollLeft = held.from - (event.clientX - held.x);
      speed = speed * 0.6 + (event.clientX - last) * 0.4;
      last = event.clientX;
    }
    function up() {
      if (!held) return;
      held = null;
      delete element!.dataset.held;
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) glide();
    }
    const noDrag = (event: Event) => event.preventDefault();
    element.addEventListener("pointerdown", down);
    element.addEventListener("dragstart", noDrag);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      cancelAnimationFrame(raf);
      element.removeEventListener("pointerdown", down);
      element.removeEventListener("dragstart", noDrag);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [active]);

  return { list, dragged };
}
