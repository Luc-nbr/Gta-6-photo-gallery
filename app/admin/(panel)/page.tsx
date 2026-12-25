import Link from "next/link";
import { PhotoManager } from "@/components/admin/photo-manager";
import { Uploader } from "@/components/admin/uploader";
import { SectionTabs } from "@/components/admin/section-tabs";
import { Pager } from "@/components/pager";
import { today } from "@/lib/dates";
import { countLabel } from "@/lib/photo";
import { getAlbums, getPhotoPage, pageNumber } from "@/lib/queries";
import { sectionOf } from "@/lib/site";
import { requireAdmin } from "@/lib/supabase/server";

export default async function AdminPhotosPage({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const query = await searchParams;
  const page = pageNumber(query.pagina);
  const section = sectionOf(query.deel);
  const albums = await getAlbums(section);
  const album =
    query.album === "none" || albums.some((item) => item.id === query.album)
      ? String(query.album)
      : "";
  const { photos, total, pages } = await getPhotoPage(section, page, album || undefined);

  return (
    <>
      <h1>Foto’s</h1>
      <SectionTabs path="/admin" current={section} />
      <Uploader
        key={section}
        section={section}
        albums={albums}
        defaultAlbum={album === "none" ? "" : album}
      />
      <nav className="filters" aria-label="Filter op album">
        <Link href={`/admin?deel=${section}`} aria-current={album === "" ? "page" : undefined}>
          Alles
        </Link>
        {albums.map((item) => (
          <Link
            key={item.id}
            href={`/admin?deel=${section}&album=${item.id}`}
            aria-current={album === item.id ? "page" : undefined}
          >
            {item.title}
          </Link>
        ))}
        <Link
          href={`/admin?deel=${section}&album=none`}
          aria-current={album === "none" ? "page" : undefined}
        >
          Zonder album
        </Link>
      </nav>
      <p className="hint">
        {total === 0
          ? "Hier staan nog geen foto’s."
          : `${countLabel(total)}. Klik op een foto om hem te bewerken.`}
      </p>
      <PhotoManager
        key={`${section}-${album}-${page}`}
        photos={photos}
        albums={albums}
        today={today()}
      />
      <Pager
        page={page}
        pages={pages}
        path="/admin"
        params={{ deel: section, ...(album && { album }) }}
      />
    </>
  );
}
