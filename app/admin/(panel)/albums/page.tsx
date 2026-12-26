import type { Metadata } from "next";
import { AlbumManager } from "@/components/admin/album-manager";
import { getAlbums } from "@/lib/queries";
import { sectionOf } from "@/lib/site";
import { requireAdmin } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Albums" };

export default async function AdminAlbumsPage({ searchParams }: PageProps<"/admin/albums">) {
  await requireAdmin();
  const section = sectionOf((await searchParams).deel);
  return (
    <AlbumManager
      key={section}
      section={section}
      albums={await getAlbums(section, { all: true })}
    />
  );
}
