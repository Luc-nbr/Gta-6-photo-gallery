"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { photoAlt } from "@/lib/photo";
import { chance, isPlainClick, prefersCalm } from "@/lib/playful";
import type { Photo } from "@/lib/types";
import { DevelopStage } from "./develop-stage";
import { Letters } from "./letters";
import { Lightbox } from "./lightbox";
import { PhotoImage } from "./photo-image";

type Body = {
  x: number;
  y: number;
  turn: number;
  vx: number;
  vy: number;
  spin: number;
  /** Alleen gezet zolang een foto ergens naartoe zweeft (na "gooi door elkaar"). */
  goal: { x: number; y: number; turn: number } | null;
};

/** Een willekeurige plek waarbij de foto (bijna) helemaal op tafel ligt. */
function between(room: number, size: number) {
  const margin = Math.min(room / 2, size * 0.46);
  return margin + Math.random() * (room - 2 * margin);
}

/** Een tafel vol losse afdrukken: oppakken, weggooien, door elkaar husselen. */
export function PhotoTable({ photos, day }: { photos: Photo[]; day: string }) {
  const table = useRef<HTMLDivElement>(null);
  const prints = useRef<(HTMLAnchorElement | null)[]>([]);
  const bodies = useRef<Body[]>([]);
  const shuffleRef = useRef<() => void>(() => {});
  const dragged = useRef(false);
  const [open, setOpen] = useState<number | null>(null);
  const daily = photos[0];

  useEffect(() => {
    const surface = table.current;
    if (!surface) return;
    const calm = prefersCalm();
    bodies.current = photos.map(() => ({
      x: 0,
      y: 0,
      turn: 0,
      vx: 0,
      vy: 0,
      spin: 0,
      goal: null,
    }));
    let top = photos.length + 1;
    let raf = 0;
    let last = 0;
    let held: { index: number; x: number; y: number; at: number; grip: number } | null = null;
    let start = { x: 0, y: 0 };

    /** Hoe ver een foto mag schuiven: er blijft altijd een flink stuk op tafel. */
    function limits(index: number) {
      const print = prints.current[index];
      if (!print || !surface) return null;
      const w = print.offsetWidth;
      const h = print.offsetHeight;
      // offsetLeft/Top is het midden van de foto; CSS schuift hem daarna terug.
      return {
        left: w * 0.2 - print.offsetLeft,
        right: surface.clientWidth - w * 0.2 - print.offsetLeft,
        top: h * 0.2 - print.offsetTop,
        bottom: surface.clientHeight - h * 0.2 - print.offsetTop,
      };
    }

    function tick(now: number) {
      raf = 0;
      const step = Math.min(2.5, (now - last) / 16.7 || 1);
      last = now;
      let awake = held !== null;
      bodies.current.forEach((body, index) => {
        const print = prints.current[index];
        if (!print) return;
        const isHeld = held?.index === index;
        if (body.goal && !isHeld) {
          body.vx = (body.vx + (body.goal.x - body.x) * 0.045 * step) * 0.8 ** step;
          body.vy = (body.vy + (body.goal.y - body.y) * 0.045 * step) * 0.8 ** step;
          body.spin = (body.spin + (body.goal.turn - body.turn) * 0.045 * step) * 0.8 ** step;
          if (
            Math.hypot(body.goal.x - body.x, body.goal.y - body.y) < 0.5 &&
            Math.abs(body.vx) < 0.1
          )
            body.goal = null;
        } else if (!isHeld) {
          body.vx *= 0.94 ** step;
          body.vy *= 0.94 ** step;
          body.spin *= 0.92 ** step;
        }
        if (!isHeld) {
          body.x += body.vx * step;
          body.y += body.vy * step;
          const edge = limits(index);
          if (edge && !body.goal) {
            // Tegen de tafelrand kaatsen.
            if (body.x < edge.left || body.x > edge.right) {
              body.x = Math.min(edge.right, Math.max(edge.left, body.x));
              body.vx *= -0.55;
              body.spin += body.vy * 0.08;
            }
            if (body.y < edge.top || body.y > edge.bottom) {
              body.y = Math.min(edge.bottom, Math.max(edge.top, body.y));
              body.vy *= -0.55;
              body.spin -= body.vx * 0.08;
            }
          }
        }
        body.turn += body.spin * step;
        if (isHeld) body.spin *= 0.85 ** step;
        print.style.setProperty("--x", `${body.x}px`);
        print.style.setProperty("--y", `${body.y}px`);
        print.style.setProperty("--turn", `${body.turn}deg`);
        if (body.goal || Math.abs(body.vx) + Math.abs(body.vy) + Math.abs(body.spin) > 0.05)
          awake = true;
      });
      if (awake) wake();
    }
    function wake() {
      if (!raf) {
        raf = requestAnimationFrame(tick);
      }
    }

    function find(event: Event) {
      const print = (event.target as Element).closest?.<HTMLAnchorElement>("a.table-print");
      return print ? prints.current.indexOf(print) : -1;
    }
    function down(event: PointerEvent) {
      if (event.button !== 0) return;
      dragged.current = false;
      const index = find(event);
      const print = prints.current[index];
      if (!print) return;
      print.style.zIndex = String(++top);
      const box = print.getBoundingClientRect();
      // Pak je hem aan een hoek, dan draait hij mee.
      const grip = ((event.clientX - box.left) / box.width - 0.5) * 2;
      held = { index, x: event.clientX, y: event.clientY, at: event.timeStamp, grip };
      start = { x: event.clientX, y: event.clientY };
      const body = bodies.current[index];
      body.goal = null;
      body.vx = body.vy = 0;
    }
    function move(event: PointerEvent) {
      if (!held) return;
      if (!dragged.current) {
        if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 7) return;
        dragged.current = true;
        prints.current[held.index]?.setAttribute("data-held", "");
      }
      const body = bodies.current[held.index];
      const dx = event.clientX - held.x;
      const dy = event.clientY - held.y;
      const frames = Math.max(0.5, (event.timeStamp - held.at) / 16.7);
      body.x += dx;
      body.y += dy;
      body.vx = body.vx * 0.5 + (dx / frames) * 0.5;
      body.vy = body.vy * 0.5 + (dy / frames) * 0.5;
      body.spin = Math.max(-4, Math.min(4, body.spin + dy * held.grip * 0.02 + dx * 0.008));
      held = { ...held, x: event.clientX, y: event.clientY, at: event.timeStamp };
      wake();
    }
    function up(event: PointerEvent) {
      if (!held) return;
      const body = bodies.current[held.index];
      prints.current[held.index]?.removeAttribute("data-held");
      // Stilgehouden voor het loslaten: neerleggen in plaats van gooien.
      if (calm || event.timeStamp - held.at > 90) body.vx = body.vy = body.spin = 0;
      held = null;
      wake();
    }
    /** Strijk met de muis langs een foto en hij krijgt een duwtje. */
    function brush(event: PointerEvent) {
      if (calm || held || event.pointerType !== "mouse") return;
      const body = bodies.current[find(event)];
      if (!body || body.goal) return;
      body.spin += Math.max(-0.5, Math.min(0.5, event.movementX * 0.012));
      wake();
    }
    function focus(event: FocusEvent) {
      const print = prints.current[find(event)];
      if (print) print.style.zIndex = String(++top);
    }
    const noDrag = (event: Event) => event.preventDefault();

    shuffleRef.current = () => {
      bodies.current.forEach((body, index) => {
        const print = prints.current[index];
        if (!print) return;
        const goal = {
          x: between(surface.clientWidth, print.offsetWidth) - print.offsetLeft,
          y: between(surface.clientHeight, print.offsetHeight) - print.offsetTop,
          turn: (Math.random() - 0.5) * 34,
        };
        if (calm) Object.assign(body, goal);
        else body.goal = goal;
        print.style.zIndex = String(++top);
      });
      wake();
    };

    surface.addEventListener("pointerdown", down);
    surface.addEventListener("pointerover", brush);
    surface.addEventListener("focusin", focus);
    surface.addEventListener("dragstart", noDrag);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(raf);
      surface.removeEventListener("pointerdown", down);
      surface.removeEventListener("pointerover", brush);
      surface.removeEventListener("focusin", focus);
      surface.removeEventListener("dragstart", noDrag);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [photos]);

  return (
    <section className="table" ref={table} aria-label="Fototafel">
      <h1>
        <Letters text="Foto van de dag" />
      </h1>
      {photos.map((photo, index) => {
        const ratio = Math.min(2, Math.max(0.7, photo.width / photo.height));
        return (
          <a
            key={photo.id}
            ref={(element) => {
              prints.current[index] = element;
            }}
            href={`/foto/${photo.id}`}
            className="table-print"
            data-slot={index}
            style={
              {
                "--ratio": ratio,
                "--rest": `${chance(photo.id, 1) * (index === 0 ? 3 : 13)}deg`,
                "--deal": index,
              } as CSSProperties
            }
            onClick={(event) => {
              if (dragged.current) event.preventDefault();
              else if (isPlainClick(event)) {
                event.preventDefault();
                setOpen(index);
              }
            }}
          >
            <span className="paper">
              <span className="table-image">
                {index === 0 ? (
                  <DevelopStage
                    image={{
                      thumb: photo.thumb_path,
                      large: photo.large_path,
                      alt: photoAlt(photo),
                    }}
                    priority
                  />
                ) : (
                  <PhotoImage photo={photo} sizes="(max-width: 760px) 44vw, 20vw" />
                )}
              </span>
              {index === 0 && (
                <>
                  {(daily.title || daily.location) && (
                    <span className="paper-title">{daily.title || daily.location}</span>
                  )}
                  <span className="seal">{day}</span>
                </>
              )}
            </span>
          </a>
        );
      })}
      {photos.length > 1 && (
        <button type="button" className="tape shuffle" onClick={() => shuffleRef.current()}>
          Gooi door elkaar
        </button>
      )}
      {open !== null && photos[open] && (
        <Lightbox photos={photos} index={open} onMove={setOpen} onClose={() => setOpen(null)} />
      )}
    </section>
  );
}
