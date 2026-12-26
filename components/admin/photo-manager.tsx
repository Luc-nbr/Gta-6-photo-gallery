"use client";

import { useState, type FormEvent } from "react";
import {
  planDailyPhoto,
  restoreTrash,
  trashPhotos,
  updateAlbum,
  updatePhotos,
} from "@/lib/admin-api";
import { countLabel, photoAlt, photoPath, photoUrl } from "@/lib/photo";
import { statusOf } from "@/lib/status";
import { toast } from "@/lib/toast";
import type { Album, Photo } from "@/lib/types";
import { Modal } from "./modal";
import { SiteLink } from "./site-link";
import { StatusBadge } from "./status-badge";
import { StatusField } from "./status-field";
import { useAction } from "./use-action";

export function PhotoManager({
  photos,
  albums,
  today,
  opened,
}: {
  photos: Photo[];
  albums: Album[];
  today: string;
  /** De foto die meteen open moet staan. */
  opened?: string;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<string | null>(opened ?? null);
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

  async function bulk(action: () => Promise<unknown>, done?: string) {
    if (await run(action, done)) setSelected(new Set());
  }

  return (
    <>
      {photos.length > 1 && chosen.length < photos.length && (
        <button
          type="button"
          className="text-button"
          onClick={() => setSelected(new Set(photos.map(({ id }) => id)))}
        >
          Alles op deze pagina selecteren
        </button>
      )}
      <ul className="manage-grid">
        {photos.map((photo) => (
          <li key={photo.id} data-selected={selected.has(photo.id) || undefined}>
            <button type="button" className="manage-photo" onClick={() => setEditing(photo.id)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photoUrl(photo.thumb_path)}
                alt={`Bewerk: ${photoAlt(photo)}`}
                loading="lazy"
              />
            </button>
            <label className="check">
              <input
                type="checkbox"
                checked={selected.has(photo.id)}
                onChange={() => toggle(photo.id)}
              />
              <span className="manage-title" data-empty={!photo.title || undefined}>
                {photo.title || "Zonder titel"}
              </span>
            </label>
            <span className="badges">
              <StatusBadge published={photo.published_at} />
              {photo.is_featured && <span className="badge">Favoriet</span>}
            </span>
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
                onClick={() => {
                  // Wat al online staat houdt zijn eigen datum.
                  const offline = chosen.filter(
                    (photo) => statusOf(photo.published_at) !== "online",
                  );
                  bulk(
                    () =>
                      updatePhotos(
                        offline.map(({ id }) => id),
                        { published_at: new Date().toISOString() },
                      ),
                    `${countLabel(chosen.length)} online.`,
                  );
                }}
              >
                Zet online
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  bulk(
                    () => updatePhotos(ids, { published_at: null }),
                    `${countLabel(chosen.length)} van de site gehaald.`,
                  )
                }
              >
                Maak concept
              </button>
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
              <button type="button" disabled={busy} onClick={() => bulk(() => toTrash(ids))}>
                Naar prullenbak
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
          next={photos[photos.indexOf(current) + 1]?.id}
          onNext={setEditing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

async function toTrash(ids: string[]) {
  const kept = await trashPhotos(ids);
  toast({
    message: `${countLabel(ids.length)} naar de prullenbak.`,
    undo: () => restoreTrash(kept),
  });
}

function PhotoEditor({
  photo,
  albums,
  today,
  next,
  onNext,
  onClose,
}: {
  photo: Photo;
  albums: Album[];
  today: string;
  next?: string;
  onNext: (id: string) => void;
  onClose: () => void;
}) {
  const { busy, error, run } = useAction();
  const [dirty, setDirty] = useState(false);
  const [published, setPublished] = useState(photo.published_at);
  const album = albums.find((item) => item.id === photo.album_id);
  const isCover = album?.cover_photo_id === photo.id;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const goOn =
      ((event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.name === "next";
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
        // Alleen meesturen wat verandert, zodat de rest ook zonder de nieuwe kolom werkt.
        ...(published !== photo.published_at && { published_at: published }),
      });
      if (album && isCover && (!form.has("cover") || albumId !== album.id)) {
        await updateAlbum(album.id, { cover_photo_id: null });
      }
      if (albumId && form.has("cover") && !(isCover && albumId === album?.id)) {
        await updateAlbum(albumId, { cover_photo_id: photo.id });
      }
      if (day) await planDailyPhoto(day, photo.id);
    }, "Opgeslagen.");
    if (!saved) return;
    if (goOn && next) onNext(next);
    else onClose();
  }

  return (
    <Modal title="Foto bewerken" dirty={dirty} onClose={onClose}>
      <form className="form editor" onSubmit={save} onChange={() => setDirty(true)}>
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoUrl(photo.thumb_path)} alt="" width={photo.width} height={photo.height} />
          <figcaption>
            {photo.width} × {photo.height} pixels
            {statusOf(photo.published_at) === "online" && <SiteLink path={photoPath(photo)} />}
          </figcaption>
        </figure>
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
          <StatusField
            value={published}
            onChange={(value) => {
              setPublished(value);
              setDirty(true);
            }}
          />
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
                  flightsim: "Op de bagageband op de voorpagina",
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
            {next && (
              <button type="submit" name="next" className="button quiet" disabled={busy}>
                Opslaan en volgende
              </button>
            )}
            <button
              type="button"
              className="text-button danger"
              disabled={busy}
              onClick={async () => {
                if (await run(() => toTrash([photo.id]))) onClose();
              }}
            >
              Naar prullenbak
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
