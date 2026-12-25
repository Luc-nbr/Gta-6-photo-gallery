import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Letters } from "@/components/letters";
import { PhotoViewer } from "@/components/photo-viewer";
import { formatDate } from "@/lib/dates";
import { photoAlt } from "@/lib/photo";
import { getPhoto } from "@/lib/queries";
import { requireGuest } from "@/lib/supabase/server";

export async function generateMetadata({ params }: PageProps<"/gta/foto/[id]">): Promise<Metadata> {
  const photo = await getPhoto("gta", (await params).id);
  if (!photo) return {};
  return { title: photoAlt(photo) };
}

export default async function PhotoPage({ params }: PageProps<"/gta/foto/[id]">) {
  const { id } = await params;
  await requireGuest(`/gta/foto/${id}`);
  const photo = await getPhoto("gta", id);
  if (!photo) notFound();
  return (
    <article className="wrap photo-page">
      <PhotoViewer photo={photo}>
        <dl>
          {photo.location && (
            <div>
              <dt>Locatie</dt>
              <dd>{photo.location}</dd>
            </div>
          )}
          <div>
            <dt>Toegevoegd</dt>
            <dd>{formatDate(photo.created_at)}</dd>
          </div>
          <div>
            <dt>Formaat</dt>
            <dd>
              {photo.width} × {photo.height}
            </dd>
          </div>
          {photo.album && (
            <div>
              <dt>Album</dt>
              <dd>
                <Link href={`/gta/albums/${photo.album.slug}`}>{photo.album.title}</Link>
              </dd>
            </div>
          )}
        </dl>
      </PhotoViewer>
      <div className="photo-text">
        <h1>
          <Letters text={photo.title || photo.location || "Zonder titel"} />
        </h1>
        {photo.caption && <p className="lead">{photo.caption}</p>}
        {photo.album && (
          <p>
            Uit het album <Link href={`/gta/albums/${photo.album.slug}`}>{photo.album.title}</Link>
          </p>
        )}
      </div>
    </article>
  );
}
