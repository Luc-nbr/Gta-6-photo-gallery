"use client";

import { useEffect, useRef, useState } from "react";
import { Sky } from "./sky";

/** Een raampje met uitzicht; de wolken gaan pas draaien als het bijna in beeld is. */
export function Porthole() {
  const frame = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        watch.disconnect();
      },
      { rootMargin: "300px" },
    );
    watch.observe(element);
    return () => watch.disconnect();
  }, []);

  return (
    <div ref={frame} className="porthole" aria-hidden>
      {near && <Sky />}
    </div>
  );
}
