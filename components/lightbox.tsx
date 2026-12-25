"use client";

import { useEffect, useRef, useState } from "react";
import { downloadUrl, photoAlt, photoPath, photoUrl } from "@/lib/photo";
import type { Photo } from "@/lib/types";
import { Loupe } from "./loupe";

export function Lightbox({
  photos,
  index,
  onMove,
  onClose,
}: {
  photos: Photo[];
  index: number;
  onMove: (index: number) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [loupe, setLoupe] = useState(false);
  const photo = photos[index];
  const hasPrevious = index > 0;
  const hasNext = index < photos.length - 1;

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    closeButton.current?.focus();
    document.documentElement.classList.add("no-scroll");
    return () => {
      element?.close();
      document.documentElement.classList.remove("no-scroll");
    };
  }, []);

  useEffect(() => {
    for (const neighbour of [photos[index + 1], photos[index - 1]]) {
      if (neighbour) new Image().src = photoUrl(neighbour.large_path);
    }
  }, [photos, index]);

  function move(step: number) {
    if (photos[index + step]) onMove(index + step);
  }

  return (
    <dialog
      ref={dialog}
      className="lightbox"
      aria-label={photoAlt(photo)}
      onCancel={onClose}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") move(-1);
        if (event.key === "ArrowRight") move(1);
      }}
      onTouchStart={(event) => {
        const touch = event.touches[0];
        // Met twee vingers zoomt iemand in; dat is geen veeg.
        touchStart.current =
          event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
      }}
      onTouchEnd={(event) => {
        const start = touchStart.current;
        touchStart.current = null;
        if (!start || (window.visualViewport?.scale ?? 1) > 1.05) return;
        const dx = event.changedTouches[0].clientX - start.x;
        const dy = event.changedTouches[0].clientY - start.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
      }}
    >
      <div className="lightbox-bar">
        <span>
          {index + 1} / {photos.length}
        </span>
        <button
          type="button"
          className="loupe-button"
          aria-pressed={loupe}
          onClick={() => setLoupe(!loupe)}
        >
          Loep
        </button>
        <a href={photoPath(photo)}>Fotopagina</a>
        {photo.section === "gta" && <a href={downloadUrl(photo)}>Download</a>}
        <button ref={closeButton} type="button" onClick={onClose}>
          Sluiten
        </button>
      </div>
      <div
        className="lightbox-stage"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <Loupe photo={photo} active={loupe} onToggle={() => setLoupe(!loupe)} />
        {hasPrevious && (
          <button
            type="button"
            className="step previous"
            onClick={() => move(-1)}
            aria-label="Vorige foto"
          >
            <Chevron />
          </button>
        )}
        {hasNext && (
          <button
            type="button"
            className="step next"
            onClick={() => move(1)}
            aria-label="Volgende foto"
          >
            <Chevron />
          </button>
        )}
      </div>
      <div className="lightbox-text">
        {photo.title && <h2>{photo.title}</h2>}
        {(photo.location || photo.caption) && (
          <p>{[photo.location, photo.caption].filter(Boolean).join(". ")}</p>
        )}
      </div>
    </dialog>
  );
}

function Chevron() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="28"
      height="28"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden
    >
      <path d="M9 4l8 8-8 8" />
    </svg>
  );
}
