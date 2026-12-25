"use client";

import Link from "next/link";
import { useState } from "react";
import { updateAlbum } from "@/lib/admin-api";
import { fontStyle } from "@/lib/fonts";
import { countLabel, photoUrl } from "@/lib/photo";
import type { Section } from "@/lib/site";
import type { Album } from "@/lib/types";
import { AlbumEditor } from "./album-editor";
import { SortableRows } from "./album-order";
import { SectionTabs } from "./section-tabs";
import { useAction } from "./use-action";

export function AlbumManager({ section, albums: saved }: { section: Section; albums: Album[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  // De nieuwe volgorde meteen tonen, tot de server hem bevestigt.
  const [draft, setDraft] = useState<{ base: Album[]; order: Album[] } | null>(null);
  const { busy, error, run } = useAction();
  const albums = draft?.base === saved ? draft.order : saved;
  const current = saved.find((album) => album.id === editing);

  async function move(from: number, to: number) {
    const order = [...albums];
    const [album] = order.splice(from, 1);
    order.splice(to, 0, album);
    setDraft({ base: saved, order });
    const done = await run(() =>
      Promise.all(
        order.flatMap((item, position) =>
          // Vanaf 1, zodat een nieuw album (0) bovenaan verschijnt.
          item.sort_order === position + 1
            ? []
            : [updateAlbum(item.id, { sort_order: position + 1 })],
        ),
      ),
    );
    if (!done) setDraft(null);
  }

  return (
    <>
      <div className="admin-head">
        <h1>Albums</h1>
        <button type="button" className="button" onClick={() => setEditing("new")}>
          Nieuw album
        </button>
      </div>
      <SectionTabs path="/admin/albums" current={section} />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <p className="lead">
        {albums.length === 0
          ? "Maak je eerste album. Een handvol sterke foto’s is genoeg."
          : "Sleep de albums op volgorde. Zo staan ze ook op de site."}
      </p>
      <SortableRows items={albums} disabled={busy} onMove={move}>
        {(album, index) => (
          <>
            {album.cover_thumb_path ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl(album.cover_thumb_path)} alt="" loading="lazy" />
            ) : (
              <span className="row-empty" />
            )}
            <div className="row-text">
              <strong className="album-type" style={fontStyle(album.font)}>
                {album.title}
              </strong>
              <Link href={`/admin?deel=${section}&album=${album.id}`}>
                {countLabel(album.photo_count)}
              </Link>
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={album.is_featured}
                disabled={busy}
                onChange={(event) => {
                  const is_featured = event.target.checked;
                  run(() => updateAlbum(album.id, { is_featured }));
                }}
              />
              <span>Uitgelicht</span>
            </label>
            <div className="row-actions">
              <button
                type="button"
                className="text-button"
                disabled={busy || index === 0}
                onClick={() => move(index, index - 1)}
                aria-label={`${album.title} omhoog`}
              >
                Omhoog
              </button>
              <button
                type="button"
                className="text-button"
                disabled={busy || index === albums.length - 1}
                onClick={() => move(index, index + 1)}
                aria-label={`${album.title} omlaag`}
              >
                Omlaag
              </button>
              <Link
                href={`/admin/albums/${album.id}/verhaal`}
                aria-label={`Verhaal van ${album.title}`}
              >
                Verhaal
              </Link>
              <button
                type="button"
                className="text-button"
                onClick={() => setEditing(album.id)}
                aria-label={`${album.title} bewerken`}
              >
                Bewerken
              </button>
            </div>
          </>
        )}
      </SortableRows>
      {(current || editing === "new") && (
        <AlbumEditor
          key={editing}
          section={section}
          album={current}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
