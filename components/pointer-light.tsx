"use client";

import { useEffect, useRef } from "react";

/**
 * Twee dingen volgen de muis: het licht op alle vergulde randen, en een
 * autofocuskader dat naar de foto onder de muis springt en scherpstelt.
 */
export function PointerLight() {
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = frame.current;
    if (
      !element ||
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;

    const pointer = { x: 0, y: 0 };
    const box = { x: 0, y: 0, w: 0, h: 0 };
    let subject: Element | null = null;
    let visible = false;
    let raf = 0;
    let last = 0;

    function tick(now: number) {
      raf = 0;
      if (!element) return;
      document.documentElement.style.setProperty("--mx", `${pointer.x}px`);
      document.documentElement.style.setProperty("--my", `${pointer.y}px`);
      if (subject && !subject.isConnected) release();
      if (!subject) return;

      const rect = subject.getBoundingClientRect();
      const goal = { x: rect.left, y: rect.top, w: rect.width, h: rect.height };
      if (!visible) {
        // Nieuw onderwerp na niets: begin ruim eromheen en trek dan samen.
        Object.assign(box, { x: goal.x - 40, y: goal.y - 40, w: goal.w + 80, h: goal.h + 80 });
        visible = true;
        element.dataset.on = "";
      }
      const step = 1 - Math.exp(-Math.min(50, now - last || 16) / 70);
      last = now;
      let rest = 0;
      for (const key of ["x", "y", "w", "h"] as const) {
        const delta = goal[key] - box[key];
        box[key] += delta * step;
        rest += Math.abs(delta);
      }
      element.style.transform = `translate(${box.x}px, ${box.y}px)`;
      element.style.width = `${box.w}px`;
      element.style.height = `${box.h}px`;
      if (rest < 3) element.dataset.locked = "";
      else delete element.dataset.locked;
      if (rest > 0.2) wake();
    }
    function wake() {
      if (!raf) raf = requestAnimationFrame(tick);
    }
    function release() {
      subject = null;
      visible = false;
      delete element?.dataset.on;
      delete element?.dataset.locked;
    }
    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      const next = (event.target as Element).closest?.("[data-focus]") ?? null;
      if (next !== subject) {
        if (next) subject = next;
        else release();
      }
      wake();
    }
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("scroll", wake, { passive: true, capture: true });
    document.addEventListener("pointerleave", release);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", wake, { capture: true });
      document.removeEventListener("pointerleave", release);
    };
  }, []);

  return (
    <div ref={frame} className="af" aria-hidden>
      <i />
      <i />
      <i />
      <i />
    </div>
  );
}
