import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DevelopStage } from "@/components/develop-stage";
import { Letters } from "@/components/letters";
import { Pager } from "@/components/pager";
import { PhotoGrid } from "@/components/photo-grid";
import { fontStyle } from "@/lib/fonts";
import { albumPath } from "@/lib/photo";
import { getAlbum, getPhotoPage, getStory, pageNumber } from "@/lib/queries";
import { requireGuest } from "@/lib/supabase/server";

export async function generateMetadata({
  params,
}: PageProps<"/gta/albums/[slug]">): Promise<Metadata> {
  const album = await getAlbum("gta", (await params).slug);
  if (!album) return {};
  return { title: album.title };
}

export default async function AlbumPage({ params, searchParams }: PageProps<"/gta/albums/[slug]">) {
  const { slug } = await params;
  await requireGuest(`/gta/albums/${slug}`);
  const album = await getAlbum("gta", slug);
  if (!album) notFound();
  const page = pageNumber((await searchParams).pagina);
  const [{ photos, pages }, story] = await Promise.all([
    getPhotoPage("gta", page, { album: album.id }),
    getStory(album),
  ]);

  return (
    <div className="wrap">
      <header className="album-hero">
        {album.cover_thumb_path && album.cover_large_path && (
          <div className="paper album-print">
            <DevelopStage
              image={{ thumb: album.cover_thumb_path, large: album.cover_large_path, alt: "" }}
              priority
            />
            <span className="seal">
              {album.photo_count}
              <span className="sr-only"> {album.photo_count === 1 ? "foto" : "foto’s"}</span>
            </span>
          </div>
        )}
        <h1 className="album-type" style={fontStyle(album.font)}>
          <Letters text={album.title} />
        </h1>
        {album.description && <p className="lead">{album.description}</p>}
        {story && (
          <Link href={`${albumPath(album)}/verhaal`} className="tape story-link">
            Speel het verhaal af
          </Link>
        )}
      </header>
      <PhotoGrid key={page} photos={photos} />
      <Pager page={page} pages={pages} path={albumPath(album)} />
    </div>
  );
}
