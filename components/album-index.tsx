"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { countLabel } from "@/lib/photo";
import type { Album } from "@/lib/types";
import { DevelopStage } from "./develop-stage";

/** Een inhoudsopgave: wijs een album aan en de omslag ontwikkelt zich ernaast. */
export function AlbumIndex({ albums }: { albums: Album[] }) {
  const [active, setActive] = useState(0);
  const album = albums[active] ?? albums[0];
  const image = useMemo(
    () => ({ thumb: album.cover_thumb_path ?? "", large: album.cover_large_path ?? "", alt: "" }),
    [album.cover_thumb_path, album.cover_large_path],
  );
  return (
    <div className="album-index">
      <ul>
        {albums.map((item, index) => (
          <li key={item.id} data-active={index === active || undefined}>
            <Link
              href={`/albums/${item.slug}`}
              onPointerEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
            >
              <span className="index-title">{item.title}</span>
              <span className="index-count">{countLabel(item.photo_count)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="index-print gilt">
        <DevelopStage image={image} />
      </div>
    </div>
  );
}
