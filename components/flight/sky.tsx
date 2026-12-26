"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createSky } from "./sky-gl";

const isDark = () =>
  document.documentElement.dataset.theme
    ? document.documentElement.dataset.theme === "dark"
    : window.matchMedia("(prefers-color-scheme: dark)").matches;

/**
 * Tekent de titel op een doorzichtig vel, dat daarna in de wolken staat. Het vel krijgt meer
 * punten dan het scherm er straks voor nodig heeft; zo blijven de randen van de letters strak.
 */
function lettering(title: string, narrow: boolean, across: number) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d")!;
  const font = `700 ${200}px "B612"`;
  context.font = font;
  const limit = narrow ? 9 : 16;
  const lines: string[] = [];
  for (const word of title.split(/\s+/)) {
    const last = lines.at(-1);
    if (last && `${last} ${word}`.length <= limit) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  const width = Math.max(...lines.map((line) => context.measureText(line).width));
  const wide = width + 24;
  const high = lines.length * 190 + 60;
  const scale = Math.min(
    (across * 1.5) / wide,
    4096 / Math.max(wide, high),
    Math.sqrt(8e6 / (wide * high)),
  );
  canvas.width = Math.round(wide * scale);
  canvas.height = Math.round(high * scale);
  context.scale(scale, scale);
  context.font = font;
  context.textAlign = "center";
  context.fillStyle = "#fff";
  lines.forEach((line, index) => context.fillText(line, wide / 2, 170 + index * 190));
  return canvas;
}

/**
 * Uitzicht boven de wolken. Met de muis stuur je; met `descend` zak je tijdens het scrollen
 * door het wolkendek heen, tot de pagina zelf de wolk is.
 */
export function Sky({
  title = "",
  descend = false,
  children,
}: {
  title?: string;
  descend?: boolean;
  children?: ReactNode;
}) {
  const section = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const area = section.current;
    if (!element || !area) return;
    const sky = createSky(element);
    if (!sky) return;

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const steer = { x: 0, y: 0 };
    let night = isDark() ? 1 : 0;
    let bank = 0;
    let pitch = 0;
    let drift = 0;
    let time = 0;
    let before = 0;
    let raf = 0;
    let seen = true;
    let slow = 0;
    let frames = 0;
    let gone = false;

    function render() {
      if (gone) return;
      const box = area!.getBoundingClientRect();
      const run = descend && !calm ? Math.max(1, box.height - innerHeight) : box.height;
      const down = Math.min(1, Math.max(0, -box.top / run));
      const height = descend ? 2.75 - 2.6 * down * down * (3 - 2 * down) : 2.75 - down * 0.6;
      area!.style.setProperty("--down", down.toFixed(3));
      sky!.draw({
        time,
        eye: [drift, height, time * 0.55],
        tilt: [bank, pitch + 0.02],
        night,
      });
    }
    function frame(now: number) {
      raf = 0;
      if (gone || !seen || document.hidden) return;
      const step = Math.min(0.05, (now - before) / 1000 || 0.016);
      // Een paar trage beelden achter elkaar: dan maar met minder wolkenpunten.
      frames++;
      if (frames > 12) {
        slow = now - before > 30 ? slow + 1 : Math.max(0, slow - 0.5);
        if (slow > 14) {
          slow = 0;
          sky!.ease();
        }
      }
      before = now;
      time += step;
      const follow = 1 - Math.exp(-step * 1.7);
      // Zonder muis wiegt het toestel zachtjes uit zichzelf.
      const sway = Math.sin(time * 0.23) * 0.03;
      bank += (sway + steer.x * 0.2 - bank) * follow;
      pitch += (steer.y * 0.055 - pitch) * follow;
      drift += bank * step * 3;
      night += Math.max(-step / 1.5, Math.min(step / 1.5, (isDark() ? 1 : 0) - night));
      render();
      wake();
    }
    function wake() {
      if (!raf && !gone && !calm && seen && !document.hidden) raf = requestAnimationFrame(frame);
    }
    function still() {
      night = isDark() ? 1 : 0;
      render();
    }
    const refresh = () => (calm ? still() : wake());

    function point(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      steer.x = (event.clientX / innerWidth) * 2 - 1;
      steer.y = (event.clientY / innerHeight) * 2 - 1;
    }
    let shown = "";
    function size() {
      const box = element!.getBoundingClientRect();
      // Zo scherp als het scherm aankan, met een grens voor heel grote schermen.
      const sharp = Math.min(devicePixelRatio, 3, Math.sqrt(12e6 / (box.width * box.height)));
      const across = Math.round(box.width * sharp);
      sky!.resize(across, Math.round(box.height * sharp));
      const narrow = box.width < box.height;
      if (title && shown !== `${narrow} ${across}`) {
        shown = `${narrow} ${across}`;
        sky!.setWords(lettering(title, narrow, across));
      }
      render();
    }
    const sizes = new ResizeObserver(size);
    const views = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      before = performance.now();
      refresh();
    });
    const theme = new MutationObserver(refresh);
    const system = window.matchMedia("(prefers-color-scheme: dark)");

    // Pas tekenen als het lettertype er is, anders staan er verkeerde letters in de lucht.
    document.fonts
      .load('700 200px "B612"', title || "A")
      .catch(() => {})
      .then(() => {
        if (gone) return;
        sizes.observe(element);
        views.observe(area);
        area.dataset.ready = "";
      });
    theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    system.addEventListener("change", refresh);
    window.addEventListener("pointermove", point, { passive: true });
    document.addEventListener("visibilitychange", refresh);
    if (calm) window.addEventListener("scroll", render, { passive: true });
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      sizes.disconnect();
      views.disconnect();
      theme.disconnect();
      system.removeEventListener("change", refresh);
      window.removeEventListener("pointermove", point);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("scroll", render);
      delete area.dataset.ready;
      // React koppelt in de ontwikkelmodus twee keer; het doek moet dan bruikbaar blijven.
      if (process.env.NODE_ENV === "production") sky.free();
    };
  }, [title, descend]);

  return (
    <div ref={section} className="sky" data-descend={descend || undefined}>
      <div className="sky-view">
        <canvas ref={canvas} aria-hidden />
        {children}
        <span className="sky-fog" aria-hidden />
      </div>
    </div>
  );
}
