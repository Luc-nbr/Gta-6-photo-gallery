"use client";

import { unplanDailyPhoto } from "@/lib/admin-api";
import { formatDay } from "@/lib/dates";
import { photoUrl } from "@/lib/photo";
import type { DailyPhoto } from "@/lib/types";
import { useAction } from "./use-action";

export function DailyList({ planned }: { planned: DailyPhoto[] }) {
  const { busy, error, run } = useAction();
  return (
    <>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <ul className="rows">
        {planned.map(({ day, photo }) => (
          <li key={day}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl(photo.thumb_path)} alt="" loading="lazy" />
            <div className="row-text">
              <strong>{formatDay(day, { weekday: "long", day: "numeric", month: "long" })}</strong>
              <span>{photo.title || "Zonder titel"}</span>
            </div>
            <button
              type="button"
              className="text-button"
              disabled={busy}
              onClick={() => run(() => unplanDailyPhoto(day))}
            >
              Uit planning halen
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
