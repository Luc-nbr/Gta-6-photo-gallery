"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { photoPath } from "@/lib/photo";
import { isPlainClick, prefersCalm } from "@/lib/playful";
import type { Photo } from "@/lib/types";
import { Lightbox } from "./lightbox";
import { PhotoImage } from "./photo-image";

const STEP = 20;

/** Een diacarrousel: draai eraan met de muis, met vegen, of met de knoppen. */
export function SlideWheel({ photos }: { photos: Photo[] }) {
  const wheel = useRef<HTMLDivElement>(null);
  const middle = Math.floor((photos.length - 1) / 2);
  const target = useRef(middle);
  const dragged = useRef(false);
  const wakeRef = useRef<() => void>(() => {});
  const [current, setCurrent] = useState(middle);
  const [open, setOpen] = useState<number | null>(null);
  const end = photos.length - 1;

  useEffect(() => {
    const element = wheel.current;
    if (!element) return;
    const calm = prefersCalm();
    let position = target.current;
    let speed = 0;
    let raf = 0;
    let held: { x: number; at: number; from: number } | null = null;
    let velocity = 0;

    function tick() {
      raf = 0;
      if (held || calm) {
        position = target.current;
        speed = 0;
      } else {
        speed = (speed + (target.current - position) * 0.07) * 0.76;
        position += speed;
      }
      element?.style.setProperty("--position", String(position));
      if (Math.abs(target.current - position) + Math.abs(speed) > 0.0005) wake();
    }
    function wake() {
      if (!raf) raf = requestAnimationFrame(tick);
    }
    wakeRef.current = wake;

    function down(event: PointerEvent) {
      if (event.button !== 0) return;
      dragged.current = false;
      velocity = 0;
      held = { x: event.clientX, at: event.timeStamp, from: event.clientX };
      target.current = position;
    }
    function move(event: PointerEvent) {
      if (!held || !element) return;
      if (!dragged.current && Math.abs(event.clientX - held.from) < 7) return;
      dragged.current = true;
      element.dataset.held = "";
      const perSlide =
        parseFloat(getComputedStyle(element).getPropertyValue("--radius")) || element.clientWidth;
      const moved = (held.x - event.clientX) / ((perSlide * STEP * Math.PI) / 180);
      velocity = velocity * 0.5 + (moved / Math.max(1, event.timeStamp - held.at)) * 0.5;
      // Voorbij de laatste dia voelt het stroef.
      const next = target.current + moved;
      target.current = next < 0 || next > end ? target.current + moved * 0.3 : next;
      held = { ...held, x: event.clientX, at: event.timeStamp };
      wake();
    }
    function up(event: PointerEvent) {
      if (!held) return;
      if (event.timeStamp - held.at > 90) velocity = 0;
      held = null;
      delete element?.dataset.held;
      target.current = Math.min(end, Math.max(0, Math.round(target.current + velocity * 260)));
      setCurrent(target.current);
      wake();
    }
    const noDrag = (event: Event) => event.preventDefault();

    // De straal hoort bij de breedte van een dia, zodat ze elkaar net niet raken.
    const observer = new ResizeObserver(() => {
      element.style.setProperty(
        "--radius",
        `${(element.querySelector("li")?.offsetWidth ?? 400) * 3.1}px`,
      );
    });
    observer.observe(element);
    element.addEventListener("pointerdown", down);
    element.addEventListener("dragstart", noDrag);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      element.removeEventListener("pointerdown", down);
      element.removeEventListener("dragstart", noDrag);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [end]);

  function go(index: number) {
    target.current = Math.min(end, Math.max(0, index));
    setCurrent(target.current);
    wakeRef.current();
  }

  const photo = photos[current];
  return (
    <>
      <div
        ref={wheel}
        className="wheel"
        style={{ "--position": middle, "--step": `${STEP}deg` } as CSSProperties}
      >
        <div className="tray" aria-hidden />
        <ul>
          {photos.map((item, index) => (
            <li key={item.id} style={{ "--index": index } as CSSProperties}>
              <a
                href={photoPath(item)}
                className="paper"
                onFocus={(event) => {
                  if (event.currentTarget.matches(":focus-visible")) go(index);
                }}
                onClick={(event) => {
                  if (dragged.current) event.preventDefault();
                  else if (isPlainClick(event)) {
                    event.preventDefault();
                    // Eerst naar voren draaien, dan pas openen.
                    if (index === current) setOpen(index);
                    else go(index);
                  }
                }}
              >
                <PhotoImage photo={item} sizes="(max-width: 760px) 74vw, 46vw" />
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="wheel-controls">
        <button
          type="button"
          onClick={() => go(current - 1)}
          disabled={current === 0}
          aria-label="Vorige favoriet"
        >
          <Arrow />
        </button>
        <p aria-live="polite">
          {photo?.title || photo?.location || `${current + 1} van ${photos.length}`}
        </p>
        <button
          type="button"
          onClick={() => go(current + 1)}
          disabled={current === end}
          aria-label="Volgende favoriet"
        >
          <Arrow />
        </button>
      </div>
      {open !== null && photos[open] && (
        <Lightbox photos={photos} index={open} onMove={setOpen} onClose={() => setOpen(null)} />
      )}
    </>
  );
}

function Arrow() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="26"
      height="26"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      aria-hidden
    >
      <path d="M4 12h15M13 5l7 7-7 7" />
    </svg>
  );
}
