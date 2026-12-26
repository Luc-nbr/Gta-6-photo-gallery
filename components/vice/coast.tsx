"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { prefersCalm } from "@/lib/playful";
import { isDark } from "@/lib/theme";
import { createCoast } from "./coast-gl";

/** De kust achter de fototafel. Bij het wisselen van thema gaat de zon onder of komt hij op. */
export function Coast({ children }: { children: ReactNode }) {
  const shore = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const area = shore.current;
    const element = canvas.current;
    const coast = element && createCoast(element);
    if (!area || !element || !coast) return;
    const calm = prefersCalm();
    const steer = { x: 0, y: 0 };
    const look: [number, number] = [0, 0];
    let night = isDark() ? 1 : 0;
    let time = 0;
    let before = 0;
    let raf = 0;
    let seen = true;
    let gone = false;
    let sharp = Math.min(devicePixelRatio, 1.5);
    let slow = 0;
    let shown = "";

    function render() {
      if (gone) return;
      // Het strand krijgt precies de kleur van de pagina eronder.
      const [r, g, b] = (getComputedStyle(area!).backgroundColor.match(/[\d.]+/g) ?? [0, 0, 0]).map(
        Number,
      );
      coast!.draw({ time, night, look, page: [r / 255, g / 255, b / 255] });
    }
    function frame(now: number) {
      raf = 0;
      if (gone || !seen || document.hidden) return;
      const step = Math.min(0.05, (now - before) / 1000);
      slow = now - before > 30 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 20 && sharp > 0.6) {
        slow = 0;
        sharp *= 0.75;
        size();
      }
      before = now;
      time += step;
      const follow = 1 - Math.exp(-step * 2.5);
      look[0] += (steer.x - look[0]) * follow;
      night += Math.max(-step / 1.4, Math.min(step / 1.4, (isDark() ? 1 : 0) - night));
      render();
      raf = requestAnimationFrame(frame);
    }
    function wake() {
      if (calm) {
        night = isDark() ? 1 : 0;
        render();
      } else if (!raf && seen && !document.hidden) {
        before = performance.now();
        raf = requestAnimationFrame(frame);
      }
    }
    function size() {
      const width = Math.round(element!.clientWidth * sharp);
      const height = Math.round(element!.clientHeight * sharp);
      if (!width || shown === `${width} ${height}`) return;
      shown = `${width} ${height}`;
      coast!.resize(width, height);
      render();
    }
    function point(event: PointerEvent) {
      if (event.pointerType === "mouse") steer.x = (event.clientX / innerWidth) * 2 - 1;
    }
    const sizes = new ResizeObserver(size);
    const views = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      wake();
    });
    const theme = new MutationObserver(wake);
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    sizes.observe(element);
    views.observe(area);
    theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    system.addEventListener("change", wake);
    window.addEventListener("pointermove", point, { passive: true });
    document.addEventListener("visibilitychange", wake);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      sizes.disconnect();
      views.disconnect();
      theme.disconnect();
      system.removeEventListener("change", wake);
      window.removeEventListener("pointermove", point);
      document.removeEventListener("visibilitychange", wake);
      if (process.env.NODE_ENV === "production") coast.free();
    };
  }, []);

  return (
    <div ref={shore} className="shore">
      <canvas ref={canvas} aria-hidden />
      {children}
    </div>
  );
}
