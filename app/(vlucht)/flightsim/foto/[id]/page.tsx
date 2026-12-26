import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { PhotoImage } from "@/components/photo-image";
import { photoAlt, photoUrl } from "@/lib/photo";
import { getPhoto } from "@/lib/queries";

type Props = PageProps<"/flightsim/foto/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const photo = await getPhoto("flightsim", (await params).id);
  if (!photo) return {};
  const title = photoAlt(photo);
  return {
    title,
    description: photo.caption || undefined,
    openGraph: { title, images: [photoUrl(photo.large_path)] },
    twitter: { card: "summary_large_image" },
  };
}

export default async function FlightPhotoPage({ params }: Props) {
  const photo = await getPhoto("flightsim", (await params).id);
  if (!photo) notFound();
  return (
    <article className="wrap flight-photo">
      <div style={{ "--ratio": photo.width / photo.height } as CSSProperties}>
        <PhotoImage photo={photo} sizes="(max-width: 900px) 94vw, 86vw" priority />
      </div>
      <h1>{photo.title || photo.location || "Zonder titel"}</h1>
      {photo.title && photo.location && <p>{photo.location}</p>}
      {photo.caption && <p>{photo.caption}</p>}
      {photo.album && (
        <Link href={`/flightsim/vlucht/${photo.album.slug}`} className="sign">
          Meer uit {photo.album.title} <span aria-hidden>→</span>
        </Link>
      )}
    </article>
  );
}
