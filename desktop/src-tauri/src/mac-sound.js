// WebKit in macOS 26 describes its AAC with a whole MPEG-4 descriptor (it starts with a 3), where the
// standard asks for the two bytes inside it. Written into the file, that is one descriptor inside
// another, and no player can decode the voice. Without it, the app's MP4 writer describes the sound
// itself, from the rate and the channels, and gets it right. macOS 15 has no AAC encoder: there the
// app keeps the AAC it recorded. Pull request #13 fixes this in the website; then this file can go.
{
  const Encoder = window.AudioEncoder;
  const bytes = (b) => (ArrayBuffer.isView(b) ? new Uint8Array(b.buffer, b.byteOffset, b.byteLength) : new Uint8Array(b));
  if (Encoder) {
    window.AudioEncoder = class extends Encoder {
      constructor({ output, error }) {
        super({
          error,
          output(chunk, meta) {
            const { description, ...config } = meta?.decoderConfig ?? {};
            const nested = description && bytes(description)[0] === 3;
            output(chunk, nested ? { ...meta, decoderConfig: config } : meta);
          },
        });
      }
    };
  }
}
