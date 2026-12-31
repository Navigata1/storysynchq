// Asks this machine's webview what it can do for StorySync, by doing it, not by reading a table.
// Written for `cargo tauri build --features probe` and `STORYSYNC_PROBE=out.json storysync`.
addEventListener("load", async () => {
  if (location.pathname !== "/" && location.pathname !== "/index.html") return;
  const report = { userAgent: navigator.userAgent, origin: location.origin, secure: isSecureContext };
  const within = (ms, work) =>
    Promise.race([work, new Promise((_, no) => setTimeout(() => no(new Error("timed out")), ms))]);
  const measure = async (name, work) => {
    try {
      report[name] = await within(9000, work());
    } catch (error) {
      report[name] = { error: `${error.name}: ${error.message}` };
    }
  };
  const tone = (ctx, seconds) => {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const d = buffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = 0.4 * Math.sin((i / ctx.sampleRate) * 2 * Math.PI * 440);
    return buffer;
  };
  const record = async (stream, seconds) => {
    const recorder = new MediaRecorder(stream);
    const chunks = [];
    recorder.ondataavailable = (e) => chunks.push(e.data);
    const stopped = new Promise((ok) => (recorder.onstop = ok));
    recorder.start();
    await new Promise((ok) => setTimeout(ok, seconds * 1000));
    recorder.stop();
    await stopped;
    const blob = new Blob(chunks, { type: recorder.mimeType });
    const heard = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(await blob.arrayBuffer());
    const d = heard.getChannelData(0);
    let peak = 0;
    for (const v of d) peak = Math.max(peak, Math.abs(v));
    return { mime: recorder.mimeType, bytes: blob.size, seconds: +heard.duration.toFixed(2), peak: +peak.toFixed(3) };
  };

  await measure("recorderTypes", async () =>
    ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/webm;codecs=opus", "audio/ogg;codecs=opus"].filter((t) =>
      MediaRecorder.isTypeSupported(t),
    ),
  );
  await measure("aacEncoder", async () => {
    if (!("AudioEncoder" in window)) return "no AudioEncoder";
    const config = { codec: "mp4a.40.2", sampleRate: 48000, numberOfChannels: 1, bitrate: 96000 };
    if (!(await AudioEncoder.isConfigSupported(config)).supported) return "AudioEncoder without AAC";
    let bytes = 0, description;
    // The engine's own encoder, under any repair the shell has put over it.
    const over = Object.getPrototypeOf(AudioEncoder);
    const encoder = new (over.prototype?.configure ? over : AudioEncoder)({
      output: (chunk, meta) => {
        bytes += chunk.byteLength;
        const d = meta?.decoderConfig?.description;
        if (d) description ??= [...new Uint8Array(d.buffer ?? d)].map((b) => b.toString(16).padStart(2, "0")).join("");
      },
      error: () => {},
    });
    encoder.configure(config);
    const data = new Float32Array(48000).map((_, i) => 0.4 * Math.sin((i / 48000) * 2 * Math.PI * 440));
    encoder.encode(new AudioData({ format: "f32-planar", sampleRate: 48000, numberOfFrames: 48000, numberOfChannels: 1, timestamp: 0, data }));
    await encoder.flush();
    return { oneSecondInBytes: bytes, description };
  });
  // Three seconds make at least 140 packets. How many are there when the encoder says it is finished?
  await measure("aacPacketsWhenFinished", async () => {
    if (!("AudioEncoder" in window)) return "no AudioEncoder";
    const over = Object.getPrototypeOf(AudioEncoder), counts = {};
    for (const [who, Encoder] of [["engine", over.prototype?.configure ? over : AudioEncoder], ["app", AudioEncoder]]) {
      for (const end = Date.now() + 3500; Date.now() < end; ) {
        let packets = 0;
        const encoder = new Encoder({ output: () => packets++, error: () => {} });
        encoder.configure({ codec: "mp4a.40.2", sampleRate: 48000, numberOfChannels: 1, bitrate: 96000 });
        for (let second = 0; second < 3; second++) {
          const data = new Float32Array(48000).map((_, i) => 0.4 * Math.sin((i / 48000) * 2 * Math.PI * 440));
          encoder.encode(new AudioData({ format: "f32-planar", sampleRate: 48000, numberOfFrames: 48000, numberOfChannels: 1, timestamp: second * 1e6, data }));
        }
        await encoder.flush();
        const name = `${who} ${packets}`;
        counts[name] = (counts[name] ?? 0) + 1;
        encoder.close();
      }
    }
    return counts;
  });
  await measure("playsAac", async () => new Audio().canPlayType('audio/mp4; codecs="mp4a.40.2"') || "no");
  await measure("audioClock", async () => {
    const ctx = new AudioContext();
    const start = ctx.currentTime;
    await new Promise((ok) => setTimeout(ok, 500));
    return { state: ctx.state, advanced: +(ctx.currentTime - start).toFixed(2), sampleRate: ctx.sampleRate };
  });
  await measure("recordsWithoutMicrophone", async () => {
    const ctx = new AudioContext();
    const source = ctx.createBufferSource();
    const out = ctx.createMediaStreamDestination();
    source.buffer = tone(ctx, 3);
    source.connect(out);
    source.start();
    return record(out.stream, 1.5);
  });
  await measure("recordsMicrophone", async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const take = await record(stream, 1.5);
    stream.getTracks().forEach((track) => track.stop());
    return take;
  });
  await measure("browserVoices", async () => {
    if (!window.speechSynthesis) return "no speechSynthesis";
    for (let i = 0; i < 20 && !speechSynthesis.getVoices().length; i++) await new Promise((ok) => setTimeout(ok, 100));
    return speechSynthesis.getVoices().map((v) => `${v.name} (${v.lang}${v.localService ? "" : ", network"})`).slice(0, 12);
  });
  await measure("storage", async () => {
    localStorage.setItem("probe", "1");
    localStorage.removeItem("probe");
    return "localStorage works";
  });
  await window.__TAURI_INTERNALS__.invoke("probe_done", { report: JSON.stringify(report, null, 2) });
});
