import type { Metadata } from "next";
import { AlbumPiles } from "@/components/album-piles";
import { Letters } from "@/components/letters";
import { getAlbums } from "@/lib/queries";

export const metadata: Metadata = { title: "Albums" };

export default async function AlbumsPage() {
  const albums = await getAlbums({ withPhotos: true, previews: true });
  return (
    <div className="wrap page">
      <h1>
        <Letters text="Albums" />
      </h1>
      {albums.length === 0 && <p className="lead">Er zijn nog geen albums met foto’s.</p>}
      <AlbumPiles albums={albums} />
    </div>
  );
}
