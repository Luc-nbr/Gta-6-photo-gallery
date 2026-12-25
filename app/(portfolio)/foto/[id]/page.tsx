import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { TornPrint } from "@/components/folio/torn-print";
import { PhotoImage } from "@/components/photo-image";
import { photoAlt, photoUrl } from "@/lib/photo";
import { getPhoto } from "@/lib/queries";

export async function generateMetadata({ params }: PageProps<"/foto/[id]">): Promise<Metadata> {
  const photo = await getPhoto("portfolio", (await params).id);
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
  const photo = await getPhoto("portfolio", (await params).id);
  if (!photo) notFound();
  return (
    <article className="wrap single">
      <div style={{ "--ratio": photo.width / photo.height } as CSSProperties}>
        <TornPrint id={photo.id}>
          <PhotoImage photo={photo} sizes="(max-width: 900px) 94vw, 80vw" priority />
        </TornPrint>
      </div>
      <div className="single-text">
        <h1>{photo.title || photo.location || "Zonder titel"}</h1>
        {photo.title && photo.location && <p>{photo.location}</p>}
        {photo.caption && <p>{photo.caption}</p>}
        {photo.album && (
          <Link href={`/werk/${photo.album.slug}`} className="pencil-link">
            Meer uit {photo.album.title}
          </Link>
        )}
      </div>
    </article>
  );
}
