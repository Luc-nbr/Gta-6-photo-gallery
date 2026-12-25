import type { Metadata } from "next";
import { AlbumIndex } from "@/components/album-index";
import { AlbumCard } from "@/components/album-card";
import { getAlbums } from "@/lib/queries";

export const metadata: Metadata = { title: "Albums" };

export default async function AlbumsPage() {
  const albums = await getAlbums({ withPhotos: true });
  return (
    <div className="wrap page">
      <h1>Albums</h1>
      {albums.length === 0 && <p className="lead">Er zijn nog geen albums met foto’s.</p>}
      {albums.length > 0 && <AlbumIndex albums={albums} />}
      <div className="album-grid">
        {albums.map((album) => (
          <AlbumCard key={album.id} album={album} sizes="(max-width: 640px) 94vw, 620px" />
        ))}
      </div>
    </div>
  );
}
