"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { fontStyle } from "@/lib/fonts";
import { albumPath, photoUrl } from "@/lib/photo";
import { chance } from "@/lib/playful";
import type { Album } from "@/lib/types";

/** Albums als stapeltjes foto's: wijs er een aan en hij waaiert uit in je hand. */
export function AlbumPiles({ albums }: { albums: Album[] }) {
  return (
    <ul className="piles">
      {albums.map((album) => {
        const cover = album.cover_thumb_path;
        const paths = [cover, ...(album.previews ?? []).filter((path) => path !== cover)]
          .filter((path): path is string => Boolean(path))
          .slice(0, 5);
        return (
          <li key={album.id}>
            <Link
              href={albumPath(album)}
              className="pile"
              onPointerMove={(event) => {
                if (event.pointerType !== "mouse") return;
                const box = event.currentTarget.getBoundingClientRect();
                const lean = ((event.clientX - box.left) / box.width - 0.5) * 2;
                event.currentTarget.style.setProperty("--lean", lean.toFixed(3));
              }}
              onPointerLeave={(event) => event.currentTarget.style.removeProperty("--lean")}
            >
              <span className="pile-photos">
                {paths.map((path, index) => (
                  <span
                    key={path}
                    className="paper"
                    style={
                      {
                        // De omslag ligt bovenop; de rest waaiert om en om links en rechts uit.
                        "--place": index === 0 ? 0 : Math.ceil(index / 2) * (index % 2 ? 1 : -1),
                        "--rest": `${chance(path, 2) * (index === 0 ? 2.5 : 7)}deg`,
                        zIndex: paths.length - index,
                      } as CSSProperties
                    }
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photoUrl(path)} alt="" loading="lazy" />
                  </span>
                ))}
                <span className="seal">
                  {album.photo_count}
                  <span className="sr-only"> {album.photo_count === 1 ? "foto" : "foto’s"}</span>
                </span>
              </span>
              <span className="pile-title album-type" style={fontStyle(album.font)}>
                {album.title}
              </span>
              {album.description && <span className="pile-text">{album.description}</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
