import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Letters } from "@/components/letters";
import { PhotoViewer } from "@/components/photo-viewer";
import { formatDate } from "@/lib/dates";
import { photoAlt, photoUrl } from "@/lib/photo";
import { getPhoto } from "@/lib/queries";

export async function generateMetadata({ params }: PageProps<"/foto/[id]">): Promise<Metadata> {
  const photo = await getPhoto((await params).id);
  if (!photo) return {};
  const title = photoAlt(photo);
  return {
    title,
    description: photo.caption || undefined,
    openGraph: { title, images: [photoUrl(photo.large_path)] },
    twitter: { card: "summary_large_image" },
  };
}

export default async function PhotoPage({ params }: PageProps<"/foto/[id]">) {
  const photo = await getPhoto((await params).id);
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
                <Link href={`/albums/${photo.album.slug}`}>{photo.album.title}</Link>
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
            Uit het album <Link href={`/albums/${photo.album.slug}`}>{photo.album.title}</Link>
          </p>
        )}
      </div>
    </article>
  );
}
