import { AlbumManager } from "@/components/admin/album-manager";
import { getAlbums } from "@/lib/queries";
import { requireAdmin } from "@/lib/supabase/server";

export default async function AdminAlbumsPage() {
  await requireAdmin();
  return <AlbumManager albums={await getAlbums()} />;
}
