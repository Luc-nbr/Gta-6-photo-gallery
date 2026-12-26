"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Section } from "@/lib/site";
import type { Album } from "@/lib/types";

export function PhotoFilters({
  section,
  albums,
  filters,
  current,
}: {
  section: Section;
  albums: Album[];
  filters: Record<string, string>;
  current: { album: string; toon: string; zoek: string };
}) {
  const router = useRouter();

  function show(form: HTMLFormElement) {
    const query = new URLSearchParams({ deel: section });
    for (const [name, value] of new FormData(form)) {
      if (String(value).trim()) query.set(name, String(value).trim());
    }
    router.push(`/admin/fotos?${query}`);
  }

  return (
    <form
      className="photo-filters"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        show(event.currentTarget);
      }}
    >
      <label>
        Zoeken
        <input
          type="search"
          name="zoek"
          defaultValue={current.zoek}
          maxLength={80}
          placeholder="Titel, plek of bijschrift"
        />
      </label>
      <label>
        Album
        <select
          name="album"
          defaultValue={current.album}
          onChange={(event) => show(event.currentTarget.form!)}
        >
          <option value="">Alle albums</option>
          {albums.map((album) => (
            <option key={album.id} value={album.id}>
              {album.title}
            </option>
          ))}
          <option value="none">Zonder album</option>
        </select>
      </label>
      <label>
        Tonen
        <select
          name="toon"
          defaultValue={current.toon}
          onChange={(event) => show(event.currentTarget.form!)}
        >
          <option value="">Alles</option>
          {Object.entries(filters).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className="button quiet">
        Zoek
      </button>
      {(current.album || current.toon || current.zoek) && (
        <Link href={`/admin/fotos?deel=${section}`}>Wis filters</Link>
      )}
    </form>
  );
}
