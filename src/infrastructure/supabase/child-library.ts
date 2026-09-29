import type { ChildLibraryReader, PublishedStory } from "@/interfaces/child-library";
import { ManifestSchema } from "@/schemas/story/v1/manifest";
import { StoryDocumentSchema } from "@/schemas/story/v1/story";
import type { Db } from "./client";

const PUBLISHED =
  "id, is_baseline, removed_at, published:story_versions!stories_published_version_fk(id, state, document, manifest)";

interface Row {
  id: string;
  is_baseline: boolean;
  removed_at: string | null;
  published: { id: string; state: string; document: unknown; manifest: unknown } | null;
}

export class SupabaseChildLibrary implements ChildLibraryReader {
  constructor(private readonly db: Db) {}

  async listPublished(childProfileId: string): Promise<PublishedStory[]> {
    const own = await this.db
      .from("stories")
      .select(PUBLISHED)
      .eq("child_profile_id", childProfileId)
      .is("removed_at", null)
      .not("published_version_id", "is", null)
      .order("created_at", { ascending: false });
    if (own.error) throw new Error(`Could not read library: ${own.error.message}`);

    const linked = await this.db
      .from("library_entries")
      .select(`added_at, stories(${PUBLISHED})`)
      .eq("child_profile_id", childProfileId)
      .order("added_at", { ascending: false });
    if (linked.error) throw new Error(`Could not read library entries: ${linked.error.message}`);

    const rows = [
      ...(own.data as Row[]),
      ...linked.data.map((entry) => entry.stories as unknown as Row | null),
    ];
    return rows.flatMap((row) => (row ? toPublished(row) : []));
  }
}

// Only a version that is still published reaches child mode, and its stored document and manifest
// are validated first.
function toPublished(row: Row): PublishedStory[] {
  if (!row.published || row.removed_at || row.published.state !== "published") return [];
  const document = StoryDocumentSchema.safeParse(row.published.document);
  const manifest = ManifestSchema.safeParse(row.published.manifest);
  if (!document.success || !manifest.success) return [];
  return [
    {
      storyId: row.id,
      versionId: row.published.id,
      isBaseline: row.is_baseline,
      document: document.data,
      manifest: manifest.data,
    },
  ];
}
