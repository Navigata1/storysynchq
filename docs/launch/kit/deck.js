/* The deck: plays the house story with a voice, a ducked melody and a page-turn chime.
 *
 * Shared by all three landing pages. Plain script, no build step, works from file://.
 * Needs engine.js (window.SSYNC) and story.js (window.STORY). Loads voice.js on first play.
 *
 *   const deck = new Deck();
 *   deck.on("word", ({ page, word }) => …);
 *   button.onclick = () => deck.toggle();
 *
 * Events: state {playing, loading} · page {page, prev} · word {page, word} (-1 = none yet, words.length = all said)
 *         voice {page, speaking} · chime {page} · tick {page, t, length} · end {}
 *
 * A visitor can read a page in their own voice. The take stays in this page's memory:
 *   const take = await deck.record(0);  // throws {name: "NotAllowedError" | …} if there is no microphone
 *   take.level();                       // 0..1 while recording
 *   await take.stop();                  // true when the page now speaks in their voice
 *   deck.yours[0]                       // true · deck.resetVoice(0) puts the first voice back
 */
(() => {
  const KIT = document.currentScript.src.replace(/deck\.js.*$/, "");
  const DUCK = 0.25; // about -12 dB, the same factor the app uses
  const LEAD = 0.35; // breath before a page's voice starts, seconds
  const CHIME_TO_TURN = 0.75;

  const loadScript = (src) =>
    new Promise((ok, no) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = ok;
      s.onerror = () => no(new Error("could not load " + src));
      document.head.append(s);
    });

  const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer;

  class Deck {
    constructor(story = window.STORY) {
      // own copy of the pages: a recorded take changes a page's voice and word times
      this.story = { ...story, pages: story.pages.map((p) => ({ ...p })) };
      this._house = story.pages;
      this.yours = story.pages.map(() => false);
      this.page = 0;
      this.playing = false;
      this.loading = false;
      this.ended = false;
      this.silent = false; // true when audio could not start: the words still run on time
      this.levels = { voice: 1, music: 1, chime: 1 };
      this.pauses = story.pages.map(() => 0.9); // seconds between the last word and the chime
      this.moods = story.pages.map((p) => p.mood);
      this.pos = 0; // seconds into the page
      this.word = -1;
      this._on = {};
      this._buffers = [];
      this._chimed = false;
      this._raf = 0;
    }

    on(type, fn) {
      (this._on[type] ||= []).push(fn);
      return () => (this._on[type] = this._on[type].filter((f) => f !== fn));
    }
    _emit(type, detail = {}) {
      for (const fn of this._on[type] || []) fn(detail);
    }

    /** Seconds a page lasts: breath + voice + pause + chime. */
    length(i = this.page) {
      return LEAD + this.story.pages[i].voice + this.pauses[i] + CHIME_TO_TURN;
    }
    /** Seconds before page i starts, across the whole tape. */
    offset(i) {
      let t = 0;
      for (let k = 0; k < i; k++) t += this.length(k);
      return t;
    }
    get total() {
      return this.offset(this.story.pages.length);
    }
    /** Seconds from the start of the tape. */
    get time() {
      return this.offset(this.page) + this.pos;
    }

    async _open() {
      if (this.ctx) return;
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return void (this.silent = true);
      const ctx = (this.ctx = new C());
      const gain = (v, to) => {
        const g = ctx.createGain();
        g.gain.value = v;
        g.connect(to);
        return g;
      };
      this._out = gain(0.95, ctx.destination);
      this._voice = gain(this.levels.voice, this._out);
      this._duck = gain(1, this._out);
      this._music = gain(0.42 * this.levels.music, this._duck);
      this._chime = gain(0.5 * this.levels.chime, this._out);
      this._ana = ctx.createAnalyser();
      this._ana.fftSize = 512;
      this._voice.connect(this._ana);
      this._bed = new window.SSYNC.MusicBed(ctx, this._music, { seed: 7 });
    }

    async _load() {
      if (this._ready) return this._ready;
      this._ready = (async () => {
        if (!window.STORY_VOICE) await loadScript(KIT + "voice.js");
        this._buffers = await Promise.all(
          window.STORY_VOICE.map((b) => this.ctx.decodeAudioData(bytes(b)).catch(() => null)),
        );
        this._houseBuffers = [...this._buffers];
      })().catch(() => {
        this._ready = null;
      });
      return this._ready;
    }

    /** Call from a click or key press the first time. */
    async play(page) {
      if (typeof page === "number") this._set(page, 0);
      if (this.playing || this.loading) return;
      if (this.ended) this._set(0, 0);
      const start = (this._starts = (this._starts || 0) + 1);
      this.loading = true;
      this._emit("state", { playing: false, loading: true });
      try {
        await this._open();
        if (this.ctx) {
          await Promise.race([this.ctx.resume(), new Promise((r) => setTimeout(r, 700))]);
          await this._load();
        }
      } catch {
        this.silent = true;
      }
      if (start !== this._starts) return; // stopped before the voice was ready
      if (this.ctx && this.ctx.state !== "running") this.silent = true;
      else if (this.ctx) this.silent = false;
      this.loading = false;
      this.playing = true;
      this.ended = false;
      this._start();
      if (!this.silent) this._bed.start(this.moods[this.page] || "Hush");
      this._emit("state", { playing: true, loading: false });
      cancelAnimationFrame(this._raf);
      this._loop();
    }

    pause() {
      if (this.loading) {
        this._starts++;
        this.loading = false;
        return this._emit("state", { playing: false, loading: false });
      }
      if (!this.playing) return;
      this.playing = false;
      this._stopVoice();
      this._bed?.stop(0.5);
      cancelAnimationFrame(this._raf);
      clearTimeout(this._timer);
      this._emit("state", { playing: false, loading: false });
    }
    toggle() {
      return this.playing || this.loading ? this.pause() : this.play();
    }
    go(i) {
      const n = this.story.pages.length;
      this._set(Math.max(0, Math.min(n - 1, i)), 0);
    }
    next() {
      this.go(this.page + 1);
    }
    prev() {
      this.go(this.page - 1);
    }
    /** Jump to a number of seconds from the start of the tape. */
    seek(t) {
      let i = 0;
      while (i < this.story.pages.length - 1 && t >= this.length(i)) t -= this.length(i++);
      this._set(i, Math.max(0, Math.min(t, this.length(i) - 0.05)));
    }

    /** Levels 0..1 for voice, music, chime. */
    mix(levels) {
      Object.assign(this.levels, levels);
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._voice.gain.setTargetAtTime(this.levels.voice, t, 0.08);
      this._music.gain.setTargetAtTime(0.42 * this.levels.music, t, 0.08);
      this._chime.gain.setTargetAtTime(0.5 * this.levels.chime, t, 0.05);
    }
    /** Change a page's mood: Wonder Adventure Calm Joy Hush Rain Suspense Melancholy. */
    setMood(mood, page = this.page) {
      this.moods[page] = mood;
      if (this.playing && !this.silent && page === this.page) this._bed.setMood(mood, 1.2);
    }
    /** Seconds of quiet after the last word, 0..6. */
    setPause(seconds, page = this.page) {
      this.pauses[page] = Math.max(0, Math.min(6, seconds));
    }

    /** Voice loudness right now, 0..1. */
    level() {
      if (!this.playing) return 0;
      if (this.silent) return this.word >= 0 && this.word < this.story.pages[this.page].words.length ? 0.4 + 0.25 * Math.sin(performance.now() / 70) : 0;
      const a = (this._wave ||= new Uint8Array(this._ana.fftSize));
      this._ana.getByteTimeDomainData(a);
      let s = 0;
      for (const v of a) s += (v - 128) ** 2;
      return Math.min(1, Math.sqrt(s / a.length) / 34);
    }
    /** Is the melody dipped under the voice right now? */
    get ducked() {
      return this.playing && this._speaking === true;
    }
    /** A page's voice as n peaks 0..1, for drawing. Null until the voice has loaded. */
    peaks(page, n) {
      const b = this._buffers[page];
      if (!b) return null;
      const d = b.getChannelData(0);
      const step = Math.floor(d.length / n);
      const out = [];
      for (let i = 0; i < n; i++) {
        let m = 0;
        for (let k = i * step; k < (i + 1) * step; k += 8) m = Math.max(m, Math.abs(d[k]));
        out.push(m);
      }
      const top = Math.max(...out) || 1;
      return out.map((v) => v / top);
    }

    /** The chime that says turn the page: two small bells. */
    ring() {
      this._emit("chime", { page: this.page });
      if (this.silent || !this.ctx) return;
      const { ctx } = this;
      const bell = (f, at, v) => {
        for (const [ratio, level, decay] of [[1, 1, 1.5], [2.76, 0.34, 0.7], [5.4, 0.12, 0.35]]) {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.frequency.value = f * ratio;
          g.gain.setValueAtTime(0.0001, at);
          g.gain.exponentialRampToValueAtTime(v * level, at + 0.006);
          g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
          o.connect(g).connect(this._chime);
          o.start(at);
          o.stop(at + decay + 0.05);
        }
      };
      const t = ctx.currentTime + 0.01;
      bell(1046.5, t, 0.32);
      bell(1568, t + 0.17, 0.26);
    }

    /** Record a page in the visitor's own voice. Call from a click. Nothing is stored or sent. */
    async record(page = this.page) {
      this.pause();
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder || document.featurePolicy?.allowsFeature("microphone") === false)
        throw Object.assign(new Error("No microphone here"), { name: "NotSupportedError" });
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.pause(); // the story may have been started while the browser was asking
      await this._open();
      await this.ctx.resume();
      await this._load();
      const rec = new MediaRecorder(stream);
      const chunks = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      const tap = this.ctx.createMediaStreamSource(stream);
      const ana = this.ctx.createAnalyser();
      ana.fftSize = 512;
      tap.connect(ana);
      const wave = new Uint8Array(ana.fftSize);
      rec.start();
      let done;
      return {
        level: () => {
          ana.getByteTimeDomainData(wave);
          let s = 0;
          for (const v of wave) s += (v - 128) ** 2;
          return Math.min(1, Math.sqrt(s / wave.length) / 30);
        },
        stop: () =>
          (done ||= new Promise((ok) => {
            rec.onstop = async () => {
              for (const t of stream.getTracks()) t.stop();
              tap.disconnect();
              try {
                const raw = await new Blob(chunks, { type: rec.mimeType }).arrayBuffer();
                ok(this._takeVoice(page, await this.ctx.decodeAudioData(raw)));
              } catch {
                ok(false);
              }
            };
            rec.stop();
          })),
      };
    }
    /** Put the first narrator back on a page. */
    resetVoice(page = this.page) {
      if (this._houseBuffers) this._buffers[page] = this._houseBuffers[page];
      Object.assign(this.story.pages[page], { voice: this._house[page].voice, words: this._house[page].words });
      this.yours[page] = false;
      this._emit("take", { page, yours: false });
    }

    /* ---- inside ---- */
    /**
     * Trim the take, level it, and spread the page's words over the parts that hold sound.
     * `whole` leaves the sound as it is: for a voice that comes out of a file.
     */
    _takeVoice(page, buffer, whole = false) {
      const rate = buffer.sampleRate;
      const d = buffer.getChannelData(0);
      const hop = Math.round(rate * 0.02);
      const env = [];
      for (let i = 0; i + hop <= d.length; i += hop) {
        let s = 0;
        for (let k = i; k < i + hop; k++) s += d[k] * d[k];
        env.push(Math.sqrt(s / hop));
      }
      const top = Math.max(...env, 0);
      if (top < 0.004) return false; // silence: keep the narrator
      const on = env.map((v) => v > top * 0.09);
      const first = whole ? 0 : Math.max(0, on.indexOf(true) - 5);
      const last = whole ? env.length : Math.min(env.length, on.lastIndexOf(true) + 9);
      if (last - first < 15) return false;
      const cut = this.ctx.createBuffer(1, (last - first) * hop, rate);
      const out = cut.getChannelData(0);
      const lift = whole ? 1 : Math.min(8, 0.5 / Math.max(top * 1.6, 0.01));
      for (let i = 0; i < out.length; i++) out[i] = Math.max(-1, Math.min(1, d[first * hop + i] * lift));
      const voiced = [];
      for (let i = first; i < last; i++) if (on[i]) voiced.push(((i - first) * hop) / rate);
      const p = this.story.pages[page];
      const sizes = p.tokens.filter(([, w]) => w >= 0).map(([t]) => t.length + 1.5);
      const all = sizes.reduce((a, b) => a + b, 0);
      let sum = 0;
      const at = (f) => voiced[Math.min(voiced.length - 1, Math.floor(f * voiced.length))];
      p.words = sizes.map((n) => [at(sum / all), at((sum += n) / all)]);
      p.voice = cut.duration;
      this._buffers[page] = cut;
      this.yours[page] = true;
      this._emit("take", { page, yours: true });
      return true;
    }
    _set(page, pos) {
      const prev = this.page;
      this._stopVoice();
      this.page = page;
      this.pos = pos;
      this.ended = false;
      this._chimed = false;
      this._say(-1);
      if (prev !== page) this._emit("page", { page, prev });
      if (this.playing) {
        if (!this.silent) this._bed.setMood(this.moods[page] || "Hush", 1.6);
        this._start();
      }
      this._emit("tick", { page, t: this.pos, length: this.length() });
    }
    _now() {
      return this.silent || !this.ctx ? performance.now() / 1000 : this.ctx.currentTime;
    }
    _start() {
      this._zero = this._now() - this.pos;
      const buffer = this._buffers[this.page];
      const into = this.pos - LEAD;
      if (this.silent || !buffer || into >= buffer.duration) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(this._voice);
      src.start(this.ctx.currentTime + Math.max(0, -into), Math.max(0, into));
      this._src = src;
    }
    _stopVoice() {
      try {
        this._src?.stop();
      } catch {}
      this._src = null;
      this._speak(false);
    }
    _speak(on) {
      if (this._speaking === on) return;
      this._speaking = on;
      if (this.ctx) this._duck.gain.setTargetAtTime(on ? DUCK : 1, this.ctx.currentTime, 0.2);
      this._emit("voice", { page: this.page, speaking: on });
    }
    _say(word) {
      if (this.word === word) return;
      this.word = word;
      this._emit("word", { page: this.page, word });
    }
    _loop() {
      if (!this.playing) return;
      this._step();
      if (!this.playing) return;
      // a hidden tab gets no animation frames, but the story must keep going
      clearTimeout(this._timer);
      if (document.hidden) this._timer = setTimeout(() => this._loop(), 200);
      else {
        this._raf = requestAnimationFrame(() => this._loop());
        this._timer = setTimeout(() => (cancelAnimationFrame(this._raf), this._loop()), 400);
      }
    }
    _step() {
      const p = this.story.pages[this.page];
      this.pos = this._now() - this._zero;
      const t = this.pos - LEAD;
      this._speak(t > -0.15 && t < p.voice);
      let w = -1;
      if (t >= p.voice + 0.25) w = p.words.length;
      else if (t >= 0) for (let i = 0; i < p.words.length && p.words[i][0] <= t; i++) w = i;
      this._say(w);
      const quiet = LEAD + p.voice + this.pauses[this.page];
      const last = this.page === this.story.pages.length - 1;
      if (!this._chimed && !last && this.pos >= quiet) {
        this._chimed = true;
        this.ring();
      }
      this._emit("tick", { page: this.page, t: this.pos, length: this.length() });
      if (this.pos < this.length()) return;
      if (!last) return this._set(this.page + 1, 0);
      this.pause();
      this.ended = true;
      this._emit("end");
    }
  }

  /** A page's sentence as word spans. Pair with the "word" event: words before = said, equal = now. */
  Deck.words = (page) =>
    page.tokens
      .map(([t, w]) => (w < 0 ? t : `<span data-w="${w}">${t.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</span>`))
      .join(" ");
  /** Light the words inside root. */
  Deck.light = (root, word) => {
    for (const s of root.querySelectorAll("[data-w]")) {
      const w = +s.dataset.w;
      s.classList.toggle("now", w === word);
      s.classList.toggle("said", w < word);
    }
  };
  Deck.KIT = KIT;
  Deck.loadScript = loadScript;
  window.Deck = Deck;
})();
