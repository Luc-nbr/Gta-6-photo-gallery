import { LARGE_WIDTH, THUMB_WIDTH, photoAlt, photoUrl } from "@/lib/photo";
import type { Photo } from "@/lib/types";

/**
 * Bewust een gewone <img>: de formaten worden al bij het uploaden gemaakt, dus
 * er is geen (op Vercel betaalde) beeldoptimalisatie nodig.
 */
export function PhotoImage({
  photo,
  sizes,
  priority = false,
}: {
  photo: Photo;
  sizes: string;
  priority?: boolean;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={photoUrl(photo.thumb_path)}
      srcSet={
        photo.width > THUMB_WIDTH
          ? `${photoUrl(photo.thumb_path)} ${THUMB_WIDTH}w, ${photoUrl(photo.large_path)} ${Math.min(photo.width, LARGE_WIDTH)}w`
          : undefined
      }
      sizes={sizes}
      width={photo.width}
      height={photo.height}
      alt={photoAlt(photo)}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      style={{ backgroundColor: photo.color }}
    />
  );
}
