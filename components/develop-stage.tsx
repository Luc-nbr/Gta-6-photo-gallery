"use client";

import { useEffect, useRef, useState } from "react";
import { createDeveloper, type Developer } from "@/lib/develop-gl";
import { LARGE_WIDTH, THUMB_WIDTH, photoUrl } from "@/lib/photo";

export type StageImage = { thumb: string; large: string; alt: string };

/** Een beeld dat zich ontwikkelt zodra het verschijnt of wisselt. */
export function DevelopStage({
  image,
  priority = false,
}: {
  image: StageImage;
  priority?: boolean;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const developer = useRef<Developer | null>(null);
  const [plain, setPlain] = useState(false);
  const shown = useRef("");
  const current = useRef(image);

  function develop(next: StageImage) {
    const element = stage.current;
    if (!developer.current || !element || shown.current === next.large) return;
    shown.current = next.large;
    const small = element.clientWidth * Math.min(window.devicePixelRatio, 2) <= THUMB_WIDTH;
    developer.current.show(photoUrl(small ? next.thumb : next.large)).catch(() => setPlain(true));
  }

  useEffect(() => {
    const element = stage.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let canvas: HTMLCanvasElement | null = null;

    // Pas beginnen als het vlak echt zichtbaar is (op mobiel kan het verborgen zijn).
    const observer = new ResizeObserver(() => {
      if (element.clientWidth === 0) return;
      if (!canvas) {
        canvas = document.createElement("canvas");
        canvas.setAttribute("aria-hidden", "true");
        element.append(canvas);
        developer.current = createDeveloper(canvas);
        if (!developer.current) {
          canvas.remove();
          setPlain(true);
          observer.disconnect();
          return;
        }
        canvas.addEventListener("webglcontextlost", () => {
          canvas?.remove();
          setPlain(true);
        });
        develop(current.current);
      }
      developer.current?.resize();
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      developer.current?.destroy();
      developer.current = null;
      shown.current = "";
      canvas?.remove();
    };
  }, []);

  useEffect(() => {
    current.current = image;
    develop(image);
  }, [image]);

  return (
    <div
      ref={stage}
      className="stage"
      data-plain={plain || undefined}
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse") return;
        const box = event.currentTarget.getBoundingClientRect();
        developer.current?.point(
          (event.clientX - box.left) / box.width,
          (event.clientY - box.top) / box.height,
        );
      }}
      onPointerLeave={() => developer.current?.leave()}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photoUrl(image.thumb)}
        srcSet={`${photoUrl(image.thumb)} ${THUMB_WIDTH}w, ${photoUrl(image.large)} ${LARGE_WIDTH}w`}
        sizes="100vw"
        alt={image.alt}
        fetchPriority={priority ? "high" : undefined}
      />
    </div>
  );
}
