"use client";

import { useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";

type Drag = {
  from: number;
  to: number;
  startY: number;
  height: number;
  centers: number[];
  rows: HTMLElement[];
};

/** Een lijst die je op volgorde legt door aan de greep te slepen, of met de pijltjestoetsen. */
export function SortableRows<T extends { id: string; title: string }>({
  items,
  disabled,
  onMove,
  children,
}: {
  items: T[];
  disabled: boolean;
  onMove: (from: number, to: number) => void;
  children: (item: T, index: number) => ReactNode;
}) {
  const list = useRef<HTMLUListElement>(null);
  const drag = useRef<Drag | null>(null);

  function start(event: PointerEvent<HTMLButtonElement>, from: number) {
    if (disabled || event.button !== 0 || !list.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const rows = Array.from(list.current.children) as HTMLElement[];
    const boxes = rows.map((row) => row.getBoundingClientRect());
    drag.current = {
      from,
      to: from,
      startY: event.clientY + window.scrollY,
      height: boxes[from].height,
      centers: boxes.map((box) => box.top + window.scrollY + box.height / 2),
      rows,
    };
    rows[from].dataset.dragging = "";
    list.current.dataset.sorting = "";
  }

  function move(event: PointerEvent) {
    const state = drag.current;
    if (!state) return;
    // Bij de rand van het scherm schuift de pagina mee.
    if (event.clientY < 70) window.scrollBy(0, -14);
    else if (event.clientY > window.innerHeight - 70) window.scrollBy(0, 14);

    const shift = event.clientY + window.scrollY - state.startY;
    const center = state.centers[state.from] + shift;
    // Wisselen zodra de rij halverwege zijn buurman is.
    const half = state.height / 2;
    state.to = state.centers.filter((other, i) =>
      i < state.from ? other + half < center : i > state.from && other - half < center,
    ).length;
    state.rows.forEach((row, i) => {
      let y = 0;
      if (i === state.from) y = shift;
      else if (i > state.from && i <= state.to) y = -state.height;
      else if (i < state.from && i >= state.to) y = state.height;
      row.style.transform = y ? `translateY(${y}px)` : "";
    });
  }

  function end(commit: boolean) {
    const state = drag.current;
    if (!state) return;
    drag.current = null;
    delete list.current?.dataset.sorting;
    delete state.rows[state.from].dataset.dragging;
    for (const row of state.rows) row.style.transform = "";
    if (commit && state.to !== state.from) onMove(state.from, state.to);
  }

  function onKeyDown(event: KeyboardEvent, index: number) {
    const to = index + (event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0);
    if (to === index) return;
    event.preventDefault();
    if (!disabled && to >= 0 && to < items.length) onMove(index, to);
  }

  return (
    <ul className="rows sortable" ref={list}>
      {items.map((item, index) => (
        <li key={item.id}>
          <button
            type="button"
            className="grip"
            aria-label={`${item.title} verplaatsen, plek ${index + 1} van ${items.length}`}
            title="Sleep om de volgorde te veranderen"
            onPointerDown={(event) => start(event, index)}
            onPointerMove={move}
            onPointerUp={() => end(true)}
            onPointerCancel={() => end(false)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            <svg viewBox="0 0 12 20" width="12" height="20" fill="currentColor" aria-hidden>
              {[3, 10, 17].map((y) => (
                <g key={y}>
                  <circle cx="2" cy={y} r="1.7" />
                  <circle cx="10" cy={y} r="1.7" />
                </g>
              ))}
            </svg>
          </button>
          {children(item, index)}
        </li>
      ))}
    </ul>
  );
}
