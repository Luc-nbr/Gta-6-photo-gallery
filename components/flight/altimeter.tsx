"use client";

import { useEffect, useRef } from "react";

const CRUISE = 38_000;
const MARK = 1_000;

/** Hoogtemeter die meeloopt met het scrollen: bovenaan kruishoogte, onderaan de grond. */
export function Altimeter() {
  const tape = useRef<HTMLDivElement>(null);
  const digits = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    let shown = -1;
    function read() {
      raf = 0;
      const whole = document.documentElement.scrollHeight - innerHeight;
      const left = whole > 0 ? 1 - Math.min(1, Math.max(0, scrollY / whole)) : 1;
      const height = Math.round((CRUISE * left) / 20) * 20;
      if (height === shown) return;
      shown = height;
      tape.current?.style.setProperty("--height", String(height / MARK));
      if (digits.current) digits.current.textContent = String(height);
    }
    const later = () => (raf ||= requestAnimationFrame(read));
    read();
    window.addEventListener("scroll", later, { passive: true });
    window.addEventListener("resize", later);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", later);
      window.removeEventListener("resize", later);
    };
  }, []);

  return (
    <div className="altimeter" aria-hidden>
      <div className="altimeter-glass">
        <div ref={tape} className="altimeter-tape">
          {Array.from({ length: CRUISE / MARK + 3 }, (_, index) => (
            <span key={index} style={{ bottom: `calc(${index} * var(--mark))` }}>
              {index % 2 === 0 && index * MARK}
            </span>
          ))}
        </div>
      </div>
      <span ref={digits} className="altimeter-now">
        {CRUISE}
      </span>
    </div>
  );
}
