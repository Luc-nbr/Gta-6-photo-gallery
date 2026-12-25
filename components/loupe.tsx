"use client";

import { useRef, useState, type MouseEvent, type PointerEvent } from "react";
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
  const [mouse, setMouse] = useState(false);

  function place(x: number, y: number) {
    if (!image.current || !lens.current) return;
    const box = image.current.getBoundingClientRect();
    const zoom = Math.min(3.5, Math.max(2, photo.width / box.width));
    const style = lens.current.style;
    style.transform = `translate(${x - SIZE / 2}px, ${y - SIZE / 2}px)`;
    style.backgroundSize = `${box.width * zoom}px ${box.height * zoom}px`;
    style.backgroundPosition = `${SIZE / 2 - (x - box.left) * zoom}px ${SIZE / 2 - (y - box.top) * zoom}px`;
  }

  function move(event: PointerEvent) {
    if (event.pointerType !== "mouse") return;
    setMouse(true);
    place(event.clientX, event.clientY);
  }

  function click(event: MouseEvent) {
    // Op een touchscreen zoom je met twee vingers; daar is geen loep nodig.
    if ((event.nativeEvent as globalThis.PointerEvent).pointerType !== "mouse") return;
    setMouse(true);
    place(event.clientX, event.clientY);
    onToggle();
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
        onPointerMove={move}
        onPointerLeave={() => setMouse(false)}
        onClick={click}
      />
      <div
        ref={lens}
        className="loupe"
        data-on={(active && mouse) || undefined}
        style={
          active
            ? { backgroundImage: `url("${photoUrl(photo.original_path ?? photo.large_path)}")` }
            : undefined
        }
        aria-hidden
      />
    </>
  );
}

/** Voor de fotopagina: dezelfde loep met een eigen knop. */
export function PhotoViewer({ photo }: { photo: Photo }) {
  const [active, setActive] = useState(false);
  return (
    <div className="photo-frame">
      <Loupe photo={photo} active={active} onToggle={() => setActive(!active)} />
      <button
        type="button"
        className="text-button loupe-button"
        aria-pressed={active}
        onClick={() => setActive(!active)}
      >
        {active ? "Loep wegleggen" : "Bekijk met de loep"}
      </button>
    </div>
  );
}
