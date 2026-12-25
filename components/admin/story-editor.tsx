"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { StoryPlayer } from "@/components/story/story-player";
import { saveStory, type PickPhoto } from "@/lib/admin-api";
import { photoUrl } from "@/lib/photo";
import { MAX_SCENES, storyThemes, themeId, type Scene, type Story } from "@/lib/story";
import type { Album } from "@/lib/types";
import { SortableRows } from "./album-order";
import { PhotoPicker } from "./photo-picker";
import { useAction } from "./use-action";

export function StoryEditor({ album, saved }: { album: Album; saved: Story | null }) {
  const [story, setStory] = useState<Story>(
    saved ?? { title: album.title, intro: "", theme: "theater", is_live: false, scenes: [] },
  );
  const [dirty, setDirty] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const { busy, error, run } = useAction();
  const theme = themeId(story.theme);

  // Niet per ongeluk een half geschreven verhaal kwijtraken.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function change(values: Partial<Story>) {
    setStory({ ...story, ...values });
    setDirty(true);
    setNote(null);
  }
  function changeScene(index: number, values: Partial<Scene>) {
    change({
      scenes: story.scenes.map((scene, i) => (i === index ? { ...scene, ...values } : scene)),
    });
  }
  function toggle(photo: PickPhoto) {
    const scenes = story.scenes.filter((scene) => scene.photo.id !== photo.id);
    if (scenes.length === story.scenes.length) {
      if (scenes.length >= MAX_SCENES) {
        setNote(`Een verhaal heeft hoogstens ${MAX_SCENES} scènes.`);
        return;
      }
      scenes.push({ photo, heading: photo.title.slice(0, 80), body: "" });
    } else {
      const old = story.scenes.find((scene) => scene.photo.id === photo.id);
      if (old?.body && !window.confirm("Deze scène en de tekst erbij weghalen?")) return;
    }
    change({ scenes });
  }
  async function save() {
    if (!(await run(() => saveStory(album.id, story)))) return;
    setDirty(false);
    setNote(
      story.is_live && story.scenes.length > 0
        ? "Opgeslagen. Het verhaal staat op de albumpagina."
        : "Opgeslagen. Bezoekers zien het nog niet.",
    );
  }

  return (
    <>
      <div className="admin-head">
        <h1>Verhaal van {album.title}</h1>
        <Link href={`/admin/albums?deel=${album.section}`}>Terug naar albums</Link>
      </div>
      <div className="form story-editor">
        <div className="story-basics">
          <label>
            Titel van het verhaal
            <input
              value={story.title}
              maxLength={120}
              onChange={(event) => change({ title: event.target.value })}
            />
          </label>
          <label>
            Openingszin
            <textarea
              value={story.intro}
              maxLength={400}
              rows={2}
              placeholder="Waar begint het?"
              onChange={(event) => change({ intro: event.target.value })}
            />
          </label>
        </div>

        <fieldset className="choices">
          <legend>Thema</legend>
          <div className="theme-choices">
            {storyThemes.map((item) => (
              <label key={item.id} style={{ background: item.back, color: item.ink }}>
                <input
                  type="radio"
                  name="theme"
                  checked={theme === item.id}
                  onChange={() => change({ theme: item.id })}
                />
                <strong style={{ fontFamily: item.face || undefined }}>{item.name}</strong>
                <small>{item.hint}</small>
              </label>
            ))}
          </div>
        </fieldset>

        <section aria-label="Scènes">
          <h2>Scènes</h2>
          {story.scenes.length === 0 && (
            <p className="hint">Klik hieronder op de foto’s die in het verhaal voorkomen.</p>
          )}
          <SortableRows
            items={story.scenes.map((scene, index) => ({
              id: scene.photo.id,
              title: scene.heading || `Scène ${index + 1}`,
            }))}
            disabled={busy}
            onMove={(from, to) => {
              const scenes = [...story.scenes];
              scenes.splice(to, 0, ...scenes.splice(from, 1));
              change({ scenes });
            }}
          >
            {(_, index) => {
              const scene = story.scenes[index];
              return (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photoUrl(scene.photo.thumb_path)} alt="" loading="lazy" />
                  <div className="scene-fields">
                    <input
                      value={scene.heading}
                      maxLength={80}
                      placeholder="Kop"
                      aria-label={`Kop van scène ${index + 1}`}
                      onChange={(event) => changeScene(index, { heading: event.target.value })}
                    />
                    <textarea
                      value={scene.body}
                      maxLength={500}
                      rows={3}
                      placeholder="Wat gebeurt hier?"
                      aria-label={`Tekst van scène ${index + 1}`}
                      onChange={(event) => changeScene(index, { body: event.target.value })}
                    />
                  </div>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => toggle(scene.photo)}
                    aria-label={`Scène ${index + 1} weghalen`}
                  >
                    Weghalen
                  </button>
                </>
              );
            }}
          </SortableRows>
        </section>

        <fieldset className="choices">
          <legend>Foto’s in dit album</legend>
          <PhotoPicker
            type="checkbox"
            name="scene"
            albumId={album.id}
            isChosen={(photo) => story.scenes.some((scene) => scene.photo.id === photo.id)}
            onPick={toggle}
          />
          {album.photo_count === 0 && (
            <p className="hint">Dit album is nog leeg. Zet er eerst foto’s in.</p>
          )}
        </fieldset>

        <div className="story-foot">
          <label className="check">
            <input
              type="checkbox"
              checked={story.is_live}
              onChange={(event) => change({ is_live: event.target.checked })}
            />
            <span>Zichtbaar op de site</span>
          </label>
          <button type="button" className="button" disabled={busy} onClick={save}>
            {busy ? "Opslaan…" : "Opslaan"}
          </button>
          <button
            type="button"
            className="text-button"
            disabled={story.scenes.length === 0}
            onClick={() => setPreview(true)}
          >
            Voorbeeld afspelen
          </button>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <p role="status">{note ?? (dirty ? "Nog niet opgeslagen." : null)}</p>
        </div>
      </div>
      {preview && (
        <Preview
          story={{ ...story, title: story.title || album.title }}
          onClose={() => setPreview(false)}
        />
      )}
    </>
  );
}

function Preview({ story, onClose }: { story: Story; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    document.documentElement.classList.add("no-scroll");
    return () => {
      element?.close();
      document.documentElement.classList.remove("no-scroll");
    };
  }, []);
  return (
    <dialog ref={dialog} className="story-preview" aria-label="Voorbeeld" onCancel={onClose}>
      <StoryPlayer story={story} exit={onClose} />
    </dialog>
  );
}
