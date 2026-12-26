"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { uploadPhoto } from "@/lib/admin-api";
import { ACCEPTED_TYPES, MAX_FILE_SIZE } from "@/lib/process-image";
import type { Section } from "@/lib/site";
import type { Album } from "@/lib/types";

type Item = {
  id: string;
  file: File;
  status: "waiting" | "busy" | "done" | "failed";
  message?: string;
  albumId: string | null;
  keepOriginal: boolean;
  draft: boolean;
};

const PARALLEL = 2;

function problemWith(file: File) {
  if (!ACCEPTED_TYPES.includes(file.type)) return "Alleen JPG, PNG, WebP en AVIF.";
  if (file.size > MAX_FILE_SIZE) return "Groter dan 50 MB.";
  return undefined;
}

export function Uploader({
  section,
  albums,
  defaultAlbum,
}: {
  section: Section;
  albums: Album[];
  defaultAlbum: string;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [albumId, setAlbumId] = useState(defaultAlbum);
  const [keepOriginal, setKeepOriginal] = useState(false);
  const [draft, setDraft] = useState(false);
  const [dragging, setDragging] = useState(false);
  const started = useRef(new Set<string>());

  const busy = items.some((item) => item.status === "waiting" || item.status === "busy");
  const done = items.filter((item) => item.status === "done").length;
  const failed = items.filter((item) => item.status === "failed");

  // Start steeds de volgende wachtende bestanden, maximaal twee tegelijk.
  useEffect(() => {
    const active = items.filter((item) => item.status === "busy").length;
    const next = items
      .filter((item) => item.status === "waiting" && !started.current.has(item.id))
      .slice(0, Math.max(0, PARALLEL - active));
    const patch = (id: string, values: Partial<Item>) =>
      setItems((list) => list.map((item) => (item.id === id ? { ...item, ...values } : item)));

    for (const item of next) {
      started.current.add(item.id);
      patch(item.id, { status: "busy" });
      uploadPhoto(item.file, { ...item, section })
        .then(() => patch(item.id, { status: "done" }))
        .catch((error: unknown) =>
          patch(item.id, {
            status: "failed",
            message: error instanceof Error ? error.message : "Uploaden mislukt.",
          }),
        );
    }
  }, [items, section]);

  useEffect(() => {
    if (!busy) {
      if (done > 0) router.refresh();
      return;
    }
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy, done, router]);

  function add(files: FileList | null) {
    const added = Array.from(files ?? [], (file): Item => {
      const problem = problemWith(file);
      return {
        id: crypto.randomUUID(),
        file,
        status: problem ? "failed" : "waiting",
        message: problem,
        albumId: albumId || null,
        keepOriginal,
        draft,
      };
    });
    if (added.length === 0) return;
    // Een nieuwe lading begint met een schone lijst als de vorige klaar is.
    setItems((list) => (busy ? [...list, ...added] : added));
  }

  function retry() {
    for (const item of failed) started.current.delete(item.id);
    setItems((list) =>
      list.map((item) =>
        item.status === "failed" && !problemWith(item.file)
          ? { ...item, status: "waiting", message: undefined }
          : item,
      ),
    );
  }

  return (
    <section className="uploader" aria-label="Foto’s uploaden">
      <div
        className="dropzone"
        data-dragging={dragging || undefined}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          add(event.dataTransfer.files);
        }}
      >
        <p className="dropzone-title">
          {section === "portfolio" ? "Sleep je foto’s hierheen" : "Sleep je screenshots hierheen"}
        </p>
        <button type="button" className="button" onClick={() => input.current?.click()}>
          Foto’s kiezen
        </button>
        <input
          ref={input}
          type="file"
          accept={ACCEPTED_TYPES.join(",")}
          multiple
          hidden
          aria-label="Foto’s kiezen"
          onChange={(event) => {
            add(event.target.files);
            event.target.value = "";
          }}
        />
        <p className="hint">JPG, PNG, WebP of AVIF, tot 50 MB per foto</p>
      </div>
      <div className="upload-options">
        <label>
          Zet in album
          <select value={albumId} onChange={(event) => setAlbumId(event.target.value)}>
            <option value="">Geen album</option>
            {albums.map((album) => (
              <option key={album.id} value={album.id}>
                {album.title}
              </option>
            ))}
          </select>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={draft}
            onChange={(event) => setDraft(event.target.checked)}
          />
          <span>
            Eerst als concept
            <small>Dan staan ze nog niet op de site.</small>
          </span>
        </label>
        {/* Portfoliobestanden zijn openbaar; daar komt het volle origineel dus niet bij. */}
        {section === "gta" && (
          <label className="check">
            <input
              type="checkbox"
              checked={keepOriginal}
              onChange={(event) => setKeepOriginal(event.target.checked)}
            />
            <span>
              Origineel ook bewaren
              <small>
                Zonder vinkje bewaart de site een versie van maximaal 2560 pixels breed. Dat scheelt
                veel opslagruimte.
              </small>
            </span>
          </label>
        )}
        {items.length > 0 && (
          <div className="upload-status" aria-live="polite">
            <progress max={items.length} value={done + failed.length} />
            <p>
              {done} van {items.length} geüpload
              {failed.length > 0 && `, ${failed.length} mislukt`}
              {busy && ". Blijf op deze pagina tot alles klaar is."}
            </p>
            {failed.length > 0 && (
              <>
                <ul>
                  {failed.map((item) => (
                    <li key={item.id}>
                      <strong>{item.file.name}</strong> {item.message}
                    </li>
                  ))}
                </ul>
                {failed.some((item) => !problemWith(item.file)) && (
                  <button type="button" className="button quiet" onClick={retry}>
                    Mislukte opnieuw proberen
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
