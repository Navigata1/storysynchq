/**
 * The demo tape as a real `.storysync` file: packed in the browser by the app's own packer, opened
 * again by its own reader and read by its own checker. Loaded only when somebody asks to unpack it.
 */
import { packStorysync, unpackStorysync } from "@/lib/storysync/container";
import { SSYNC_VERSION, type SsyncManifest } from "@/lib/storysync/manifest";
import { validationReport, type ReportLine } from "@/lib/storysync/report";
import tape from "../../../public/demo/brave-little-star.ssync.json";
import voice from "../../../public/demo/brave-little-star.voice.json";

export interface Unpacked {
  /** Bytes in each part, and in the whole file. */
  weights: { slip: number; book: number; tape: number; bag: number };
  report: ReportLine[];
}

async function bytesOf(url: string): Promise<Uint8Array> {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`${url}: HTTP ${answer.status}`);
  return new Uint8Array(await answer.arrayBuffer());
}

async function pack(): Promise<Uint8Array> {
  const assets = new Map<string, Uint8Array>();
  const pages = await Promise.all(
    voice.pages.map(async (read) => {
      const { text, illustration } = tape.pages.find((page) => page.id === read.id)!;
      const audioUrl = `assets/narration-${read.id}.m4a`;
      const picture = illustration && { url: `assets/page-${read.id}.jpg`, alt: illustration.alt };
      const [sound, image] = await Promise.all([bytesOf(read.audioUrl), illustration && bytesOf(illustration.url)]);
      assets.set(audioUrl, sound);
      if (picture && image) assets.set(picture.url, image);
      return {
        id: read.id,
        layout: picture ? "illustration-top" : "text-only",
        illustration: picture,
        text: { content: text.content, audioUrl, audioCodec: "aac", wordHighlight: true },
        music: read.mood,
        timing: { autoPause: "0.9s" },
      };
    }),
  );
  const manifest = {
    version: SSYNC_VERSION,
    metadata: { ...tape.metadata, narrator: voice.narrator },
    settings: { autoPlay: true, pageTransition: "turn", readAlongHighlight: true, pageTurnSound: true },
    pages,
    signature: voice.signature,
  } as SsyncManifest;
  return packStorysync(manifest, assets);
}

export async function unpack(): Promise<Unpacked> {
  const file = await pack();
  const { manifest, assets } = unpackStorysync(file);
  const weigh = (ending: string) => [...assets].reduce((sum, [path, data]) => sum + (path.endsWith(ending) ? data.length : 0), 0);
  return {
    weights: {
      slip: new TextEncoder().encode(JSON.stringify(manifest, null, 2)).length,
      book: weigh(".jpg"),
      tape: weigh(".m4a"),
      bag: file.length,
    },
    report: validationReport(manifest, [...assets.keys()]),
  };
}
