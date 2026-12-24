// Five faults in WebKitGTK's sound tools: 1 to 4 measured on Arch with 2.54, 5 on Ubuntu 24.04
// (see ../../README.md):
//
// 1. Fed by the microphone directly, MediaRecorder writes an empty file. Fed the same sound by way
//    of the audio graph, it works. So the app gets the microphone through the graph.
//    The change goes on the prototype: WebKit may hand out a new mediaDevices object later.
const open = window.MediaDevices?.prototype.getUserMedia;
if (open) {
  MediaDevices.prototype.getUserMedia = async function (wanted) {
    const microphone = await open.call(this, wanted);
    const graph = new AudioContext();
    const out = graph.createMediaStreamDestination();
    graph.createMediaStreamSource(microphone).connect(out);
    const [track] = out.stream.getAudioTracks();
    const stop = track.stop.bind(track);
    track.stop = () => {
      stop();
      microphone.getTracks().forEach((t) => t.stop()); // the light on the microphone goes out
      graph.close();
    };
    return out.stream;
  };
}
// 2. Its AAC files state the wrong length, and a page read by one never turns. Recorded as Opus
//    instead, the take goes through the app's own AAC encoder, which writes the length correctly.
const supported = window.MediaRecorder?.isTypeSupported.bind(MediaRecorder);
if (supported) MediaRecorder.isTypeSupported = (type) => !type.startsWith("audio/mp4") && supported(type);

// 3. The AAC encoder gives every packet cut from one slice of sound the slice's own timestamp, so
//    46 packets claim the same instant. AAC-LC packets always hold 1024 samples: count them.
// 5. On Ubuntu it once said it was finished with a second of sound still to come, and the app closed
//    the file without it. The same count tells when a voice is whole. If the rest never arrives the
//    encoder fails, and the app saves the voice as WAV: a bigger file, with every word in it.
const Encoder = window.AudioEncoder;
if (Encoder) {
  window.AudioEncoder = class extends Encoder {
    constructor({ output, error }) {
      const clock = { packets: 0, heard: 0, rate: 48000, aac: false };
      super({
        error,
        output(chunk, meta) {
          if (!clock.aac) return output(chunk, meta);
          const data = new Uint8Array(chunk.byteLength);
          chunk.copyTo(data);
          const at = (n) => Math.round((n * 1024 * 1e6) / clock.rate);
          const timestamp = at(clock.packets++);
          output(new EncodedAudioChunk({ type: chunk.type, timestamp, duration: at(clock.packets) - timestamp, data }), meta);
        },
      });
      this.clock = clock;
    }
    configure(config) {
      Object.assign(this.clock, { packets: 0, heard: 0, rate: config.sampleRate, aac: config.codec === "mp4a.40.2" });
      super.configure(config);
    }
    encode(sound) {
      this.clock.heard += sound.numberOfFrames / sound.sampleRate;
      super.encode(sound);
    }
    async flush() {
      await super.flush();
      const { clock } = this;
      const missing = () => clock.aac && clock.packets < Math.floor((clock.heard * clock.rate) / 1024);
      for (const end = Date.now() + 5000; missing() && Date.now() < end; ) await new Promise((ok) => setTimeout(ok, 20));
      if (missing()) throw new DOMException("Part of the voice never came back", "EncodingError");
    }
  };
}

// 4. A sound played through the audio graph can reach its end without ever saying "ended", and a
//    storybook turns its page on that word. If the sound has stopped at its end, say it.
const connect = AudioContext.prototype.createMediaElementSource;
AudioContext.prototype.createMediaElementSource = function (player) {
  let told = false, place = -1, still = 0;
  player.addEventListener("ended", () => (told = true));
  player.addEventListener("play", () => ((told = false), (still = 0)));
  setInterval(() => {
    const { currentTime, duration, paused, ended } = player;
    const atEnd = ended || (!paused && duration - currentTime < 0.35);
    still = atEnd && currentTime === place ? still + 1 : 0;
    place = currentTime;
    if (still >= 3 && !told) player.dispatchEvent(new Event("ended"));
  }, 120);
  return connect.call(this, player);
};
