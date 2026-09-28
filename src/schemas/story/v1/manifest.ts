import { z } from "zod";

// Written when a version publishes: every narrated slot with its audio. The player computes a path
// from the shape and looks audio up by slot key; a future offline device can download the listed
// files as they are (plan R25, KTD8).
export const ManifestSchema = z.object({
  slots: z.array(
    z.object({
      key: z.string(),
      kind: z.enum(["segment", "prompt"]),
      path: z.string(),
      durationMs: z.number().int().nonnegative(),
    }),
  ),
});

export type Manifest = z.infer<typeof ManifestSchema>;
