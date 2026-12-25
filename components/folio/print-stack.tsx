"use client";

import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { DevelopStage } from "@/components/develop-stage";
import { Lightbox } from "@/components/lightbox";
import { photoAlt, photoPath } from "@/lib/photo";
import { chance, isPlainClick, prefersCalm } from "@/lib/playful";
import type { Photo } from "@/lib/types";
import { TornPrint } from "./torn-print";

/**
 * Een stapel fotopapier. Alleen het bovenste vel is belicht: trek het weg en het volgende,
 * nog blanco vel ontwikkelt zich voor je ogen.
 */
export function PrintStack({ photos }: { photos: Photo[] }) {
  const [top, setTop] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const sheet = useRef<HTMLAnchorElement>(null);
  const held = useRef<{ x: number; y: number; at: number; speed: number; last: number } | null>(
    null,
  );
  const dragged = useRef(false);
  const flying = useRef(false);
  const many = photos.length > 1;
  const photo = photos[top];

  function place(x: number, y: number) {
    const style = sheet.current?.style;
    style?.setProperty("--x", `${x}px`);
    style?.setProperty("--y", `${y}px`);
    style?.setProperty("--turn", `${x * 0.02}deg`);
  }

  async function next(direction = -1, x = 0, y = 0) {
    if (!many || flying.current) return;
    const element = sheet.current;
    if (element && !prefersCalm()) {
      flying.current = true;
      await element
        .animate(
          [
            { transform: `translate(${x}px, ${y}px) rotate(${x * 0.02}deg)` },
            {
              transform: `translate(${direction * 110}vw, ${y * 2 + 60}px) rotate(${direction * 26}deg)`,
            },
          ],
          { duration: 460, easing: "cubic-bezier(.45,.05,.85,.6)", fill: "forwards" },
        )
        .finished.catch(() => {});
      for (const animation of element.getAnimations()) animation.cancel();
      flying.current = false;
    }
    place(0, 0);
    setTop((current) => (current + 1) % photos.length);
  }

  function down(event: PointerEvent) {
    if (event.button !== 0 || !many || flying.current) return;
    dragged.current = false;
    held.current = {
      x: event.clientX,
      y: event.clientY,
      at: event.timeStamp,
      speed: 0,
      last: event.clientX,
    };
  }
  function move(event: PointerEvent) {
    const grip = held.current;
    if (!grip) return;
    const x = event.clientX - grip.x;
    const y = event.clientY - grip.y;
    if (!dragged.current) {
      if (Math.hypot(x, y) < 7) return;
      dragged.current = true;
      sheet.current?.setPointerCapture(event.pointerId);
      sheet.current?.setAttribute("data-held", "");
    }
    grip.speed =
      grip.speed * 0.5 +
      ((event.clientX - grip.last) / Math.max(1, event.timeStamp - grip.at)) * 0.5;
    grip.last = event.clientX;
    grip.at = event.timeStamp;
    place(x, y);
  }
  function up(event: PointerEvent) {
    const grip = held.current;
    held.current = null;
    sheet.current?.removeAttribute("data-held");
    if (!grip || !dragged.current) return;
    const x = event.clientX - grip.x;
    const flick = event.timeStamp - grip.at < 90 ? grip.speed : 0;
    if (event.type === "pointerup" && (Math.abs(x) > 130 || Math.abs(flick) > 0.55)) {
      next(Math.sign(Math.abs(flick) > 0.55 ? flick : x), x, event.clientY - grip.y);
    } else place(0, 0);
  }

  return (
    <div className="stack">
      <div className="stack-sheets">
        {Array.from({ length: Math.min(4, photos.length) }, (_, depth) => {
          const item = photos[(top + depth) % photos.length];
          const first = depth === 0;
          const style = {
            "--ratio": Math.min(2.1, Math.max(0.62, item.width / item.height)),
            "--rest": `${chance(item.id, 7) * (first ? 1.1 : 4)}deg`,
            zIndex: 10 - depth,
          } as CSSProperties;
          if (!first) {
            return (
              <span key={item.id} className="stack-sheet" style={style} aria-hidden>
                <TornPrint id={item.id} />
              </span>
            );
          }
          return (
            <a
              key={item.id}
              ref={sheet}
              href={photoPath(item)}
              className="stack-sheet"
              style={style}
              draggable={false}
              onDragStart={(event) => event.preventDefault()}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              onClick={(event) => {
                if (dragged.current) event.preventDefault();
                else if (isPlainClick(event)) {
                  event.preventDefault();
                  setOpen(top);
                }
              }}
            >
              <TornPrint id={item.id}>
                <DevelopStage
                  image={{ thumb: item.thumb_path, large: item.large_path, alt: photoAlt(item) }}
                  priority
                />
              </TornPrint>
            </a>
          );
        })}
      </div>
      <div className="stack-foot">
        <p aria-live="polite">{photo.title || photo.location}</p>
        {many && (
          <button type="button" className="pencil-link" onClick={() => next()}>
            Volgende foto
          </button>
        )}
      </div>
      {open !== null && photos[open] && (
        <Lightbox photos={photos} index={open} onMove={setOpen} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}

/** Zonder foto's ligt er alleen blanco papier. */
export function BlankStack() {
  return (
    <div className="stack" aria-hidden>
      <div className="stack-sheets">
        {["wit", "blanco", "papier"].map((id, depth) => (
          <span
            key={id}
            className="stack-sheet"
            style={
              {
                "--ratio": 1.42,
                "--rest": `${[-1.2, 3.4, -4.2][depth]}deg`,
                zIndex: 3 - depth,
              } as CSSProperties
            }
          >
            <TornPrint id={id} />
          </span>
        ))}
      </div>
    </div>
  );
}
