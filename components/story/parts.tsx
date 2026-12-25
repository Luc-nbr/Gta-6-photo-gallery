"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { photoUrl } from "@/lib/photo";
import { prefersCalm } from "@/lib/playful";
import type { Scene, Story, StoryPhoto } from "@/lib/story";

export type StageProps = { story: Story; index: number };

export function Pic({ photo, small = false }: { photo: StoryPhoto; small?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={photoUrl(small ? photo.thumb_path : photo.large_path)}
      alt=""
      draggable={false}
      style={{ backgroundColor: photo.color }}
    />
  );
}

export const ratio = (photo: StoryPhoto) =>
  ({ "--ratio": Math.min(2.4, Math.max(0.6, photo.width / photo.height)) }) as CSSProperties;

/** De vorige, huidige en volgende scène; CSS regelt met data-pos hoe ze wisselen. */
export function Near({
  story,
  index,
  className,
  children,
}: StageProps & { className: string; children: (scene: Scene, i: number) => ReactNode }) {
  return story.scenes.map((scene, i) =>
    Math.abs(i - index) > 1 ? null : (
      <div
        key={scene.photo.id}
        className={className}
        data-pos={i < index ? "before" : i > index ? "after" : "now"}
        style={ratio(scene.photo)}
      >
        {children(scene, i)}
      </div>
    ),
  );
}

/** Tekst die letter voor letter verschijnt; de ruimte staat meteen vast. */
export function Typed({ text, speed = 24 }: { text: string; speed?: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const calm = prefersCalm();
    const started = performance.now();
    const timer = setInterval(() => {
      const next = calm ? text.length : Math.floor((performance.now() - started) / speed);
      setShown(next);
      if (next >= text.length) clearInterval(timer);
    }, 30);
    return () => clearInterval(timer);
  }, [text, speed]);
  return (
    <>
      {text.slice(0, shown)}
      <span className="untyped">{text.slice(shown)}</span>
    </>
  );
}

export function useSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(() =>
      setSize({ w: element.clientWidth, h: element.clientHeight }),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, size] as const;
}

export function useClock(withSeconds: boolean) {
  const [now, setNow] = useState("");
  useEffect(() => {
    const show = () =>
      setNow(
        new Date().toLocaleTimeString("nl-NL", {
          hour: "2-digit",
          minute: "2-digit",
          second: withSeconds ? "2-digit" : undefined,
        }),
      );
    show();
    const timer = setInterval(show, 1000);
    return () => clearInterval(timer);
  }, [withSeconds]);
  return now;
}
