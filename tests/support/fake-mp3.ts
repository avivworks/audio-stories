// Builds a silent MPEG-1 Layer III stream: 64 kbps, 44.1 kHz, 208-byte frames.
export function fakeMp3(frames: number): Uint8Array {
  const frame = new Uint8Array(208);
  frame.set([0xff, 0xfb, 0x50, 0xc4]);
  const bytes = new Uint8Array(frame.length * frames);
  for (let i = 0; i < frames; i++) bytes.set(frame, i * frame.length);
  return bytes;
}
