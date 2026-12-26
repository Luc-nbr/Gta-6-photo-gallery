"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Lightbox } from "@/components/lightbox";
import { PhotoImage } from "@/components/photo-image";
import { useDragScroll } from "@/components/use-drag-scroll";
import { photoPath } from "@/lib/photo";
import { chance, isPlainClick, prefersCalm } from "@/lib/playful";
import type { Photo } from "@/lib/types";

const SPEED = 42;

/** De bagageband: foto's rijden in hun eigen verhouding voorbij, met een label eraan. */
export function Belt({ photos }: { photos: Photo[] }) {
  const { list, dragged } = useDragScroll<HTMLUListElement>();
  const slats = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  // Met een handvol foto's draait de band rond; dan staan ze er vaker op dan één keer.
  const round = photos.length > 3;
  const length = photos.reduce((sum, photo) => sum + photo.width / photo.height, 0) * 260;
  const laps = round ? 2 + Math.ceil(2600 / length) : 1;

  useEffect(() => {
    const row = list.current;
    if (!row) return;
    const calm = prefersCalm();
    let raf = 0;
    let before = 0;
    let place = 0;
    let turned = 0;
    let speed = 0;
    let rest = 0;
    let seen = false;
    let over = false;

    const lap = () => {
      const [first, again] = [row.children[0], row.children[photos.length]] as HTMLElement[];
      return again ? again.offsetLeft - first.offsetLeft : 0;
    };
    // De lamellen lopen precies met de foto's mee, ook als je zelf aan de band trekt.
    const roll = () =>
      slats.current?.style.setProperty("--roll", `${-(row.scrollLeft + turned).toFixed(1)}px`);
    // De eerste foto begint net naast de flappen.
    if (round) row.scrollTo({ left: (place = lap() - 70) });
    roll();

    function run(now: number) {
      raf = 0;
      if (!seen || document.hidden) return;
      const step = Math.min(0.05, (now - before) / 1000);
      before = now;
      // Heeft iemand zelf gescrold of gesleept, dan wacht de band even.
      if (Math.abs(row!.scrollLeft - place) > 2) {
        place = row!.scrollLeft;
        rest = now + 1400;
      }
      const stop =
        over || now < rest || "held" in row!.dataset || row!.querySelector(":focus-visible");
      speed += ((stop ? 0 : SPEED) - speed) * (1 - Math.exp(-step * 3));
      if (speed > 0.5 && now >= rest) {
        place += speed * step;
        const once = lap();
        if (place >= once * 2) {
          place -= once;
          turned += once;
        }
        row!.scrollTo({ left: place });
      }
      raf = requestAnimationFrame(run);
    }
    function wake() {
      if (calm || !round || raf || !seen || document.hidden) return;
      before = performance.now();
      raf = requestAnimationFrame(run);
    }
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      wake();
    });
    const enter = (event: PointerEvent) => (over = event.pointerType === "mouse");
    const leave = () => (over = false);
    watch.observe(row);
    row.addEventListener("scroll", roll, { passive: true });
    row.addEventListener("pointerenter", enter);
    row.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", wake);
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
      row.removeEventListener("scroll", roll);
      row.removeEventListener("pointerenter", enter);
      row.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [list, photos, round]);

  return (
    <div className="belt">
      <div ref={slats} className="belt-slats" aria-hidden />
      <ul ref={list} className="belt-row" data-round={round || undefined}>
        {Array.from({ length: laps }, (_, turn) =>
          photos.map((photo, index) => (
            <li
              key={`${turn}-${photo.id}`}
              aria-hidden={turn > 0 || undefined}
              style={
                {
                  "--ratio": photo.width / photo.height,
                  "--rest": `${chance(photo.id, 2) * 1.6}deg`,
                } as CSSProperties
              }
            >
              <a
                href={photoPath(photo)}
                tabIndex={turn > 0 ? -1 : undefined}
                onClick={(event) => {
                  if (dragged.current) event.preventDefault();
                  else if (isPlainClick(event)) {
                    event.preventDefault();
                    setOpen(index);
                  }
                }}
              >
                <PhotoImage photo={photo} sizes="(max-width: 640px) 90vw, 50vw" />
                {(photo.title || photo.location) && (
                  <span className="bag-tag">{photo.title || photo.location}</span>
                )}
              </a>
            </li>
          )),
        )}
      </ul>
      {(["in", "uit"] as const).map((side) => (
        <div key={side} className="flaps-door" data-side={side} aria-hidden>
          {[0, 1, 2, 3, 4].map((strip) => (
            <i key={strip} />
          ))}
        </div>
      ))}
      {open !== null && photos[open] && (
        <Lightbox photos={photos} index={open} onMove={setOpen} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}
