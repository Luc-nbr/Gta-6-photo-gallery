"use client";

import { useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { photoAlt, photoUrl } from "@/lib/photo";
import type { Photo } from "@/lib/types";

const SIZE = 260;

/** De foto met een loep: klik erop om details op ware grootte te bekijken. */
export function Loupe({
  photo,
  active,
  onToggle,
}: {
  photo: Photo;
  active: boolean;
  onToggle: () => void;
}) {
  const image = useRef<HTMLImageElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const point = useRef({ x: 0, y: 0 });
  // Waar de loep in de pagina hangt; null als de muis niet op de foto is.
  const [host, setHost] = useState<Element | null>(null);

  function place() {
    if (!image.current || !lens.current) return;
    const { x, y } = point.current;
    const box = image.current.getBoundingClientRect();
    const zoom = Math.min(3.5, Math.max(2, photo.width / box.width));
    const style = lens.current.style;
    style.transform = `translate(${x - SIZE / 2}px, ${y - SIZE / 2}px)`;
    style.backgroundSize = `${box.width * zoom}px ${box.height * zoom}px`;
    style.backgroundPosition = `${SIZE / 2 - (x - box.left) * zoom}px ${SIZE / 2 - (y - box.top) * zoom}px`;
  }
  useLayoutEffect(place);

  function follow(event: MouseEvent<HTMLImageElement>) {
    point.current = { x: event.clientX, y: event.clientY };
    // Binnen een dialoog moet de loep in die dialoog hangen, anders ligt hij eronder.
    setHost(event.currentTarget.closest("dialog") ?? document.body);
    place();
  }

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={image}
        key={photo.id}
        className="loupe-image"
        data-active={active || undefined}
        src={photoUrl(photo.large_path)}
        alt={photoAlt(photo)}
        width={photo.width}
        height={photo.height}
        style={{ backgroundColor: photo.color }}
        onPointerMove={(event: PointerEvent<HTMLImageElement>) => {
          if (event.pointerType === "mouse") follow(event);
        }}
        onPointerLeave={() => setHost(null)}
        onClick={(event) => {
          // Op een touchscreen zoom je met twee vingers; daar is geen loep nodig.
          if ((event.nativeEvent as globalThis.PointerEvent).pointerType !== "mouse") return;
          follow(event);
          onToggle();
        }}
      />
      {active &&
        host &&
        createPortal(
          <div
            ref={lens}
            className="loupe"
            style={{
              backgroundImage: `url("${photoUrl(photo.original_path ?? photo.large_path)}")`,
            }}
            aria-hidden
          />,
          host,
        )}
    </>
  );
}
