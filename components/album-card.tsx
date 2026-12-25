import Link from "next/link";
import { LARGE_WIDTH, THUMB_WIDTH, countLabel, photoUrl } from "@/lib/photo";
import type { Album } from "@/lib/types";

export function AlbumCard({ album, sizes }: { album: Album; sizes: string }) {
  return (
    <Link href={`/albums/${album.slug}`} className="album-card">
      <span className="album-cover" style={{ backgroundColor: album.cover_color ?? undefined }}>
        {album.cover_thumb_path && album.cover_large_path && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl(album.cover_thumb_path)}
            srcSet={`${photoUrl(album.cover_thumb_path)} ${THUMB_WIDTH}w, ${photoUrl(album.cover_large_path)} ${LARGE_WIDTH}w`}
            sizes={sizes}
            alt=""
            loading="lazy"
          />
        )}
      </span>
      <span className="album-label">
        <span className="album-title">{album.title}</span>
        <span className="album-count">{countLabel(album.photo_count)}</span>
      </span>
    </Link>
  );
}
