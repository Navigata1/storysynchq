/**
 * The tape deck behind the front page: it reads a story page by page, with a melody that dips
 * under the voice, a chime when it is time to turn, and the time of every word.
 *
 * Two buses into one AudioContext, as in `src/lib/audio/engine.ts`, and the same melody
 * (`MusicBed`). It keeps its own small graph because it needs what the reader's engine does not
 * offer: a meter on the voice, a chime, and a visitor's take put in the place of a page's voice.
 *
 * Nothing is fetched until `play()` or `record()`. The first page's voice is enough to start; the
 * others arrive while it is being read. Where there is no sound at all, the words still run in time.
 */
import type { MusicBed } from "@/lib/audio/music";
import type { MoodName } from "@/lib/audio/moods";
import { NarrationRecorder } from "@/lib/audio/recorder";
import { tokensOf, type Story, type StoryPage, type WordTime } from "./story";

const DUCK = 0.25; // about -12 dB, the reader's own factor (DUCK_FACTOR in lib/audio/engine.ts)
const LEAD = 0.35; // a breath before the voice starts
const PAUSE = 0.9; // quiet between the last word and the chime
const CHIME_TO_TURN = 0.75;
const PATIENCE = 6000; // ms a page waits for its voice on a bad connection
const MELODY = 0.42;
const CHIME = 0.5;

export interface DeckEvents {
  /** Started, stopped or loading. */
  state: undefined;
  page: { page: number; from: number };
  /** The word being read; -1 before the first one, and one past the last when the page is read out. */
  word: { page: number; word: number };
  /** Every frame while it plays. */
  tick: undefined;
  /** A page got a new voice, or its first one back. */
  take: { page: number };
  end: undefined;
}

type Listener<K extends keyof DeckEvents> = (detail: DeckEvents[K]) => void;

/** An open microphone. */
export interface Take {
  /** How loud it is in the room right now, 0 to 1. */
  level(): number;
  /** Close the microphone and put the take on its page. False when nothing could be heard. */
  stop(): Promise<boolean>;
  /** Close the microphone and keep nothing. */
  cancel(): void;
}

interface OwnVoice {
  buffer: AudioBuffer;
  words: WordTime[];
}

interface Graph {
  ctx: AudioContext;
  voice: GainNode;
  duck: GainNode;
  music: GainNode;
  chime: GainNode;
  meter: AnalyserNode;
}

export class Deck {
  page = 0;
  playing = false;
  loading = false;
  /** Sound could not start: the words run on their own clock. */
  silent = false;
  word = -1;
  readonly moods: MoodName[];

  private readonly pages: StoryPage[];
  private readonly listeners: { [K in keyof DeckEvents]: Set<Listener<K>> } = {
    state: new Set(),
    page: new Set(),
    word: new Set(),
    tick: new Set(),
    take: new Set(),
    end: new Set(),
  };
  private readonly levels = { voice: 1, music: 1 };
  private readonly house = new Map<number, AudioBuffer>();
  private readonly coming = new Map<number, Promise<void>>();
  private readonly own = new Map<number, OwnVoice>();
  private graph: Graph | null = null;
  private bed: MusicBed | null = null;
  private source: AudioBufferSourceNode | null = null;
  private speaking = false;
  private chimed = false;
  private ended = false;
  /** Seconds into the page, and the clock's reading at its start. */
  private pos = 0;
  private zero = 0;
  /** Playing, but this page's voice is still on its way: the page waits for it. */
  private waiting = false;
  /** This page has waited long enough: its words run without a voice. Turning to it again asks again. */
  private mute = false;
  private visits = 0;
  /** Ends the wait for a voice when the tape moves on. */
  private turned: () => void = () => {};
  private starts = 0;
  private frame = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(story: Story) {
    this.pages = story.pages;
    this.moods = story.pages.map((p) => p.mood);
  }

  on<K extends keyof DeckEvents>(type: K, listener: Listener<K>): () => void {
    this.listeners[type].add(listener);
    return () => void this.listeners[type].delete(listener);
  }

  private emit<K extends keyof DeckEvents>(type: K, detail: DeckEvents[K]): void {
    for (const listener of this.listeners[type]) listener(detail);
  }

  get last(): number {
    return this.pages.length - 1;
  }

  /** Is this page read by the visitor? */
  isYours(page: number): boolean {
    return this.own.has(page);
  }

  private words(page: number): readonly WordTime[] {
    return this.own.get(page)?.words ?? this.pages[page].words;
  }

  private seconds(page: number): number {
    return this.own.get(page)?.buffer.duration ?? this.pages[page].seconds;
  }

  private voiceOf(page: number): AudioBuffer | undefined {
    return this.own.get(page)?.buffer ?? this.house.get(page);
  }

  /** How long a page lasts: breath, voice, quiet, chime. */
  private length(page: number): number {
    return LEAD + this.seconds(page) + PAUSE + CHIME_TO_TURN;
  }

  private before(page: number): number {
    let sum = 0;
    for (let i = 0; i < page; i++) sum += this.length(i);
    return sum;
  }

  /** Seconds since the start of the tape. */
  get time(): number {
    return this.before(this.page) + this.pos;
  }

  get total(): number {
    return this.before(this.pages.length);
  }

  /* ---------- playing ---------- */

  /** Call from a press the first time: browsers open sound only then. */
  async play(page?: number): Promise<void> {
    if (page !== undefined) this.set(page);
    if (this.playing || this.loading) return;
    if (this.ended) this.set(0);
    const start = ++this.starts;
    this.loading = true;
    this.emit("state", undefined);
    const graph = this.open();
    if (graph) {
      await wake(graph.ctx); // asked for at once, inside the press
      if (start === this.starts && graph.ctx.state === "running") await this.ready(graph);
    }
    if (start !== this.starts) return; // stopped before the voice was ready
    // looked at now, because the sound can be taken away again while the voice is on its way
    this.silent = graph?.ctx.state !== "running";
    this.loading = false;
    this.playing = true;
    this.ended = false;
    this.begin();
    if (!this.silent) this.bed?.start(this.moods[this.page]);
    this.emit("state", undefined);
    cancelAnimationFrame(this.frame);
    this.loop();
  }

  pause(): void {
    if (this.loading) {
      this.starts++;
      this.loading = false;
      this.emit("state", undefined);
      return;
    }
    if (!this.playing) return;
    this.playing = false;
    this.waiting = false;
    this.quiet();
    this.bed?.stop(0.5);
    cancelAnimationFrame(this.frame);
    clearTimeout(this.timer);
    this.emit("state", undefined);
  }

  go(page: number): void {
    this.set(Math.max(0, Math.min(this.last, page)));
  }

  /** Levels from 0 to 1. */
  mix(levels: { voice?: number; music?: number }): void {
    Object.assign(this.levels, levels);
    if (!this.graph) return;
    const { ctx, voice, music } = this.graph;
    voice.gain.setTargetAtTime(this.levels.voice, ctx.currentTime, 0.08);
    music.gain.setTargetAtTime(MELODY * this.levels.music, ctx.currentTime, 0.08);
  }

  setMood(mood: MoodName, page: number): void {
    this.moods[page] = mood;
    if (this.playing && !this.silent && page === this.page) this.bed?.setMood(mood, 1.2);
  }

  /** How loud the voice is right now, 0 to 1. */
  level(): number {
    if (!this.playing) return 0;
    if (this.silent || !this.graph) {
      const reading = this.word >= 0 && this.word < this.words(this.page).length;
      return reading ? 0.4 + 0.25 * Math.sin(performance.now() / 70) : 0;
    }
    return Math.min(1, loudness(this.graph.meter) / 0.266);
  }

  /** A visitor's take as `n` peaks from 0 to 1, for drawing. */
  peaks(page: number, n: number): number[] | null {
    const own = this.own.get(page);
    if (!own) return null;
    const data = own.buffer.getChannelData(0);
    const step = Math.floor(data.length / n);
    const peaks = Array.from({ length: n }, (_, i) => {
      let most = 0;
      for (let k = i * step; k < (i + 1) * step; k += 8) most = Math.max(most, Math.abs(data[k]));
      return most;
    });
    const top = Math.max(...peaks) || 1;
    return peaks.map((p) => p / top);
  }

  /** Stop everything and let the sound hardware go. The deck can be played again afterwards. */
  dispose(): void {
    this.pause();
    this.bed?.dispose();
    this.bed = null;
    this.graph?.ctx.close().catch(() => {});
    this.graph = null;
  }

  /* ---------- your own voice ---------- */

  /** Open the microphone for a page. Rejects with the recorder's reason when it cannot. Nothing is stored or sent. */
  async record(page: number): Promise<Take> {
    this.pause();
    const recorder = new NarrationRecorder();
    try {
      await recorder.start();
      this.pause(); // the story may have been started while the browser was asking
      const graph = this.open();
      const input = recorder.input;
      if (!graph || !input) throw new Error("This browser has no sound to record with.");
      await wake(graph.ctx);
      const tap = graph.ctx.createMediaStreamSource(input);
      const ear = graph.ctx.createAnalyser();
      ear.fftSize = 512;
      tap.connect(ear);
      return {
        level: () => Math.min(1, loudness(ear) / 0.235),
        stop: async () => {
          try {
            const { blob } = await recorder.stop();
            return this.keep(page, await graph.ctx.decodeAudioData(await blob.arrayBuffer()));
          } catch {
            return false;
          } finally {
            recorder.cancel(); // does nothing when all went well
            tap.disconnect();
          }
        },
        cancel: () => {
          recorder.cancel();
          tap.disconnect();
        },
      };
    } catch (reason) {
      recorder.cancel(); // whatever went wrong, the microphone does not stay open
      throw reason;
    }
  }

  /** Give a page its first voice back. */
  forget(page: number): void {
    this.own.delete(page);
    if (page === this.page) this.set(page); // another reading, another clock: start the page over
    this.emit("take", { page });
  }

  /** Trim the take, level it, and spread the page's words over the parts that hold sound. */
  private keep(page: number, take: AudioBuffer): boolean {
    if (!this.graph) return false;
    const rate = take.sampleRate;
    const data = take.getChannelData(0);
    const hop = Math.round(rate * 0.02);
    const loud: number[] = [];
    for (let i = 0; i + hop <= data.length; i += hop) {
      let sum = 0;
      for (let k = i; k < i + hop; k++) sum += data[k] * data[k];
      loud.push(Math.sqrt(sum / hop));
    }
    // the loudest fifth of a second does not count: a knock on the table is not the reader
    const top = [...loud].sort((a, b) => b - a)[Math.min(10, loud.length - 1)] ?? 0;
    if (top < 0.004) return false; // silence: the first voice stays
    const heard = loud.map((v) => v > top * 0.09);
    const first = Math.max(0, heard.indexOf(true) - 5);
    const end = Math.min(loud.length, heard.lastIndexOf(true) + 9);
    if (end - first < 15) return false;

    const buffer = this.graph.ctx.createBuffer(1, (end - first) * hop, rate);
    const out = buffer.getChannelData(0);
    const lift = Math.min(8, 0.5 / Math.max(top * 1.6, 0.01));
    for (let i = 0; i < out.length; i++) out[i] = Math.max(-1, Math.min(1, data[first * hop + i] * lift));

    const spoken: number[] = [];
    for (let i = first; i < end; i++) if (heard[i]) spoken.push(((i - first) * hop) / rate);
    const at = (part: number) => spoken[Math.min(spoken.length - 1, Math.floor(part * spoken.length))];
    const sizes = tokensOf(this.pages[page].text).filter((t) => t.word >= 0).map((t) => t.text.length + 1.5);
    const all = sizes.reduce((a, b) => a + b, 0);
    let sum = 0;
    const words = sizes.map((size): WordTime => [at(sum / all), at((sum += size) / all)]);

    this.own.set(page, { buffer, words });
    if (page === this.page) this.set(page);
    this.emit("take", { page });
    return true;
  }

  /* ---------- inside ---------- */

  /** The sound graph, made on the first press. Null where the browser has none. */
  private open(): Graph | null {
    if (this.graph) return this.graph;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    const ctx = new Ctor();
    const gain = (value: number, to: AudioNode) => {
      const node = ctx.createGain();
      node.gain.value = value;
      node.connect(to);
      return node;
    };
    const out = gain(0.95, ctx.destination);
    const voice = gain(this.levels.voice, out);
    const duck = gain(1, out);
    const music = gain(MELODY * this.levels.music, duck);
    const chime = gain(CHIME, out);
    const meter = ctx.createAnalyser();
    meter.fftSize = 512;
    voice.connect(meter);
    // a phone call takes the sound away; a slow loudspeaker brings it late
    ctx.onstatechange = () => {
      if (!this.playing && !this.loading) return;
      if (ctx.state !== "running") void ctx.resume().catch(() => {});
      else if (this.playing && this.silent) {
        this.pause();
        void this.play(); // from the same place, now with the voice
      }
    };
    return (this.graph = { ctx, voice, duck, music, chime, meter });
  }

  /** The melody, and the voice of the page the tape is at, also when it was turned meanwhile. */
  private async ready(graph: Graph): Promise<void> {
    const melody = this.fetchMelody(graph);
    let page: number;
    do {
      page = this.page;
      await this.arrive(page);
    } while (page !== this.page);
    // the others are fetched ahead; the one that would not come is asked for at its next visit
    for (let i = 0; i < this.pages.length; i++) if (i !== page || !this.mute) void this.fetchVoice(i);
    await Promise.race([melody, wait(700)]); // they start together if they can
  }

  /** The melody comes in when it is here. Without it the story is still read. */
  private async fetchMelody(graph: Graph): Promise<void> {
    if (this.bed) return;
    try {
      const { MusicBed } = await import("@/lib/audio/music");
      if (this.graph !== graph || this.bed) return;
      this.bed = new MusicBed(graph.ctx, graph.music, { seed: 7 });
      if (this.playing && !this.silent) this.bed.start(this.moods[this.page]);
    } catch {
      /* no melody this time */
    }
  }

  /** Wait for the voice of the page the tape is at, but not for ever: the words can run without it. */
  private async arrive(page: number): Promise<void> {
    if (this.voiceOf(page)) return;
    const visit = this.visits;
    const moved = new Promise<void>((done) => (this.turned = done));
    await Promise.race([this.fetchVoice(page), wait(PATIENCE), moved]);
    if (visit !== this.visits || this.voiceOf(page)) return;
    this.mute = true;
    this.coming.delete(page); // if it still comes, good; the next visit asks anew
  }

  /** Fetch a page's voice, once at a time. One that fails is asked for again the next time it is needed. */
  private fetchVoice(page: number): Promise<void> {
    const { graph } = this;
    if (!graph || this.voiceOf(page)) return Promise.resolve();
    let coming = this.coming.get(page);
    if (!coming) {
      coming = (async () => {
        try {
          const answer = await fetch(this.pages[page].audioUrl);
          if (!answer.ok) return;
          this.house.set(page, await graph.ctx.decodeAudioData(await answer.arrayBuffer()));
        } catch {
          /* offline, or a browser without this codec: the words still run */
        } finally {
          if (this.coming.get(page) === coming) this.coming.delete(page);
        }
      })();
      this.coming.set(page, coming);
    }
    return coming;
  }

  private set(page: number): void {
    const from = this.page;
    this.quiet();
    this.page = page;
    this.pos = 0;
    this.ended = false;
    this.chimed = false;
    this.waiting = false;
    this.mute = false;
    this.visits++;
    this.turned();
    this.say(-1);
    if (from !== page) this.emit("page", { page, from });
    if (this.page !== page) return; // a listener sent the tape somewhere else
    if (this.playing) {
      void this.graph?.ctx.resume().catch(() => {}); // a press on Turn may wake it, if it had fallen silent
      if (!this.silent) this.bed?.setMood(this.moods[page], 1.6);
      this.begin();
    }
    this.emit("tick", undefined);
  }

  private now(): number {
    return this.silent || !this.graph ? performance.now() / 1000 : this.graph.ctx.currentTime;
  }

  /** Start the page's voice from where the tape is, once it is here. */
  private begin(): void {
    this.zero = this.now() - this.pos;
    this.waiting = false;
    if (this.silent || !this.graph) return;
    const { page } = this;
    const buffer = this.voiceOf(page);
    if (!buffer) {
      if (this.mute) return;
      const visit = this.visits;
      this.waiting = true;
      void this.arrive(page).then(() => {
        if (this.waiting && this.playing && visit === this.visits) this.begin();
      });
      return;
    }
    const into = this.pos - LEAD;
    if (into >= buffer.duration) return;
    const source = this.graph.ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.graph.voice);
    source.start(this.graph.ctx.currentTime + Math.max(0, -into), Math.max(0, into));
    this.source = source;
  }

  private quiet(): void {
    try {
      this.source?.stop();
    } catch {
      /* it had not started */
    }
    this.source = null;
    this.speak(false);
  }

  private speak(on: boolean): void {
    if (this.speaking === on) return;
    this.speaking = on;
    if (this.graph) this.graph.duck.gain.setTargetAtTime(on ? DUCK : 1, this.graph.ctx.currentTime, 0.2);
  }

  private say(word: number): void {
    if (this.word === word) return;
    this.word = word;
    this.emit("word", { page: this.page, word });
  }

  private loop(): void {
    if (!this.playing) return;
    this.step();
    if (!this.playing) return;
    // a hidden tab gets no animation frames, but the story must keep going
    clearTimeout(this.timer);
    if (document.hidden) {
      this.timer = setTimeout(() => this.loop(), 200);
      return;
    }
    this.frame = requestAnimationFrame(() => this.loop());
    this.timer = setTimeout(() => {
      cancelAnimationFrame(this.frame);
      this.loop();
    }, 400);
  }

  private step(): void {
    if (this.waiting) {
      this.zero = this.now() - this.pos;
      return;
    }
    const words = this.words(this.page);
    const seconds = this.seconds(this.page);
    this.pos = this.now() - this.zero;
    const t = this.pos - LEAD;
    this.speak(t > -0.15 && t < seconds);
    let word = -1;
    if (t >= seconds + 0.25) word = words.length;
    else if (t >= 0) while (word + 1 < words.length && words[word + 1][0] <= t) word++;
    this.say(word);
    const isLast = this.page === this.last;
    if (!this.chimed && !isLast && this.pos >= LEAD + seconds + PAUSE) {
      this.chimed = true;
      this.ring();
    }
    this.emit("tick", undefined);
    if (this.pos < this.length(this.page)) return;
    if (!isLast) return this.set(this.page + 1);
    this.pause();
    this.ended = true;
    this.emit("end", undefined);
  }

  /** Time to turn the page: two small bells. */
  private ring(): void {
    if (this.silent || !this.graph) return;
    const { ctx, chime } = this.graph;
    const bell = (pitch: number, at: number, strength: number) => {
      for (const [ratio, level, decay] of [[1, 1, 1.5], [2.76, 0.34, 0.7], [5.4, 0.12, 0.35]]) {
        const tone = ctx.createOscillator();
        const gain = ctx.createGain();
        tone.frequency.value = pitch * ratio;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(strength * level, at + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + decay);
        tone.connect(gain).connect(chime);
        tone.start(at);
        tone.stop(at + decay + 0.05);
      }
    };
    const t = ctx.currentTime + 0.01;
    bell(1046.5, t, 0.32);
    bell(1568, t + 0.17, 0.26);
  }
}

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** Ask for sound. A browser that never answers must not hold anything up. */
const wake = (ctx: AudioContext) => Promise.race([ctx.resume().catch(() => {}), wait(700)]);

const waves = new WeakMap<AnalyserNode, Uint8Array<ArrayBuffer>>();

/** What an analyser hears right now, as RMS from 0 to 1. */
function loudness(ear: AnalyserNode): number {
  let wave = waves.get(ear);
  if (!wave) waves.set(ear, (wave = new Uint8Array(ear.fftSize)));
  ear.getByteTimeDomainData(wave);
  let sum = 0;
  for (const v of wave) sum += (v - 128) ** 2;
  return Math.sqrt(sum / wave.length) / 128;
}
