"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { Lightbox } from "@/components/lightbox";
import { PhotoImage } from "@/components/photo-image";
import { photoPath } from "@/lib/photo";
import { isPlainClick, tear, tornSide } from "@/lib/playful";
import type { Photo } from "@/lib/types";
import { BlankStack, PrintStack } from "./print-stack";
import { Wordmark } from "./wordmark";

/**
 * De opening: de naam en de stapel, tussen twee stroken foto's die doorlopen tot voorbij de rand.
 * Het woord "beeld" toont de foto die je aanwijst, en anders de bovenste van de stapel.
 */
export function Hero({
  photos,
  above = [],
  below = [],
  children,
}: {
  photos: Photo[];
  above?: Photo[];
  below?: Photo[];
  children: ReactNode;
}) {
  const [top, setTop] = useState(0);
  const [pointed, setPointed] = useState<Photo | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const around = [...above, ...below];

  function band(row: Photo[], from: number) {
    if (row.length === 0) return null;
    const sum = row.reduce((total, photo) => total + photo.width / photo.height, 0);
    return (
      <div className="band" style={{ "--sum": sum } as CSSProperties}>
        <ul>
          {row.map((photo, index) => (
            <li
              key={photo.id}
              style={
                { "--ratio": photo.width / photo.height, "--nth": from + index } as CSSProperties
              }
            >
              <a
                href={photoPath(photo)}
                data-circle
                onPointerEnter={(event) => event.pointerType === "mouse" && setPointed(photo)}
                onPointerLeave={() => setPointed(null)}
                onClick={(event) => {
                  if (!isPlainClick(event)) return;
                  event.preventDefault();
                  setOpen(from + index);
                }}
                style={{ clipPath: tear(photo.id, tornSide(photo.id), 10, 0, 22) }}
              >
                <PhotoImage
                  photo={photo}
                  sizes="(max-width: 760px) 60vw, 24vw"
                  priority={from + index < 3}
                />
              </a>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="opening" data-full={around.length > 0 || undefined}>
      {band(above, 0)}
      <section className="hero wrap">
        <div className="hero-text">
          <h1>
            <Wordmark photo={pointed ?? photos[top]} />
          </h1>
          {children}
        </div>
        {photos.length > 0 ? (
          <PrintStack
            photos={photos}
            top={top}
            onNext={() => setTop((current) => (current + 1) % photos.length)}
          />
        ) : (
          <BlankStack />
        )}
      </section>
      {band(below, above.length)}
      {open !== null && around[open] && (
        <Lightbox photos={around} index={open} onMove={setOpen} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}
