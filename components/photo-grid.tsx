"use client";

import { useState, type CSSProperties, type MouseEvent } from "react";
import type { Photo } from "@/lib/types";
import { Lightbox } from "./lightbox";
import { PhotoImage } from "./photo-image";

/** Rijen van gelijke hoogte waarin elke foto zijn eigen verhouding houdt. */
export function PhotoGrid({ photos }: { photos: Photo[] }) {
  const [open, setOpen] = useState<number | null>(null);

  function handleClick(event: MouseEvent, index: number) {
    // Ctrl/cmd-klik opent gewoon de fotopagina in een nieuw tabblad.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setOpen(index);
  }

  return (
    <>
      <ul className="grid">
        {photos.map((photo, index) => {
          const ratio = photo.width / photo.height;
          return (
            <li key={photo.id} style={{ "--ratio": ratio } as CSSProperties}>
              <a href={`/foto/${photo.id}`} onClick={(event) => handleClick(event, index)}>
                <PhotoImage
                  photo={photo}
                  sizes={`(max-width: 640px) 94vw, ${Math.round(ratio * 380)}px`}
                />
                {(photo.title || photo.location) && (
                  <span className="grid-caption">{photo.title || photo.location}</span>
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
