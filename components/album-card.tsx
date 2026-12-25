"use client";

import Link from "next/link";
import { useState } from "react";
import { LARGE_WIDTH, THUMB_WIDTH, countLabel, photoUrl } from "@/lib/photo";
import type { Album } from "@/lib/types";

/** Beweeg de muis over de omslag om door het album te bladeren. */
export function AlbumCard({ album, sizes }: { album: Album; sizes: string }) {
  const previews = album.previews ?? [];
  const [touched, setTouched] = useState(false);
  const [page, setPage] = useState(-1);

  return (
    <Link
      href={`/albums/${album.slug}`}
      className="album-card"
      onPointerEnter={(event) => event.pointerType === "mouse" && setTouched(true)}
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse" || previews.length < 2) return;
        const box = event.currentTarget.getBoundingClientRect();
        const position = Math.floor(((event.clientX - box.left) / box.width) * previews.length);
        setPage(Math.min(previews.length - 1, Math.max(0, position)));
      }}
      onPointerLeave={() => setPage(-1)}
    >
      <span className="album-cover gilt" data-focus>
        <span className="album-images">
          {album.cover_thumb_path && album.cover_large_path && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoUrl(album.cover_thumb_path)}
              srcSet={`${photoUrl(album.cover_thumb_path)} ${THUMB_WIDTH}w, ${photoUrl(album.cover_large_path)} ${LARGE_WIDTH}w`}
              sizes={sizes}
              alt=""
              loading="lazy"
            />
          )}
          {touched &&
            previews.map((path, index) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={path}
                className="preview"
                data-on={index === page || undefined}
                src={photoUrl(path)}
                alt=""
              />
            ))}
          {previews.length > 1 && (
            <span className="preview-ticks">
              {previews.map((path, index) => (
                <i key={path} data-on={index === page || undefined} />
              ))}
            </span>
          )}
        </span>
      </span>
      <span className="album-label">
        <span className="album-title">{album.title}</span>
        <span className="album-count">{countLabel(album.photo_count)}</span>
      </span>
    </Link>
  );
}
