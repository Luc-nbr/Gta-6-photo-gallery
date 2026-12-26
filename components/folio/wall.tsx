"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { Lightbox } from "@/components/lightbox";
import { PhotoImage } from "@/components/photo-image";
import { blocks } from "@/lib/collage";
import { photoPath } from "@/lib/photo";
import { chance, isPlainClick, tear, tornSide } from "@/lib/playful";
import type { Photo } from "@/lib/types";

/** Een muur vol foto's, groot en klein door elkaar. Alles past precies, zonder iets af te snijden. */
export function Wall({
  photos,
  torn = true,
  children,
}: {
  photos: Photo[];
  torn?: boolean;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState<Photo | null>(null);

  function print(photo: Photo, share: number) {
    return (
      <a
        key={photo.id}
        href={photoPath(photo)}
        className="wall-print"
        data-circle
        style={
          {
            "--ratio": photo.width / photo.height,
            "--tilt": `${chance(photo.id, 9) * 5}deg`,
          } as CSSProperties
        }
        onClick={(event) => {
          if (!isPlainClick(event)) return;
          event.preventDefault();
          setOpen(photo);
        }}
      >
        <span
          className="rows-image"
          style={torn ? { clipPath: tear(photo.id, tornSide(photo.id), 13) } : undefined}
        >
          <PhotoImage photo={photo} sizes={`(max-width: 760px) 94vw, ${share}vw`} />
        </span>
      </a>
    );
  }

  return (
    <div className="wall">
      {blocks(photos).map(({ kind, photos: group }) => {
        if (kind === "row") {
          return (
            <div key={group[0].id} className="wall-row" data-many={group.length > 2 || undefined}>
              {group.map((photo) => print(photo, Math.round(96 / group.length)))}
            </div>
          );
        }
        const [big, ...small] = group;
        return (
          <div
            key={big.id}
            className="wall-trio"
            data-side={kind}
            style={
              {
                "--big": big.width / big.height,
                "--tall": small.reduce((sum, photo) => sum + photo.height / photo.width, 0),
              } as CSSProperties
            }
          >
            {print(big, 64)}
            <div className="wall-pair">{small.map((photo) => print(photo, 32))}</div>
          </div>
        );
      })}
      {children && <p className="wall-end">{children}</p>}
      {open && (
        <Lightbox
          photos={photos}
          index={photos.indexOf(open)}
          onMove={(index) => setOpen(photos[index])}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}
