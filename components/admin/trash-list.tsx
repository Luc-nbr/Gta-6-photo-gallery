"use client";

import { destroyTrash, restoreTrash } from "@/lib/admin-api";
import { formatMoment } from "@/lib/dates";
import { photoUrl } from "@/lib/photo";
import { sections } from "@/lib/site";
import type { TrashItem } from "@/lib/types";
import { useAction } from "./use-action";

export function TrashList({ items }: { items: TrashItem[] }) {
  const { busy, error, run } = useAction();
  const nameOf = (item: TrashItem) => item.title || "Zonder titel";

  return (
    <>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {items.length === 0 ? (
        <p>De prullenbak is leeg.</p>
      ) : (
        <button
          type="button"
          className="button quiet danger"
          disabled={busy}
          onClick={() => {
            const what = items.length === 1 ? "Dit ene ding" : `Alle ${items.length} dingen`;
            if (window.confirm(`${what} voorgoed verwijderen? Dit kan niet ongedaan worden.`)) {
              run(() => destroyTrash(items), "De prullenbak is geleegd.");
            }
          }}
        >
          {busy ? "Bezig…" : "Prullenbak legen"}
        </button>
      )}
      <ul className="rows trash">
        {items.map((item) => (
          <li key={item.id}>
            {item.thumb_path ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl(item.thumb_path)} alt="" loading="lazy" />
            ) : (
              <span className="row-empty" />
            )}
            <div className="row-text">
              <strong>{nameOf(item)}</strong>
              <span>
                {item.kind === "album" ? "Album" : "Foto"} uit {sections[item.section].name},
                weggegooid op {formatMoment(item.deleted_at)}
              </span>
            </div>
            <div className="row-actions">
              <button
                type="button"
                className="text-button"
                disabled={busy}
                aria-label={`${nameOf(item)} terugzetten`}
                onClick={() =>
                  run(() => restoreTrash([item.id]), `${nameOf(item)} staat er weer in.`)
                }
              >
                Terugzetten
              </button>
              <button
                type="button"
                className="text-button danger"
                disabled={busy}
                aria-label={`${nameOf(item)} voorgoed verwijderen`}
                onClick={() => {
                  if (window.confirm(`${nameOf(item)} voorgoed verwijderen?`)) {
                    run(() => destroyTrash([item]), "Voorgoed verwijderd.");
                  }
                }}
              >
                Voorgoed verwijderen
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
