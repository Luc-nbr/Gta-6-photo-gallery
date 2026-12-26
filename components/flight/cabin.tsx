"use client";

import { useEffect, useState, type CSSProperties, type PointerEvent } from "react";
import { Lightbox } from "@/components/lightbox";
import { PhotoImage } from "@/components/photo-image";
import { useDragScroll } from "@/components/use-drag-scroll";
import { photoPath } from "@/lib/photo";
import { isPlainClick } from "@/lib/playful";
import type { Photo } from "@/lib/types";

/** De cabinewand: elke foto zit achter een raampje met een schuifje dat je zelf kunt bedienen. */
export function Cabin({ photos }: { photos: Photo[] }) {
  const { list, dragged } = useDragScroll<HTMLUListElement>();
  const [open, setOpen] = useState<number | null>(null);

  // De schuifjes gaan een voor een omhoog zodra de rij in beeld komt.
  useEffect(() => {
    const row = list.current;
    if (!row) return;
    const shades = [...row.querySelectorAll<HTMLElement>(".window")];
    const watch = new IntersectionObserver(
      (entries) => {
        entries
          .filter((entry) => entry.isIntersecting)
          .forEach((entry, index) => {
            const element = entry.target as HTMLElement;
            watch.unobserve(element);
            element.style.setProperty("--wait", `${index * 130}ms`);
            element.style.setProperty("--shade", "0.08");
          });
      },
      { threshold: 0.45 },
    );
    shades.forEach((shade) => watch.observe(shade));

    // Wat buiten ligt schuift een beetje mee met waar je zit.
    let raf = 0;
    function look() {
      raf = 0;
      const middle = innerWidth / 2;
      for (const shade of shades) {
        const box = shade.getBoundingClientRect();
        if (box.right < 0 || box.left > innerWidth) continue;
        const aside = (box.left + box.width / 2 - middle) / middle;
        shade.style.setProperty("--aside", `${(aside * -6).toFixed(2)}%`);
      }
    }
    const later = () => (raf ||= requestAnimationFrame(look));
    look();
    row.addEventListener("scroll", later, { passive: true });
    window.addEventListener("resize", later);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(raf);
      row.removeEventListener("scroll", later);
      window.removeEventListener("resize", later);
    };
  }, [list, photos]);

  function grab(event: PointerEvent<HTMLButtonElement>) {
    const handle = event.currentTarget;
    const pane = handle.closest<HTMLElement>(".window")!;
    const tall = pane.clientHeight;
    const from = Number(pane.style.getPropertyValue("--shade") || 1);
    const start = event.clientY;
    let moved = false;
    event.stopPropagation();
    handle.setPointerCapture(event.pointerId);
    pane.dataset.held = "";
    function move(next: globalThis.PointerEvent) {
      if (Math.abs(next.clientY - start) > 4) moved = true;
      const shut = Math.min(1, Math.max(0.08, from + (next.clientY - start) / tall));
      pane.style.setProperty("--shade", shut.toFixed(3));
    }
    function release() {
      delete pane.dataset.held;
      pane.style.setProperty("--wait", "0ms");
      // Alleen een klik of Enter: helemaal open of helemaal dicht.
      if (!moved) flip(pane);
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", release);
      handle.removeEventListener("pointercancel", release);
    }
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", release);
    handle.addEventListener("pointercancel", release);
  }
  function flip(pane: HTMLElement) {
    const shut = Number(pane.style.getPropertyValue("--shade") || 1) > 0.5;
    pane.style.setProperty("--shade", shut ? "0.08" : "1");
  }

  return (
    <div className="cabin">
      <ul ref={list} className="cabin-row">
        {photos.map((photo, index) => (
          <li key={photo.id}>
            <div className="window" style={{ "--aside": "0%" } as CSSProperties}>
              <a
                href={photoPath(photo)}
                onClick={(event) => {
                  if (dragged.current) event.preventDefault();
                  else if (isPlainClick(event)) {
                    event.preventDefault();
                    setOpen(index);
                  }
                }}
              >
                <PhotoImage photo={photo} sizes="(max-width: 640px) 120vw, 60vw" />
              </a>
              <span className="shade" aria-hidden />
              <button
                type="button"
                className="shade-grip"
                aria-label={`Raamschuifje ${index + 1} open of dicht`}
                onPointerDown={grab}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" && event.key !== " ") return;
                  event.preventDefault();
                  flip(event.currentTarget.closest<HTMLElement>(".window")!);
                }}
              />
            </div>
          </li>
        ))}
      </ul>
      {open !== null && photos[open] && (
        <Lightbox photos={photos} index={open} onMove={setOpen} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}
