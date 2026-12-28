"use client";

import { useState, type FormEvent } from "react";
import { createAlbum, restoreTrash, trashAlbum, updateAlbum } from "@/lib/admin-api";
import { Band } from "@/components/looks/band";
import { albumFonts, DEFAULT_FONT, fontStyle } from "@/lib/fonts";
import { getLook } from "@/lib/looks";
import { tellMoves } from "@/lib/looks/moves";
import { photoUrl } from "@/lib/photo";
import type { Section } from "@/lib/site";
import { toast } from "@/lib/toast";
import type { Album } from "@/lib/types";
import { LookPicker } from "./look-picker";
import { Modal } from "./modal";
import { PlaceField, type PlaceValues } from "./place-field";
import { PhotoPicker } from "./photo-picker";
import { StatusField } from "./status-field";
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
  const [look, setLook] = useState(album?.look ?? null);
  const [cover, setCover] = useState<{ id: string | null; path: string | null }>({
    id: album?.cover_photo_id ?? null,
    path: album?.cover_thumb_path ?? null,
  });
  const [spot, setSpot] = useState<PlaceValues>({
    place: album?.place ?? null,
    lat: album?.lat ?? null,
    lng: album?.lng ?? null,
    visited_on: album?.visited_on ?? null,
    on_map: album?.on_map ?? true,
  });
  const [published, setPublished] = useState(album?.published_at);
  const [dirty, setDirty] = useState(false);
  const [newest, setNewest] = useState<string | null>(null);
  const chosen = getLook(look);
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
      ...(look !== (album?.look ?? null) && { look }),
      ...changedSpot(spot, album),
      ...(published !== album?.published_at && { published_at: published }),
    };
    const done = await run(
      () =>
        album
          ? updateAlbum(album.id, {
              ...values,
              ...(cover.id !== album.cover_photo_id && { cover_photo_id: cover.id }),
            })
          : createAlbum({ ...values, section }),
      "Opgeslagen.",
    );
    if (done) onClose();
  }

  return (
    <Modal title={album ? "Album bewerken" : "Nieuw album"} dirty={dirty} onClose={onClose}>
      <form className="album-editor" onSubmit={save} onChange={() => setDirty(true)}>
        {chosen ? (
          <div className="look-sample">
            <div aria-hidden>
              <Band key={chosen.id} look={chosen} title={sample} small />
            </div>
            <p className="hint">{tellMoves(chosen.moves)}</p>
          </div>
        ) : (
          <div
            className="album-sample"
            style={section === "gta" ? fontStyle(font) : undefined}
            aria-hidden
          >
            <span className="paper">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {cover.path && <img src={photoUrl(cover.path)} alt="" />}
            </span>
            <span className="album-sample-title album-type">{sample}</span>
          </div>
        )}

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
          <StatusField
            value={published}
            onChange={(value) => {
              setPublished(value);
              setDirty(true);
            }}
          />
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

        {section === "portfolio" && (
          <LookPicker
            value={look}
            onPick={(id) => {
              setLook(id);
              setDirty(true);
            }}
          />
        )}

        {section === "portfolio" && (
          <PlaceField
            value={spot}
            look={look}
            onChange={(value) => {
              setSpot(value);
              setDirty(true);
            }}
          />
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
                  const done = await run(async () => {
                    const kept = await trashAlbum(album.id);
                    toast({
                      message: `${album.title} ligt in de prullenbak. De foto’s staan er nog.`,
                      undo: () => restoreTrash(kept),
                    });
                  });
                  if (done) onClose();
                }}
              >
                Naar prullenbak
              </button>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
}

/** Alleen wat er aan de plek veranderde; de naam hoort bij een zelf gekozen plek. */
function changedSpot(spot: PlaceValues, album: Album | undefined): Partial<PlaceValues> {
  const next = { ...spot, place: spot.lat == null ? null : spot.place?.trim() || null };
  const before = { on_map: true, ...album };
  return Object.fromEntries(
    Object.entries(next).filter(
      ([key, value]) => value !== (before[key as keyof PlaceValues] ?? (key === "on_map" || null)),
    ),
  );
}
