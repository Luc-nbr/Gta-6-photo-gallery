import type { Metadata } from "next";
import { Letters } from "@/components/letters";
import { Pager } from "@/components/pager";
import { PhotoGrid } from "@/components/photo-grid";
import { countLabel } from "@/lib/photo";
import { getPhotoPage, pageNumber } from "@/lib/queries";

export const metadata: Metadata = { title: "Alle foto’s" };

export default async function PhotosPage({ searchParams }: PageProps<"/fotos">) {
  const page = pageNumber((await searchParams).pagina);
  const { photos, total, pages } = await getPhotoPage(page);
  return (
    <div className="wrap page">
      <h1>
        <Letters text="Alle foto’s" />
      </h1>
      <p className="lead">{total === 0 ? "Er zijn nog geen foto’s." : countLabel(total)}</p>
      <PhotoGrid key={page} photos={photos} />
      <Pager page={page} pages={pages} path="/fotos" />
    </div>
  );
}
