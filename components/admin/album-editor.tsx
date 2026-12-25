"use client";

import { useState, type FormEvent } from "react";
import { createAlbum, deleteAlbum, updateAlbum } from "@/lib/admin-api";
import { albumFonts, DEFAULT_FONT, fontStyle } from "@/lib/fonts";
import { photoUrl } from "@/lib/photo";
import type { Section } from "@/lib/site";
import type { Album } from "@/lib/types";
import { Modal } from "./modal";
import { PhotoPicker } from "./photo-picker";
import { useAction } from "./use-action";

export function AlbumEditor({
  section,
  album,
  onClose,
}: {
  section: Section;
  album?: Album;
  onClose: () => void;
}) {
  const { busy, error, run } = useAction();
  const [title, setTitle] = useState(album?.title ?? "");
  const [font, setFont] = useState(album?.font ?? DEFAULT_FONT);
  const [cover, setCover] = useState<{ id: string | null; path: string | null }>({
    id: album?.cover_photo_id ?? null,
    path: album?.cover_thumb_path ?? null,
  });
  const [newest, setNewest] = useState<string | null>(null);
  const sample = title.trim() || "Albumtitel";

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values = {
      title: title.trim(),
      description: String(form.get("description")).trim(),
      is_featured: form.has("featured"),
      // Alleen meesturen wat verandert, zodat de rest ook zonder de nieuwe kolom werkt.
      ...(font !== (album?.font ?? DEFAULT_FONT) && { font }),
    };
    const done = await run(() =>
      album
        ? updateAlbum(album.id, {
            ...values,
            ...(cover.id !== album.cover_photo_id && { cover_photo_id: cover.id }),
          })
        : createAlbum({ ...values, section }),
    );
    if (done) onClose();
  }

  return (
    <Modal title={album ? "Album bewerken" : "Nieuw album"} onClose={onClose}>
      <form className="album-editor" onSubmit={save}>
        <div className="album-sample" style={fontStyle(font)} aria-hidden>
          <span className="paper">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {cover.path && <img src={photoUrl(cover.path)} alt="" />}
          </span>
          <span className="album-sample-title album-type">{sample}</span>
        </div>

        <div className="form">
          <label>
            Titel
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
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
            <span>Uitlichten op de voorpagina</span>
          </label>
        </div>

        {section === "gta" && (
          <fieldset className="choices">
            <legend>Lettertype</legend>
            <div className="font-choices">
              {albumFonts.map((item) => (
                <label key={item.id} style={fontStyle(item.id)}>
                  <input
                    type="radio"
                    name="font"
                    value={item.id}
                    checked={font === item.id}
                    onChange={() => setFont(item.id)}
                  />
                  <span className="album-type" aria-hidden>
                    {sample}
                  </span>
                  <small>{item.name}</small>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {album && album.photo_count > 0 && (
          <fieldset className="choices">
            <legend>Omslag</legend>
            <label className="check">
              <input
                type="radio"
                name="cover"
                checked={cover.id === null}
                onChange={() => setCover({ id: null, path: newest ?? album.cover_thumb_path })}
              />
              <span>Altijd de nieuwste foto</span>
            </label>
            <PhotoPicker
              type="radio"
              name="cover"
              albumId={album.id}
              isChosen={(photo) => photo.id === cover.id}
              onPick={(photo) => setCover({ id: photo.id, path: photo.thumb_path })}
              onNewest={setNewest}
            />
          </fieldset>
        )}

        <div className="album-editor-foot">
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
        </div>
      </form>
    </Modal>
  );
}
