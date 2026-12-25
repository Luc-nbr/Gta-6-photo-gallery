"use client";

import { useEffect, useState } from "react";
import { getPickPhotos, PICK_PAGE, type PickPhoto } from "@/lib/admin-api";
import { photoUrl } from "@/lib/photo";

/** Miniaturen om een of meer foto's uit te kiezen, met "Meer foto's" eronder. */
export function PhotoPicker({
  type,
  name,
  albumId,
  isChosen,
  onPick,
  onNewest,
}: {
  type: "radio" | "checkbox";
  name: string;
  albumId?: string;
  isChosen: (photo: PickPhoto) => boolean;
  onPick: (photo: PickPhoto) => void;
  onNewest?: (path: string | null) => void;
}) {
  const [photos, setPhotos] = useState<PickPhoto[]>([]);
  const [status, setStatus] = useState<"loading" | "more" | "done">("loading");
  const [error, setError] = useState<string | null>(null);

  function show(all: PickPhoto[], page: PickPhoto[]) {
    setPhotos(all);
    setStatus(page.length < PICK_PAGE ? "done" : "more");
  }
  function fail(cause: unknown) {
    setError(cause instanceof Error ? cause.message : "De foto’s laden niet.");
    setStatus("more");
  }

  useEffect(() => {
    let active = true;
    getPickPhotos(albumId, 0).then(
      (page) => {
        if (!active) return;
        show(page, page);
        onNewest?.(page[0]?.thumb_path ?? null);
      },
      (cause) => active && fail(cause),
    );
    return () => {
      active = false;
    };
  }, [albumId, onNewest]);

  async function more() {
    setStatus("loading");
    setError(null);
    try {
      const page = await getPickPhotos(albumId, photos.length);
      show([...photos, ...page], page);
    } catch (cause) {
      fail(cause);
    }
  }

  return (
    <>
      <div className="cover-choices">
        {photos.map((photo, index) => (
          <label key={photo.id}>
            <input
              type={type}
              name={name}
              checked={isChosen(photo)}
              onChange={() => onPick(photo)}
              aria-label={photo.title || `Foto ${index + 1}`}
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl(photo.thumb_path)} alt="" loading="lazy" />
          </label>
        ))}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {status !== "done" && (
        <button
          type="button"
          className="text-button"
          disabled={status === "loading"}
          onClick={more}
        >
          {status === "loading" ? "Foto’s laden…" : "Meer foto’s"}
        </button>
      )}
    </>
  );
}
