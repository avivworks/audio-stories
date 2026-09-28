// Reads the playing time of an MP3 by walking its frame headers (works for CBR and VBR).
const BITRATES_KBPS: Record<"v1" | "v2", number[]> = {
  v1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
  v2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
};
const SAMPLE_RATES: Record<number, number[]> = {
  3: [44100, 48000, 32000], // MPEG-1
  2: [22050, 24000, 16000], // MPEG-2
  0: [11025, 12000, 8000], // MPEG-2.5
};

export function mp3DurationMs(bytes: Uint8Array): number {
  let offset = skipId3(bytes);
  let seconds = 0;
  while (offset + 4 <= bytes.length) {
    const b1 = bytes[offset + 1]!;
    const b2 = bytes[offset + 2]!;
    const isSync = bytes[offset] === 0xff && (b1 & 0xe0) === 0xe0;
    const versionBits = (b1 >> 3) & 0x03;
    const layerBits = (b1 >> 1) & 0x03;
    const bitrateIndex = (b2 >> 4) & 0x0f;
    const rateIndex = (b2 >> 2) & 0x03;
    // Only Layer III frames with valid bitrate and sample rate count; anything else is skipped.
    if (
      !isSync ||
      versionBits === 1 ||
      layerBits !== 1 ||
      bitrateIndex === 0 ||
      bitrateIndex === 15 ||
      rateIndex === 3
    ) {
      offset++;
      continue;
    }
    const mpeg1 = versionBits === 3;
    const bitrate = BITRATES_KBPS[mpeg1 ? "v1" : "v2"][bitrateIndex]! * 1000;
    const sampleRate = SAMPLE_RATES[versionBits]![rateIndex]!;
    const padding = (b2 >> 1) & 0x01;
    const samplesPerFrame = mpeg1 ? 1152 : 576;
    const frameLength = Math.floor(((samplesPerFrame / 8) * bitrate) / sampleRate) + padding;
    seconds += samplesPerFrame / sampleRate;
    offset += Math.max(frameLength, 1);
  }
  return Math.round(seconds * 1000);
}

function skipId3(bytes: Uint8Array): number {
  if (bytes.length < 10 || bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) return 0;
  const size =
    ((bytes[6]! & 0x7f) << 21) | ((bytes[7]! & 0x7f) << 14) | ((bytes[8]! & 0x7f) << 7) | (bytes[9]! & 0x7f);
  return 10 + size;
}
