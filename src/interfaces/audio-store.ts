// Private audio storage at unchanging per-version paths (plan KTD8).
export interface AudioStore {
  put(path: string, audio: Uint8Array, mimeType: string): Promise<void>;
  // A time-limited URL the child player can stream from.
  signedUrl(path: string, expiresInSeconds: number): Promise<string>;
  // The same for many paths in one request, keyed by path. A path that cannot be signed (say its
  // file is missing) is left out rather than failing the others.
  signedUrls(paths: string[], expiresInSeconds: number): Promise<Record<string, string>>;
}

export const audioPath = (storyId: string, versionId: string, slotKey: string) =>
  `stories/${storyId}/versions/${versionId}/${slotKey}.mp3`;
