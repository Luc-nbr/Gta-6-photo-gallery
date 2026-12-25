"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Lightbox } from "@/components/lightbox";
import { PhotoImage } from "@/components/photo-image";
import { photoPath } from "@/lib/photo";
import { chance, isPlainClick, tear, tornSide } from "@/lib/playful";
import type { Photo } from "@/lib/types";

/** Foto's in rustige rijen (grid) of op één strook die je opzij trekt (strip). */
export function PhotoRows({
  photos,
  strip = false,
  children,
}: {
  photos: Photo[];
  strip?: boolean;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const dragged = useRef(false);

  // Met de muis kun je de strook vastpakken; op een touchscreen schuift hij vanzelf.
  useEffect(() => {
    const element = list.current;
    if (!element || !strip) return;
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
  }, [strip]);

  return (
    <>
      <ul ref={list} className={strip ? "strip" : "rows-grid"}>
        {photos.map((photo, index) => {
          const ratio = photo.width / photo.height;
          return (
            <li
              key={photo.id}
              style={{ "--ratio": ratio, "--dy": `${chance(photo.id, 5) * 16}px` } as CSSProperties}
            >
              <a
                href={photoPath(photo)}
                data-circle
                onClick={(event) => {
                  if (dragged.current) event.preventDefault();
                  else if (isPlainClick(event)) {
                    event.preventDefault();
                    setOpen(index);
                  }
                }}
              >
                <span
                  className="rows-image"
                  style={{ clipPath: tear(photo.id, tornSide(photo.id), 13, 0, 22) }}
                >
                  <PhotoImage
                    photo={photo}
                    sizes={`(max-width: 640px) 92vw, ${Math.round(ratio * 440)}px`}
                  />
                </span>
                {!strip && photo.title && <span className="rows-title">{photo.title}</span>}
              </a>
            </li>
          );
        })}
        {children && <li className="strip-end">{children}</li>}
      </ul>
      {open !== null && photos[open] && (
        <Lightbox photos={photos} index={open} onMove={setOpen} onClose={() => setOpen(null)} />
      )}
    </>
  );
}
