"use client";

import { useEffect, type RefObject } from "react";

/** Laat je een horizontale rij met de muis verslepen, met uitloop. */
export function useDragScroll(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const rail = ref.current;
    if (!rail || !enabled) return;
    let startX = 0;
    let startScroll = 0;
    let speed = 0;
    let lastX = 0;
    let dragging = false;
    let moved = false;
    let raf = 0;

    function down(event: PointerEvent) {
      if (event.pointerType !== "mouse" || event.button !== 0 || !rail) return;
      cancelAnimationFrame(raf);
      dragging = true;
      moved = false;
      speed = 0;
      startX = lastX = event.clientX;
      startScroll = rail.scrollLeft;
    }
    function move(event: PointerEvent) {
      if (!dragging || !rail) return;
      if (Math.abs(event.clientX - startX) > 6) {
        moved = true;
        rail.dataset.dragging = "";
      }
      if (!moved) return;
      rail.scrollLeft = startScroll - (event.clientX - startX);
      speed = speed * 0.6 + (lastX - event.clientX) * 0.4;
      lastX = event.clientX;
    }
    function glide() {
      if (!rail || Math.abs(speed) < 0.4) return;
      rail.scrollLeft += speed;
      speed *= 0.94;
      raf = requestAnimationFrame(glide);
    }
    function up() {
      if (!dragging || !rail) return;
      dragging = false;
      delete rail.dataset.dragging;
      if (moved && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) glide();
    }
    function click(event: MouseEvent) {
      // Loslaten na slepen is geen klik op de foto.
      if (moved) {
        event.preventDefault();
        event.stopPropagation();
        moved = false;
      }
    }
    const noDrag = (event: DragEvent) => event.preventDefault();
    const stop = () => cancelAnimationFrame(raf);

    rail.addEventListener("pointerdown", down);
    rail.addEventListener("click", click, true);
    rail.addEventListener("dragstart", noDrag);
    rail.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      stop();
      rail.removeEventListener("pointerdown", down);
      rail.removeEventListener("click", click, true);
      rail.removeEventListener("dragstart", noDrag);
      rail.removeEventListener("wheel", stop);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [ref, enabled]);
}
