"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Scene } from "@/components/looks/scene";
import { Sign } from "@/components/looks/sign";
import type { Trip } from "@/lib/atlas/trips";
import { getLook, lookVars } from "@/lib/looks";
import { countLabel } from "@/lib/photo";

/** Een uitklapboek bij een speld: het decor klapt omhoog, de afdruk ligt ervoor. */
export function TripCard({
  trip,
  others,
  onOther,
  onClose,
}: {
  trip: Trip;
  /** Andere albums op dezelfde plek. */
  others: Trip[];
  onOther: (slug: string) => void;
  onClose: () => void;
}) {
  const look = getLook(trip.look);
  const card = useRef<HTMLElement>(null);

  // Het kaartje klapt open naar de kant waar plek is.
  useEffect(() => {
    const element = card.current!;
    const frame = element.closest(".atlas")!.getBoundingClientRect();
    const pin = element.parentElement!.getBoundingClientRect();
    if (pin.left + 30 + element.offsetWidth > frame.right - 8) element.dataset.flip = "";
  }, []);

  return (
    <article
      ref={card}
      className="trip look"
      data-off-map
      style={look ? lookVars(look) : undefined}
      aria-label={trip.title}
    >
      {look && (
        <div className="trip-scene">
          <Scene look={look} />
        </div>
      )}
      <div className="trip-page">
        <Link href={trip.href} className="trip-photo" tabIndex={-1} aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={trip.cover} alt="" />
        </Link>
        {look ? <Sign look={look} title={trip.title} as="h2" /> : <h2>{trip.title}</h2>}
        <p>
          {[trip.place, trip.country].filter(Boolean).join(", ")}
          {trip.when && <span>{trip.when}</span>}
        </p>
        <Link href={trip.href} className="torn-button">
          Bekijk {countLabel(trip.count)}
        </Link>
        {others.length > 0 && (
          <p className="trip-others">
            Hier ook:{" "}
            {others.map((other) => (
              <button
                key={other.slug}
                type="button"
                className="pencil-link"
                onClick={() => onOther(other.slug)}
              >
                {other.title}
              </button>
            ))}
          </p>
        )}
      </div>
      <button type="button" className="trip-close" aria-label="Sluiten" onClick={onClose}>
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M5 5l14 14M19 5L5 19" />
        </svg>
      </button>
    </article>
  );
}
