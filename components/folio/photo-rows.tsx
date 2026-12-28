"use client";

import { useEffect, useState, type CSSProperties, type FocusEvent, type ReactNode } from "react";
import { Lightbox } from "@/components/lightbox";
import { PhotoImage } from "@/components/photo-image";
import { useDragScroll } from "@/components/use-drag-scroll";
import { photoPath } from "@/lib/photo";
import { chance, isPlainClick, tear, tornSide } from "@/lib/playful";
import type { Moves } from "@/lib/looks/moves";
import type { Photo } from "@/lib/types";

const BIG = new Set<string>(["zaal", "stapel", "film", "wiel", "dicht", "route"]);

/** De film rijdt opzij door te scrollen; wie met Tab bladert, scrolt zo naar de juiste foto. */
function followFocus(event: FocusEvent<HTMLElement>) {
  const track = event.currentTarget;
  const strip = track.firstElementChild as HTMLElement;
  const item = event.target.closest("li");
  if (!item || !event.target.matches(":focus-visible")) return;
  if (getComputedStyle(strip).position !== "sticky") return;
  const middle = item.offsetLeft + item.offsetWidth / 2 - track.clientWidth / 2;
  window.scrollTo({ top: track.getBoundingClientRect().top + window.scrollY + middle });
}

/** Foto's in rustige rijen (grid) of op één strook die je opzij trekt (strip). */
export function PhotoRows({
  photos,
  strip = false,
  torn = true,
  layout,
  children,
}: {
  photos: Photo[];
  strip?: boolean;
  /** Met een gescheurde rand, zoals in het portfolio. */
  torn?: boolean;
  /** De indeling van een thema; zie lib/looks/moves.ts en components/looks/layouts.css. */
  layout?: Moves["layout"];
  children?: ReactNode;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const { list, dragged } = useDragScroll<HTMLUListElement>(strip || layout === "wiel");
  const sum = photos.reduce((total, { width, height }) => total + width / height, 0);

  useEffect(() => {
    // Het wiel begint bij de tweede foto, zodat je aan beide kanten ziet dat er meer is.
    const wheel = layout === "wiel" ? list.current : null;
    const second = wheel?.children[1] as HTMLElement | undefined;
    if (wheel && second) {
      const middle = second.offsetLeft + second.offsetWidth / 2;
      wheel.scrollTo({ left: middle - wheel.clientWidth / 2 });
    }
  }, [layout, list]);

  const items = photos.map((photo, index) => {
    const ratio = photo.width / photo.height;
    const link = (
      <a
        href={photoPath(photo)}
        // Een thema heeft zijn eigen muisanimatie; dan geen potloodcirkel.
        data-circle={layout ? undefined : ""}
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
          style={torn ? { clipPath: tear(photo.id, tornSide(photo.id), 13, 0, 22) } : undefined}
        >
          <PhotoImage
            photo={photo}
            sizes={`(max-width: 640px) 92vw, ${layout && BIG.has(layout) ? "80vw" : `${Math.round(ratio * 440)}px`}`}
          />
        </span>
        {!strip && photo.title && <span className="rows-title">{photo.title}</span>}
      </a>
    );
    return (
      <li
        key={photo.id}
        style={
          {
            "--ratio": ratio,
            "--dy": `${chance(photo.id, 5) * 16}px`,
            ...(layout && {
              "--i": index,
              "--r": chance(photo.id, 6).toFixed(2),
              "--side": index % 2 ? 1 : -1,
            }),
          } as CSSProperties
        }
      >
        {layout ? <span className="lay-move">{link}</span> : link}
      </li>
    );
  });

  const rows = (
    <ul ref={list} className={layout ? "lay" : strip ? "strip" : "rows-grid"} data-layout={layout}>
      {items}
      {children && <li className="strip-end">{children}</li>}
    </ul>
  );

  return (
    <>
      {layout ? (
        <div
          className="lay-track"
          data-layout={layout}
          style={{ "--sum": sum.toFixed(3), "--n": photos.length } as CSSProperties}
          onFocus={layout === "film" ? followFocus : undefined}
        >
          {rows}
        </div>
      ) : (
        rows
      )}
      {open !== null && photos[open] && (
        <Lightbox photos={photos} index={open} onMove={setOpen} onClose={() => setOpen(null)} />
      )}
    </>
  );
}
