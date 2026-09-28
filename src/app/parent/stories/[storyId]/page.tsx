import { StoryWorkspace } from "../../../_stories/story-workspace";

export default async function StoryPage({ params }: { params: Promise<{ storyId: string }> }) {
  return <StoryWorkspace storyId={(await params).storyId} baseline={false} />;
}
