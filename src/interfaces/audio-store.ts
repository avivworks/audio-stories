// Private audio storage at unchanging per-version paths (plan KTD8).
export interface AudioStore {
  put(path: string, audio: Uint8Array, mimeType: string): Promise<void>;
  // A time-limited URL the child player can stream from.
  signedUrl(path: string, expiresInSeconds: number): Promise<string>;
}

export const audioPath = (storyId: string, versionId: string, slotKey: string) =>
  `stories/${storyId}/versions/${versionId}/${slotKey}.mp3`;
