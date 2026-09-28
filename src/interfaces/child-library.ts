import type { Manifest } from "@/schemas/story/v1/manifest";
import type { StoryDocument } from "@/schemas/story/v1/story";

export interface PublishedStory {
  storyId: string;
  versionId: string;
  isBaseline: boolean;
  document: StoryDocument;
  manifest: Manifest;
}

// The only way child mode reads stories: published, not removed, for one child profile (plan R32).
// In the MVP it runs on the parent's session; a future device credential replaces only this.
export interface ChildLibraryReader {
  listPublished(childProfileId: string): Promise<PublishedStory[]>;
}
