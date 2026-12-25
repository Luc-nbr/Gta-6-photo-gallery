import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PhotoImage } from "@/components/photo-image";
import { formatDate } from "@/lib/dates";
import { downloadUrl, photoAlt, photoUrl } from "@/lib/photo";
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
    <article className="photo-page">
      <div className="photo-frame">
        <PhotoImage photo={photo} sizes="100vw" priority />
      </div>
      <div className="wrap photo-info">
        <div>
          <h1>{photo.title || photo.location || "Zonder titel"}</h1>
          {photo.caption && <p className="lead">{photo.caption}</p>}
        </div>
        <dl>
          {photo.location && photo.title && (
            <div>
              <dt>Locatie</dt>
              <dd>{photo.location}</dd>
            </div>
          )}
          {photo.album && (
            <div>
              <dt>Album</dt>
              <dd>
                <Link href={`/albums/${photo.album.slug}`}>{photo.album.title}</Link>
              </dd>
            </div>
          )}
          <div>
            <dt>Toegevoegd</dt>
            <dd>{formatDate(photo.created_at)}</dd>
          </div>
          <div>
            <dt>Bestand</dt>
            <dd>
              <a href={downloadUrl(photo)}>Downloaden</a>
            </dd>
          </div>
        </dl>
      </div>
    </article>
  );
}
