"use client";

import { useState, type ReactNode } from "react";
import type { Photo } from "@/lib/types";
import { BlankStack, PrintStack } from "./print-stack";
import { Wordmark } from "./wordmark";

/** De naam en de stapel horen bij elkaar: het woord "beeld" toont steeds de bovenste foto. */
export function Hero({ photos, children }: { photos: Photo[]; children: ReactNode }) {
  const [top, setTop] = useState(0);
  return (
    <section className="hero wrap">
      <div className="hero-text">
        <h1>
          <Wordmark photo={photos[top]} />
        </h1>
        {children}
      </div>
      {photos.length > 0 ? (
        <PrintStack
          photos={photos}
          top={top}
          onNext={() => setTop((current) => (current + 1) % photos.length)}
        />
      ) : (
        <BlankStack />
      )}
    </section>
  );
}
