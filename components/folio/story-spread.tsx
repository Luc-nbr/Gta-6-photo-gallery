import Link from "next/link";
import type { CSSProperties } from "react";
import { albumPath, LARGE_WIDTH, photoUrl, THUMB_WIDTH } from "@/lib/photo";
import { chance, tear } from "@/lib/playful";
import type { PublicStory } from "@/lib/queries";
import { TornPrint } from "./torn-print";

/** Een verhaal als opengeslagen map: de eerste scène groot, de rest er losjes omheen. */
export function StorySpread({ album, story }: PublicStory) {
  const [first, ...others] = story.scenes;
  const { photo } = first;
  return (
    <article className="spread">
      <Link href={`${albumPath(album)}/verhaal`}>
        <span className="spread-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photoUrl(photo.thumb_path)}
            srcSet={
              photo.width > THUMB_WIDTH
                ? `${photoUrl(photo.thumb_path)} ${THUMB_WIDTH}w, ${photoUrl(photo.large_path)} ${Math.min(photo.width, LARGE_WIDTH)}w`
                : undefined
            }
            sizes="(max-width: 900px) 94vw, 72vw"
            alt=""
            loading="lazy"
            width={photo.width}
            height={photo.height}
            style={{ clipPath: tear(photo.id, "bottom", 18), backgroundColor: photo.color }}
          />
        </span>
        <span className="spread-note">
          <span className="spread-paper" style={{ clipPath: tear(album.slug, "right", 20) }} />
          <strong>{story.title || album.title}</strong>
          {story.intro && <span>{story.intro}</span>}
          <span className="torn-button">Bekijk het verhaal</span>
        </span>
        {others.length > 0 && (
          <span className="spread-more" aria-hidden>
            {others.slice(0, 4).map(({ photo: item }) => (
              <span
                key={item.id}
                style={
                  {
                    "--ratio": item.width / item.height,
                    "--tilt": `${chance(item.id, 7) * 3.5}deg`,
                  } as CSSProperties
                }
              >
                <TornPrint id={item.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photoUrl(item.thumb_path)} alt="" loading="lazy" />
                </TornPrint>
              </span>
            ))}
          </span>
        )}
      </Link>
    </article>
  );
}
