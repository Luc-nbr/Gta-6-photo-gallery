import { storyMetadata, StoryScreen } from "@/components/story/story-screen";
import { requireGuest } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Props = PageProps<"/gta/albums/[slug]/verhaal">;

export async function generateMetadata({ params }: Props) {
  return storyMetadata("gta", (await params).slug);
}

export default async function GtaStoryPage({ params }: Props) {
  const { slug } = await params;
  await requireGuest(`/gta/albums/${slug}/verhaal`);
  return <StoryScreen section="gta" slug={slug} />;
}
