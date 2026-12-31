/* Builds the house story into a real .storysync file, in the browser, with the app's own packer.
 *
 *   const bytes = await Tape.build();              // Uint8Array: a ZIP with manifest.json + assets/
 *   const { manifest, assets } = Tape.open(bytes); // the app's own reader; throws a plain-words error
 *   const lines = Tape.report(manifest, assets);   // [{level: "PASS"|"WARN"|"FAIL", text}]
 *   const url = Tape.url(assets, "assets/page-1.jpg");
 */
(() => {
  const KIT = document.currentScript.src.replace(/tape\.js.*$/, "");
  const bin = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const mime = (p) =>
    ({ jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", m4a: "audio/mp4", wav: "audio/wav" })[
      p.split(".").pop().toLowerCase()
    ] || "application/octet-stream";
  const urls = new WeakMap();

  window.Tape = {
    async build() {
      if (!window.TAPE_ASSETS) await window.Deck.loadScript(KIT + "tape-assets.js");
      const { pictures, narration } = window.TAPE_ASSETS;
      const S = window.STORY;
      const assets = new Map();
      const pages = S.pages.map((p, i) => {
        const page = {
          id: p.id,
          layout: p.art ? "illustration-top" : "text-only",
          text: { content: p.text, audioUrl: `assets/narration-${p.id}.m4a`, audioCodec: "aac", wordHighlight: true },
          music: p.mood,
          timing: { autoPause: "0.9s" },
        };
        assets.set(page.text.audioUrl, bin(narration[i]));
        if (p.art) {
          page.illustration = { url: `assets/page-${p.id}.jpg`, alt: p.alt };
          assets.set(page.illustration.url, bin(pictures[i]));
        }
        return page;
      });
      const manifest = {
        version: "2.0",
        metadata: {
          title: S.title,
          author: S.author,
          narrator: S.narrator,
          genre: "children",
          ageRange: "3-8",
          language: "en",
          description: "A tiny star discovers her purpose by sharing her light with the world.",
        },
        settings: { autoPlay: true, pageTransition: "turn", readAlongHighlight: true, pageTurnSound: true },
        pages,
        signature: { ownership: "© 2026 Island Development Crew", rights: "house demo tape; synthetic voice, no person recorded" },
      };
      return window.SSYNC.packStorysync(manifest, assets);
    },
    open: (bytes) => window.SSYNC.unpackStorysync(bytes),
    report: (manifest, assets) => window.SSYNC.validationReport(manifest, assets && [...assets.keys()]),
    url(assets, path) {
      if (/^(data|blob):/.test(path || "")) return path;
      const bytes = assets?.get(path);
      if (!bytes) return null;
      let m = urls.get(assets);
      if (!m) urls.set(assets, (m = new Map()));
      if (!m.has(path)) m.set(path, URL.createObjectURL(new Blob([bytes], { type: mime(path) })));
      return m.get(path);
    },
  };
})();
