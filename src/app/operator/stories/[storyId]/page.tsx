import { StoryWorkspace } from "../../../_stories/story-workspace";

export default async function BaselineStoryPage({ params }: { params: Promise<{ storyId: string }> }) {
  return <StoryWorkspace storyId={(await params).storyId} baseline />;
}
