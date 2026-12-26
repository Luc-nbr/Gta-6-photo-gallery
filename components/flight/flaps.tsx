"use client";

import { useEffect, useRef } from "react";
import { prefersCalm } from "@/lib/playful";

const REEL = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

/** Verdeelt een titel over regels van een vast aantal klepjes. */
function lines(text: string, width: number) {
  const rows: string[] = [];
  for (const word of text.toUpperCase().split(/\s+/).filter(Boolean)) {
    const last = rows.at(-1);
    if (last && last.length + word.length < width) rows[rows.length - 1] = `${last} ${word}`;
    else for (let at = 0; at < word.length; at += width) rows.push(word.slice(at, at + width));
  }
  return rows.map((row) => row.padEnd(width));
}

/** Klapletters zoals op een vertrekbord: elk klepje ratelt door tot de goede letter. */
export function Flaps({ text, width }: { text: string; width: number }) {
  const board = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = board.current;
    if (!element || prefersCalm()) return;
    const row = element.closest("a") ?? element;
    const cells = [...element.querySelectorAll<HTMLElement>(".flap")];
    const timers = new Set<ReturnType<typeof setTimeout>>();
    let busy = 0;

    function show(cell: HTMLElement, letter: string) {
      cell.dataset.old = cell.dataset.now;
      cell.dataset.now = letter;
      cell.classList.remove("turn");
      // Opnieuw laten beginnen; zonder deze meting voegt de browser beide stappen samen.
      void cell.offsetWidth;
      cell.classList.add("turn");
    }
    function rattle() {
      if (busy > 0) return;
      cells.forEach((cell, index) => {
        const goal = cell.dataset.goal!;
        const place = REEL.indexOf(goal);
        const steps = goal === " " ? 2 + (index % 3) : 5 + ((index * 7) % 6);
        busy++;
        let left = steps;
        function step() {
          left--;
          const letter =
            left === 0 ? goal : REEL[(Math.max(0, place) - left + REEL.length * 2) % REEL.length];
          show(cell, letter);
          if (left > 0) later(step, 62);
          else busy--;
        }
        later(step, index * 26);
      });
    }
    function later(task: () => void, wait: number) {
      const timer = setTimeout(() => {
        timers.delete(timer);
        task();
      }, wait);
      timers.add(timer);
    }
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watch.disconnect();
        rattle();
      },
      { threshold: 0.6 },
    );
    watch.observe(element);
    row.addEventListener("pointerenter", rattle);
    row.addEventListener("focus", rattle);
    return () => {
      watch.disconnect();
      timers.forEach(clearTimeout);
      row.removeEventListener("pointerenter", rattle);
      row.removeEventListener("focus", rattle);
    };
  }, [text, width]);

  return (
    <span className="flaps">
      <span className="sr-only">{text}</span>
      <span ref={board} aria-hidden>
        {lines(text, width).map((row, line) => (
          <span key={line} className="flap-line">
            {Array.from(row, (letter, index) => (
              <span
                key={index}
                className="flap"
                data-goal={letter}
                data-now={letter}
                data-old={letter}
              />
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}
