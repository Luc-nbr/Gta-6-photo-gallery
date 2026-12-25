"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { photoAlt, photoUrl } from "@/lib/photo";
import type { Photo } from "@/lib/types";
import { DevelopStage } from "./develop-stage";

/** De foto van de dag als ingelijste afdruk, daarna wisselend met je favorieten. */
export function Hero({ photos, day }: { photos: Photo[]; day: string }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const photo = photos[index];
  const image = useMemo(
    () => ({ thumb: photo.thumb_path, large: photo.large_path, alt: photoAlt(photo) }),
    [photo],
  );
  const kind = index === 0 ? "Foto van de dag" : "Favoriet";
  const title = photo.title || photo.location;

  return (
    <section className="hero" aria-label="Uitgelichte foto’s">
      <Link href={`/foto/${photo.id}`} className="hero-print gilt">
        <DevelopStage image={image} priority />
      </Link>
      <div className="hero-label">
        <h1 key={photo.id}>
          <span className="hero-kind">
            {[title && kind, index === 0 && day].filter(Boolean).join(", ")}
          </span>
          <span className="hero-title">
            <span>{title || kind}</span>
          </span>
        </h1>
        {photos.length > 1 && (
          <div className="strip">
            {photos.map((item, position) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Toon ${photoAlt(item)}`}
                aria-current={position === index}
                onClick={() => {
                  setIndex(position);
                  setPlaying(false);
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoUrl(item.thumb_path)} alt="" />
                {position === index && (
                  // De balk is meteen de klok: is hij vol, dan volgt de volgende foto.
                  <span
                    className="strip-time"
                    style={{ animationPlayState: playing ? "running" : "paused" }}
                    onAnimationEnd={() => setIndex((position + 1) % photos.length)}
                  />
                )}
              </button>
            ))}
            <button
              type="button"
              className="strip-play"
              onClick={() => setPlaying(!playing)}
              aria-label={playing ? "Pauzeer het wisselen" : "Laat de foto’s wisselen"}
            >
              <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden>
                {playing ? <path d="M7 5h3v14H7zM14 5h3v14h-3z" /> : <path d="M8 5l11 7-11 7z" />}
              </svg>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
