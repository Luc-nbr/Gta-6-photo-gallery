"use client";

import { useState, type FormEvent } from "react";
import { deletePhotos, planDailyPhoto, updateAlbum, updatePhotos } from "@/lib/admin-api";
import { countLabel, photoAlt, photoUrl } from "@/lib/photo";
import type { Album, Photo } from "@/lib/types";
import { Modal } from "./modal";
import { useAction } from "./use-action";

export function PhotoManager({
  photos,
  albums,
  today,
}: {
  photos: Photo[];
  albums: Album[];
  today: string;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<string | null>(null);
  const { busy, error, run } = useAction();

  // Alleen wat nu op de pagina staat telt mee, ook na verversen.
  const chosen = photos.filter((photo) => selected.has(photo.id));
  const ids = chosen.map((photo) => photo.id);
  const current = photos.find((photo) => photo.id === editing);

  function toggle(id: string) {
    setSelected((previous) => {
      const next = new Set(previous);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  async function bulk(action: () => Promise<unknown>) {
    if (await run(action)) setSelected(new Set());
  }

  return (
    <>
      <ul className="manage-grid">
        {photos.map((photo) => (
          <li key={photo.id} data-selected={selected.has(photo.id) || undefined}>
            <button type="button" className="manage-photo" onClick={() => setEditing(photo.id)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photoUrl(photo.thumb_path)}
                alt={`Bewerk: ${photoAlt(photo)}`}
                loading="lazy"
                style={{ backgroundColor: photo.color }}
              />
            </button>
            <label className="check">
              <input
                type="checkbox"
                checked={selected.has(photo.id)}
                onChange={() => toggle(photo.id)}
              />
              <span className="manage-title">{photo.title || "Zonder titel"}</span>
            </label>
            {photo.is_featured && <span className="badge">Favoriet</span>}
          </li>
        ))}
      </ul>

      {(chosen.length > 0 || error) && (
        <div className="bulk-bar" role="region" aria-label="Selectie bewerken">
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          {chosen.length > 0 && (
            <>
              <strong>{countLabel(chosen.length)} gekozen</strong>
              <select
                aria-label="Verplaats naar album"
                value=""
                disabled={busy}
                onChange={(event) => {
                  const album = event.target.value;
                  bulk(() => updatePhotos(ids, { album_id: album === "none" ? null : album }));
                }}
              >
                <option value="" disabled>
                  Verplaats naar…
                </option>
                <option value="none">Geen album</option>
                {albums.map((album) => (
                  <option key={album.id} value={album.id}>
                    {album.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={busy}
                onClick={() => bulk(() => updatePhotos(ids, { is_featured: true }))}
              >
                Maak favoriet
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => bulk(() => updatePhotos(ids, { is_featured: false }))}
              >
                Geen favoriet
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (window.confirm(`${countLabel(chosen.length)} definitief verwijderen?`)) {
                    bulk(() => deletePhotos(chosen));
                  }
                }}
              >
                Verwijderen
              </button>
              <button type="button" onClick={() => setSelected(new Set())}>
                Wis selectie
              </button>
            </>
          )}
        </div>
      )}

      {current && (
        <PhotoEditor
          key={current.id}
          photo={current}
          albums={albums}
          today={today}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function PhotoEditor({
  photo,
  albums,
  today,
  onClose,
}: {
  photo: Photo;
  albums: Album[];
  today: string;
  onClose: () => void;
}) {
  const { busy, error, run } = useAction();
  const album = albums.find((item) => item.id === photo.album_id);
  const isCover = album?.cover_photo_id === photo.id;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const albumId = text("album") || null;
    const day = text("day");
    const saved = await run(async () => {
      await updatePhotos([photo.id], {
        title: text("title"),
        location: text("location"),
        caption: text("caption"),
        album_id: albumId,
        is_featured: form.has("featured"),
      });
      if (album && isCover && (!form.has("cover") || albumId !== album.id)) {
        await updateAlbum(album.id, { cover_photo_id: null });
      }
      if (albumId && form.has("cover") && !(isCover && albumId === album?.id)) {
        await updateAlbum(albumId, { cover_photo_id: photo.id });
      }
      if (day) await planDailyPhoto(day, photo.id);
    });
    if (saved) onClose();
  }

  return (
    <Modal title="Foto bewerken" onClose={onClose}>
      <form className="form editor" onSubmit={save}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photoUrl(photo.thumb_path)} alt="" width={photo.width} height={photo.height} />
        <div className="form">
          <label>
            Titel
            <input name="title" defaultValue={photo.title} maxLength={120} />
          </label>
          <label>
            Locatie
            <input
              name="location"
              defaultValue={photo.location}
              maxLength={120}
              placeholder={photo.section === "gta" ? "Vice City" : undefined}
            />
          </label>
          <label>
            Bijschrift
            <textarea name="caption" defaultValue={photo.caption} rows={3} />
          </label>
          <label>
            Album
            <select name="album" defaultValue={photo.album_id ?? ""}>
              <option value="">Geen album</option>
              {albums.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </label>
          <label className="check">
            <input type="checkbox" name="cover" defaultChecked={isCover} />
            <span>Omslag van het album</span>
          </label>
          <label className="check">
            <input type="checkbox" name="featured" defaultChecked={photo.is_featured} />
            <span>
              {
                {
                  gta: "Favoriet op de voorpagina",
                  flightsim: "Achter een raampje op de voorpagina",
                  portfolio: "Op de stapel op de voorpagina",
                }[photo.section]
              }
            </span>
          </label>
          {photo.section === "gta" && (
            <label>
              Foto van de dag op
              <input name="day" type="date" min={today} />
            </label>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="form-actions">
            <button type="submit" className="button" disabled={busy}>
              {busy ? "Opslaan…" : "Opslaan"}
            </button>
            <button
              type="button"
              className="text-button danger"
              disabled={busy}
              onClick={async () => {
                if (!window.confirm("Deze foto definitief verwijderen?")) return;
                if (await run(() => deletePhotos([photo]))) onClose();
              }}
            >
              Foto verwijderen
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
