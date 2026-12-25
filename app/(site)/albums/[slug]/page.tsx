import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pager } from "@/components/pager";
import { PhotoGrid } from "@/components/photo-grid";
import { countLabel, photoUrl } from "@/lib/photo";
import { getAlbum, getPhotoPage, pageNumber } from "@/lib/queries";

export async function generateMetadata({ params }: PageProps<"/albums/[slug]">): Promise<Metadata> {
  const album = await getAlbum((await params).slug);
  if (!album) return {};
  return {
    title: album.title,
    description: album.description || undefined,
    openGraph: {
      title: album.title,
      images: album.cover_large_path ? [photoUrl(album.cover_large_path)] : undefined,
    },
  };
}

export default async function AlbumPage({ params, searchParams }: PageProps<"/albums/[slug]">) {
  const album = await getAlbum((await params).slug);
  if (!album) notFound();
  const page = pageNumber((await searchParams).pagina);
  const { photos, pages } = await getPhotoPage(page, album.id);

  return (
    <div className="wrap page">
      <Link href="/albums" className="back">
        Alle albums
      </Link>
      <h1>{album.title}</h1>
      <p className="lead">{album.description || countLabel(album.photo_count)}</p>
      <PhotoGrid key={page} photos={photos} />
      <Pager page={page} pages={pages} path={`/albums/${album.slug}`} />
    </div>
  );
}
