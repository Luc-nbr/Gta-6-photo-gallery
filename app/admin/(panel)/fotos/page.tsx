import type { Metadata } from "next";
import { PhotoFilters } from "@/components/admin/photo-filters";
import { PhotoManager } from "@/components/admin/photo-manager";
import { Uploader } from "@/components/admin/uploader";
import { Pager } from "@/components/pager";
import { today } from "@/lib/dates";
import { countLabel } from "@/lib/photo";
import {
  getAlbums,
  getPhoto,
  getPhotoPage,
  pageNumber,
  photoFilters,
  type PhotoFilter,
} from "@/lib/queries";
import { sectionOf, sections } from "@/lib/site";
import { requireAdmin } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Foto’s" };

export default async function AdminPhotosPage({ searchParams }: PageProps<"/admin/fotos">) {
  await requireAdmin();
  const query = await searchParams;
  const page = pageNumber(query.pagina);
  const section = sectionOf(query.deel);
  const search = String(query.zoek ?? "").slice(0, 80);
  const filter = String(query.toon ?? "") in photoFilters ? (query.toon as PhotoFilter) : undefined;
  const albums = await getAlbums(section, { all: true });
  const album =
    query.album === "none" || albums.some((item) => item.id === query.album)
      ? String(query.album)
      : "";
  const [{ photos, total, pages }, opened] = await Promise.all([
    getPhotoPage(section, page, { album: album || undefined, filter, search, all: true }),
    typeof query.foto === "string" ? getPhoto(section, query.foto, true) : null,
  ]);
  const isFiltered = Boolean(album || filter || search);
  const params = {
    deel: section,
    ...(album && { album }),
    ...(filter && { toon: filter }),
    ...(search && { zoek: search }),
  };
  const list = opened && !photos.some(({ id }) => id === opened.id) ? [opened, ...photos] : photos;

  return (
    <>
      <h1 data-section={section}>
        Foto’s <small>{sections[section].name}</small>
      </h1>
      <Uploader
        key={section}
        section={section}
        albums={albums}
        defaultAlbum={album === "none" ? "" : album}
      />
      <PhotoFilters
        key={JSON.stringify(params)}
        section={section}
        albums={albums}
        filters={photoFilters}
        current={{ album, toon: filter ?? "", zoek: search }}
      />
      <p className="hint">
        {total > 0
          ? `${countLabel(total)}. Klik op een foto om hem te bewerken.`
          : isFiltered
            ? "Geen foto’s gevonden."
            : "Hier staan nog geen foto’s. Sleep ze in het vak hierboven."}
      </p>
      <PhotoManager
        key={`${JSON.stringify(params)}-${page}`}
        photos={list}
        albums={albums}
        today={today()}
        opened={opened?.id}
      />
      <Pager page={page} pages={pages} path="/admin/fotos" params={params} />
    </>
  );
}
