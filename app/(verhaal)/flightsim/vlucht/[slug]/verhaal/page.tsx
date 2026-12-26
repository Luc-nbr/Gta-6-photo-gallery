import { storyMetadata, StoryScreen } from "@/components/story/story-screen";

export const dynamic = "force-dynamic";

type Props = PageProps<"/flightsim/vlucht/[slug]/verhaal">;

export async function generateMetadata({ params }: Props) {
  return storyMetadata("flightsim", (await params).slug);
}

export default async function FlightStoryPage({ params }: Props) {
  return <StoryScreen section="flightsim" slug={(await params).slug} />;
}
