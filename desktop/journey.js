// Drives the real app inside the desktop window, on machines with no microphone and no person.
// Started without a tape it makes a three-page story and saves it. Started with one, it plays it.
// Run by .github/workflows/desktop.yml and by hand (README.md). Not part of the app.
addEventListener("load", async () => {
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const start = +(sessionStorage.start ||= Date.now());
  const log = [];
  const say = (line) => log.push(`${((Date.now() - start) / 1000).toFixed(1)}s ${line}`);
  const until = async (what, look, ms = 40000) => {
    for (const end = Date.now() + ms; Date.now() < end; await wait(50)) {
      const found = look();
      if (found) return found;
    }
    throw new Error(`never saw ${what}`);
  };
  const button = (name) =>
    [...document.querySelectorAll("button, a")].find(
      (b) => name.test(b.getAttribute("aria-label") || b.textContent.trim()) && b.getClientRects().length && !b.disabled,
    );
  const press = async (name) => (await until(name, () => button(name))).click();
  const type = (field, value) => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), "value").set.call(field, value);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  };

  // The stand-in microphone: a rising and falling tone. What this proves is everything after it.
  // It goes on the prototype because WebKit on macOS can hand out a new mediaDevices later.
  if (navigator.mediaDevices) {
    delete navigator.mediaDevices.getUserMedia;
    MediaDevices.prototype.getUserMedia = async () => {
      const graph = new AudioContext();
      await graph.resume();
      const tone = graph.createOscillator(), swell = graph.createGain(), beat = graph.createOscillator();
      const out = graph.createMediaStreamDestination();
      tone.frequency.value = 220;
      swell.gain.value = 0.25;
      beat.frequency.value = 3;
      const depth = graph.createGain();
      depth.gain.value = 0.2;
      beat.connect(depth).connect(swell.gain);
      tone.connect(swell).connect(out);
      tone.start();
      beat.start();
      return out.stream;
    };
  }

  const picture = async (n, field) => {
    const blob = await (await fetch(`/demo/images/page${n}.jpg`)).blob();
    const files = new DataTransfer();
    files.items.add(new File([blob], `page${n}.jpg`, { type: "image/jpeg" }));
    field.files = files.files;
    field.dispatchEvent(new Event("change", { bubbles: true }));
  };

  const make = async () => {
    say("Studio open");
    const camera = await until("the picture field", () => {
      const field = document.querySelector('input[type=file][accept="image/*"]');
      return field && Object.keys(field).some((k) => k.startsWith("__reactProps")) && field;
    });
    const story = await (await fetch("/demo/brave-little-star.ssync.json")).json();
    for (let n = 1; n <= 3; n++) {
      let field = camera;
      if (n > 1) {
        // The button opens the system's file window; take the field it would have used instead.
        const click = HTMLInputElement.prototype.click;
        const take = (used) => (field = used);
        HTMLInputElement.prototype.click = function () {
          if (this.type === "file") take(this);
          else click.call(this);
        };
        await press(/^Snap the next drawing/);
        await wait(150);
        HTMLInputElement.prototype.click = click;
      }
      await picture(n, field);
      await until("the picture", () => document.querySelector('[data-studio="stage-photo"]'));
      await wait(700);
      type(document.querySelector("#studio-page-text"), story.pages[n - 1].text.content);
      await wait(200);
      await press(/^Record my voice on this page/);
      await until("recording", () => document.querySelector(".studio[data-recording='true']"));
      await wait(3000);
      await press(/^Stop( recording$| —)/);
      const voiced = new RegExp(`^Page ${n}, has voice`);
      await until("the take", () => button(voiced));
      say(`page ${n}: picture, words and a voice`);
    }
    await wait(1200);
    await press(/^Finish my story/);
    const [, a, b] = await until("the grown-up question", () =>
      document.querySelector('label[for="studio-gate-answer"]')?.textContent.match(/(\d+)\s*[×x*]\s*(\d+)/),
    );
    type(document.querySelector("#studio-gate-answer"), String(a * b));
    await wait(300);
    (await until("consent", () => document.querySelector("#studio-gate-consent"))).click();
    await wait(300);
    await press(/^Continue/);
    await until("the finished tape", () =>
      [...document.querySelectorAll("h1, h2, h3")].some((h) => /Your tape is ready/.test(h.textContent)), 60000);
    say("tape ready");
    const [saved] = JSON.parse(localStorage.getItem("ssync-library") || "[]");
    for (const { text } of saved?.ssyncData.pages ?? []) {
      const sound = await (await fetch(text.audioUrl)).arrayBuffer();
      const heard = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(sound.slice(0));
      const peak = heard.getChannelData(0).reduce((top, v) => Math.max(top, Math.abs(v)), 0);
      say(`published voice: ${text.audioCodec}, ${sound.byteLength} bytes, ${heard.duration.toFixed(2)}s, peak ${peak.toFixed(2)}`);
      if (peak < 0.05) throw new Error("a published voice is silent");
      if (heard.duration < 2.5) throw new Error("a published voice is cut short"); // each take is three seconds
    }
    document.querySelector('[data-pc-focus="download"]').click();
    await wait(3000);
    say("asked to save the file");
  };

  const play = async () => {
    const begin = await until("the cover", () => button(/Tap to Begin/));
    say("cover shown");
    await wait(800);
    begin.click();
    let last = "";
    for (const end = Date.now() + 60000; Date.now() < end; await wait(50)) {
      const view = document.querySelector(".pl-root")?.dataset.view;
      const now = `${view} ${document.body.innerText.match(/0\d \/ 0\d/)?.[0] ?? ""}`.trim();
      if (now !== last) say((last = now));
      if (view === "end") return say("played to the end");
    }
    throw new Error(`stuck at ${last}`);
  };

  if (location.pathname.startsWith("/read")) await play().catch((e) => say(`FAILED: ${e.message}`));
  else if (location.pathname.startsWith("/studio")) await make().catch((e) => say(`FAILED: ${e.message}`));
  else return void location.assign("/studio/");
  window.__TAURI_INTERNALS__.invoke("probe_done", { report: log.join("\n") + "\n" });
});
