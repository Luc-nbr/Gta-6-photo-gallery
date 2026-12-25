"use client";

import { useState, type CSSProperties } from "react";
import { photoPath } from "@/lib/photo";
import { chance, isPlainClick } from "@/lib/playful";
import type { Photo } from "@/lib/types";
import { Lightbox } from "./lightbox";
import { PhotoImage } from "./photo-image";

/** Alle afdrukken bij elkaar: rommelig uitgestrooid, of netjes in rijen gelegd. */
export function PhotoGrid({ photos }: { photos: Photo[] }) {
  const [tidy, setTidy] = useState(false);
  const [open, setOpen] = useState<number | null>(null);

  return (
    <div className="spread">
      {photos.length > 1 && (
        <button type="button" className="tape" aria-pressed={tidy} onClick={() => setTidy(!tidy)}>
          {tidy ? "Maak er een rommeltje van" : "Leg ze netjes"}
        </button>
      )}
      <ul className="grid" data-tidy={tidy || undefined}>
        {photos.map((photo, index) => {
          const ratio = photo.width / photo.height;
          return (
            <li
              key={photo.id}
              style={
                {
                  "--ratio": ratio,
                  "--rest": `${chance(photo.id, 3) * 6}deg`,
                  "--dx": `${chance(photo.id, 4) * 14}px`,
                  "--dy": `${chance(photo.id, 5) * 26}px`,
                  "--wait": `${(index % 12) * 25}ms`,
                } as CSSProperties
              }
            >
              <a
                href={photoPath(photo)}
                className="paper"
                onClick={(event) => {
                  if (!isPlainClick(event)) return;
                  event.preventDefault();
                  setOpen(index);
                }}
              >
                <span className="print" data-focus>
                  <PhotoImage
                    photo={photo}
                    sizes={`(max-width: 640px) 90vw, ${Math.round(ratio * 360)}px`}
                  />
                </span>
                {(photo.title || photo.location) && (
                  <span className="print-label">{photo.title || photo.location}</span>
                )}
              </a>
            </li>
          );
        })}
      </ul>
      {open !== null && photos[open] && (
        <Lightbox photos={photos} index={open} onMove={setOpen} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}
