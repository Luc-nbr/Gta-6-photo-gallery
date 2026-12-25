"use client";

import { useRef, useState, type CSSProperties, type MouseEvent } from "react";
import type { Photo } from "@/lib/types";
import { Lightbox } from "./lightbox";
import { PhotoImage } from "./photo-image";
import { useDragScroll } from "./use-drag-scroll";

/**
 * Rijen van gelijke hoogte waarin elke foto zijn eigen verhouding houdt, of
 * ("wall") een wand met ingelijste foto's die je opzij kunt slepen.
 */
export function PhotoGrid({
  photos,
  layout = "grid",
}: {
  photos: Photo[];
  layout?: "grid" | "wall";
}) {
  const list = useRef<HTMLUListElement>(null);
  useDragScroll(list, layout === "wall");
  const [open, setOpen] = useState<number | null>(null);

  function handleClick(event: MouseEvent, index: number) {
    // Ctrl/cmd-klik opent gewoon de fotopagina in een nieuw tabblad.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setOpen(index);
  }

  return (
    <>
      <ul ref={list} className={layout}>
        {photos.map((photo, index) => {
          const ratio = photo.width / photo.height;
          return (
            <li key={photo.id} style={{ "--ratio": ratio } as CSSProperties}>
              <a href={`/foto/${photo.id}`} onClick={(event) => handleClick(event, index)}>
                <span className={layout === "wall" ? "print gilt" : "print"} data-focus>
                  <PhotoImage
                    photo={photo}
                    sizes={`(max-width: 640px) 94vw, ${Math.round(ratio * (layout === "wall" ? 560 : 380))}px`}
                  />
                </span>
                {(photo.title || photo.location) && (
                  <span className="print-label">
                    {photo.title || photo.location}
                    {layout === "wall" && photo.title && photo.location && (
                      <small>{photo.location}</small>
                    )}
                  </span>
                )}
              </a>
            </li>
          );
        })}
      </ul>
      {open !== null && photos[open] && (
        <Lightbox photos={photos} index={open} onMove={setOpen} onClose={() => setOpen(null)} />
      )}
    </>
  );
}
