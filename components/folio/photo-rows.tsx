"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { Lightbox } from "@/components/lightbox";
import { PhotoImage } from "@/components/photo-image";
import { useDragScroll } from "@/components/use-drag-scroll";
import { photoPath } from "@/lib/photo";
import { chance, isPlainClick, tear, tornSide } from "@/lib/playful";
import type { Photo } from "@/lib/types";

/** Foto's in rustige rijen (grid) of op één strook die je opzij trekt (strip). */
export function PhotoRows({
  photos,
  strip = false,
  torn = true,
  children,
}: {
  photos: Photo[];
  strip?: boolean;
  /** Met een gescheurde rand, zoals in het portfolio. */
  torn?: boolean;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const { list, dragged } = useDragScroll<HTMLUListElement>(strip);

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
                  style={
                    torn ? { clipPath: tear(photo.id, tornSide(photo.id), 13, 0, 22) } : undefined
                  }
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
