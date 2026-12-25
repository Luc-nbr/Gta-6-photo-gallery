import { storyMetadata, StoryScreen } from "@/components/story/story-screen";

export const dynamic = "force-dynamic";

type Props = PageProps<"/werk/[slug]/verhaal">;

export async function generateMetadata({ params }: Props) {
  return storyMetadata("portfolio", (await params).slug);
}

export default async function PortfolioStoryPage({ params }: Props) {
  return <StoryScreen section="portfolio" slug={(await params).slug} />;
}
