"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { createAlbum, deleteAlbum, updateAlbum } from "@/lib/admin-api";
import { countLabel, photoUrl } from "@/lib/photo";
import type { Album } from "@/lib/types";
import { Modal } from "./modal";
import { useAction } from "./use-action";

export function AlbumManager({ albums }: { albums: Album[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const { busy, error, run } = useAction();
  const current = albums.find((album) => album.id === editing);

  function move(index: number, step: number) {
    const order = [...albums];
    const [album] = order.splice(index, 1);
    order.splice(index + step, 0, album);
    run(() =>
      Promise.all(
        order.flatMap((item, position) =>
          // Vanaf 1, zodat een nieuw album (0) bovenaan verschijnt.
          item.sort_order === position + 1
            ? []
            : [updateAlbum(item.id, { sort_order: position + 1 })],
        ),
      ),
    );
  }

  return (
    <>
      <div className="admin-head">
        <h1>Albums</h1>
        <button type="button" className="button" onClick={() => setEditing("new")}>
          Nieuw album
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {albums.length === 0 && (
        <p className="lead">Maak je eerste album, bijvoorbeeld voor een stad of een personage.</p>
      )}
      <ul className="rows">
        {albums.map((album, index) => (
          <li key={album.id}>
            {album.cover_thumb_path ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl(album.cover_thumb_path)} alt="" loading="lazy" />
            ) : (
              <span className="row-empty" />
            )}
            <div className="row-text">
              <strong>{album.title}</strong>
              <Link href={`/admin?album=${album.id}`}>{countLabel(album.photo_count)}</Link>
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
                onClick={() => move(index, -1)}
                aria-label={`${album.title} omhoog`}
              >
                Omhoog
              </button>
              <button
                type="button"
                className="text-button"
                disabled={busy || index === albums.length - 1}
                onClick={() => move(index, 1)}
                aria-label={`${album.title} omlaag`}
              >
                Omlaag
              </button>
              <button type="button" className="text-button" onClick={() => setEditing(album.id)}>
                Bewerken
              </button>
            </div>
          </li>
        ))}
      </ul>
      {(current || editing === "new") && (
        <AlbumEditor key={editing} album={current} onClose={() => setEditing(null)} />
      )}
    </>
  );
}

function AlbumEditor({ album, onClose }: { album?: Album; onClose: () => void }) {
  const { busy, error, run } = useAction();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values = {
      title: String(form.get("title")).trim(),
      description: String(form.get("description")).trim(),
      is_featured: form.has("featured"),
    };
    if (await run(() => (album ? updateAlbum(album.id, values) : createAlbum(values)))) onClose();
  }

  return (
    <Modal title={album ? "Album bewerken" : "Nieuw album"} onClose={onClose}>
      <form className="form" onSubmit={save}>
        <label>
          Titel
          <input
            name="title"
            defaultValue={album?.title}
            maxLength={120}
            pattern=".*\S.*"
            required
          />
        </label>
        <label>
          Beschrijving
          <textarea name="description" defaultValue={album?.description} rows={3} />
        </label>
        <label className="check">
          <input type="checkbox" name="featured" defaultChecked={album?.is_featured} />
          <span>Uitlichten op de homepage</span>
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button type="submit" className="button" disabled={busy}>
            {busy ? "Opslaan…" : "Opslaan"}
          </button>
          {album && (
            <button
              type="button"
              className="text-button danger"
              disabled={busy}
              onClick={async () => {
                if (!window.confirm("Album verwijderen? De foto’s zelf blijven bewaard.")) return;
                if (await run(() => deleteAlbum(album.id))) onClose();
              }}
            >
              Album verwijderen
            </button>
          )}
        </div>
      </form>
    </Modal>
  );
}
