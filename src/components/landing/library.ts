/**
 * One story, seen from three places on the front page:
 *
 *   the table    the whole story, once the bag is off the rail
 *   the sheet    page one, big enough to read from, and to record
 *   the crayons  page five, under a feeling you pick
 *
 * They share one deck and this one object, so no two of them can disagree about what is playing.
 * Components read it with `useLibrary` (LibraryPage.tsx); what moves every frame listens to the deck.
 */
import type { MoodName } from "@/lib/audio/moods";
import { Deck, type Take } from "./deck";
import type { Story } from "./story";

/** The page the crayons play. */
export const FEEL = 4;

/** What the line under the red key says. */
export type Says = "invite" | "asking" | "listening" | "kept" | "silent" | "no-microphone" | "restored";

/** A leaf on its way over the gutter. */
export interface Turn {
  id: number;
  /** The page it turns away from, or the closed cover when the book has just landed on the table. */
  from: number | "cover";
  to: number;
  /** The word reached on the page before: it stays lit on the leaf that carries that page over. */
  lit: number;
  /** The leaf is down, and waits for the picture under it. */
  landed: boolean;
}

export interface Making {
  title: string;
  cover: string;
}

/** Things whose being on screen decides whether the Stop along the bottom is needed. */
export type Seen = "wall" | "go" | "hear" | "record" | `crayon-${MoodName}`;

export const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The length of a turn, in milliseconds. */
const A_TURN = 750;

export class Library {
  readonly deck: Deck;

  /** Is the bag off the rail? `opened` stays true once it has been. */
  out = false;
  opened = false;
  /** The story was read to its end. */
  done = false;
  /** The page the book is open at. */
  openAt = 0;
  turn: Turn | null = null;
  /** The microphone is open. */
  taping = false;
  says: Says = "invite";
  /** The unmade bag that was pressed: the kitchen table shows how that very story gets made. */
  making: Making | null = null;

  private readonly listeners = new Set<() => void>();
  /** A page read on its own, from the sheet or a crayon; it stops where the page ends. */
  private alone: number | null = null;
  private take: Take | null = null;
  /** The browser is showing its microphone question, or the last take is being kept. */
  private asking = false;
  private takeStartedAt = 0;
  /** Counts how often the page was left, so that what was still being waited for then is dropped. */
  private left = 0;
  private readonly seen = new Set<Seen>(["wall"]);
  private readonly names = new Map<Element, Seen>();
  private observer: IntersectionObserver | null = null;
  private turns = 0;
  private lit = -1;
  private leftOff = -1;
  /** A move made by hand, not by the story. */
  private hands = false;
  private turnedAt = -A_TURN;
  private pressed: { x: number; y: number } | null = null;
  private settling: { until: number; at: Library["pressed"] } | null = null;

  constructor(story: Story) {
    this.deck = new Deck(story);
    this.deck.on("state", () => {
      if (this.take && this.deck.playing) {
        this.deck.pause();
        void this.endTake(true);
      }
      this.changed();
    });
    this.deck.on("page", ({ page }) => this.paged(page));
    this.deck.on("word", ({ word }) => {
      if (word < 0) this.leftOff = this.lit;
      this.lit = word;
      this.changed();
    });
    this.deck.on("take", () => this.changed());
    this.deck.on("end", () => {
      this.done = true;
      this.changed();
    });
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  private changed(): void {
    for (const listener of this.listeners) listener();
  }

  /** Playing, or about to. */
  get on(): boolean {
    return this.deck.playing || this.deck.loading;
  }

  /** The word being read on a page, or -1. */
  wordOn(page: number): number {
    return this.deck.page === page ? this.deck.word : -1;
  }

  /* ---------- the table ---------- */

  takeDown(): void {
    if (this.out) return;
    this.settle();
    const startOver = this.alone !== null || this.deck.page === this.deck.last;
    this.alone = null;
    if (startOver) this.byHand(() => this.deck.go(0));
    this.read();
    this.out = this.opened = true;
    this.done = false;
    this.openAt = this.deck.page;
    this.turn = still() ? null : this.newTurn("cover", this.deck.page);
    this.seen.add("go"); // it is on its way up
    // in a very low window it does not arrive, and an observer says nothing about what stays out of sight
    setTimeout(() => this.lookAgain("go"), 700);
    this.changed();
  }

  hangUp(): void {
    if (!this.out) return;
    this.settle();
    this.deck.pause(); // the tape stays where you stopped it
    this.out = false;
    this.turn = null;
    this.changed();
  }

  /** The player's red key. */
  playOrStop(): void {
    if (this.on) this.deck.pause();
    else this.readOn(this.deck.page === this.deck.last ? 0 : undefined); // the back cover plays from the front
  }

  /** The table's own keys read the whole story, from wherever the tape is. */
  readOn(page?: number): void {
    this.alone = null;
    this.read(page);
  }

  /**
   * The page turns by itself after the chime. A Turn pressed at that moment means the turn that is
   * already happening, so the first press within its length is taken as that one. A second press is
   * a second turn, two quick presses at any other time are two turns, and Back always goes back.
   */
  turnBy(n: 1 | -1): void {
    const to = this.deck.page + n;
    if (to < 0 || to > this.deck.last) return;
    const late = n > 0 && performance.now() - this.turnedAt < A_TURN;
    this.turnedAt = -A_TURN;
    if (late) return;
    this.alone = null;
    this.byHand(() => this.deck.go(to));
  }

  /** The leaf has reached the other side. */
  land(turn: Turn): void {
    if (this.turn?.id !== turn.id) return;
    this.turn = { ...this.turn, landed: true };
    this.changed();
  }

  /** The picture under the leaf can be seen: take the leaf away. */
  clear(turn: Turn): void {
    if (this.turn?.id !== turn.id) return;
    this.turn = null;
    this.changed();
  }

  private newTurn(from: Turn["from"], to: number): Turn {
    return { id: ++this.turns, from, to, lit: this.leftOff, landed: false };
  }

  private paged(page: number): void {
    if (!this.hands && this.deck.playing) this.turnedAt = performance.now();
    this.done = false;
    if (this.alone !== null && page !== this.alone) {
      // that page is over; if you have gone to watch at the table by now, the story simply goes on
      const atSheet = this.seen.has("record") || this.seen.has("hear");
      if (!this.out || !this.seen.has("wall") || atSheet) {
        const { alone } = this;
        this.deck.pause();
        this.byHand(() => this.deck.go(alone));
        return;
      }
      this.alone = null;
    }
    if (page !== this.openAt) {
      const turns = this.out && this.seen.has("wall") && !still();
      this.turn = turns ? this.newTurn(this.openAt, page) : null;
      this.openAt = page;
    }
    this.changed();
  }

  /** Start reading, here or at a page. While the voice is still loading, a second press only moves the tape. */
  private read(page?: number): void {
    this.byHand(() => void this.deck.play(page));
  }

  private byHand(move: () => void): void {
    this.hands = true;
    move();
    this.hands = false;
  }

  /* ---------- the sheet: page one in your voice ---------- */

  /** Read one page out loud and stop there. */
  private readAlone(page: number): void {
    this.alone = page;
    this.read(page);
  }

  hearPageOne(): void {
    if (this.on && this.deck.page === 0) this.deck.pause();
    else this.readAlone(0);
  }

  /** The red key: open the microphone, or close it and play the take. */
  recordOrStop(): void {
    if (!this.taping) void this.startTake();
    // the second half of a double click is not an ending
    else if (performance.now() - this.takeStartedAt > 500) void this.endTake(false);
  }

  forgetTake(): void {
    if (this.deck.page === 0) this.deck.pause();
    this.says = "restored";
    this.deck.forget(0);
  }

  /** How loud the room is while the microphone is open. */
  hearing(): number {
    return this.take?.level() ?? 0;
  }

  private async startTake(): Promise<void> {
    if (this.asking) return;
    const { left } = this;
    this.asking = true;
    this.says = "asking";
    this.changed();
    try {
      this.take = await this.deck.record(0);
    } catch {
      this.says = "no-microphone";
      this.changed();
      return;
    } finally {
      this.asking = false;
    }
    if (left !== this.left) return this.putAway(); // nobody is here any more: close the microphone again
    this.takeStartedAt = performance.now();
    this.byHand(() => this.deck.go(0)); // no word stays lit from the last time
    this.taping = true;
    this.says = "listening";
    this.changed();
  }

  /** Close the microphone, keep what was read, then play: the take itself, or whatever was pressed instead. */
  private async endTake(movedOn: boolean): Promise<void> {
    const { take, left } = this;
    if (!take) return;
    this.take = null;
    this.asking = true;
    const heard = await take.stop();
    this.asking = false;
    if (left !== this.left) return;
    this.taping = false;
    this.says = heard ? "kept" : "silent";
    this.changed();
    if (movedOn) void this.deck.play();
    else if (heard) this.readAlone(0);
  }

  /* ---------- the crayons: page five under a feeling ---------- */

  get mood(): MoodName {
    return this.deck.moods[FEEL];
  }

  /** Press a crayon: hear page five under it; press the one that is playing to stop. */
  feel(mood: MoodName): void {
    const here = this.on && this.deck.page === FEEL;
    if (here && this.mood === mood) return this.deck.pause();
    this.deck.setMood(mood, FEEL);
    this.changed();
    if (!here) this.readAlone(FEEL);
  }

  make(making: Making): void {
    this.making = making;
    this.changed();
  }

  /* ---------- the Stop along the bottom ---------- */

  /** Tell the page when an element comes and goes. Returns how to stop. */
  watch(name: Seen, element: Element): () => void {
    if (typeof IntersectionObserver === "undefined") return () => {};
    this.observer ??= new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          const name = this.names.get(target);
          if (name) this.seen[isIntersecting ? "add" : "delete"](name);
        }
        this.changed();
      },
      { threshold: 0.25 },
    );
    this.names.set(element, name);
    this.observer.observe(element);
    return () => {
      this.observer?.unobserve(element);
      this.names.delete(element);
      this.seen.delete(name);
    };
  }

  private lookAgain(name: Seen): void {
    for (const [element, its] of this.names) {
      if (its !== name) continue;
      this.observer?.unobserve(element);
      this.observer?.observe(element);
    }
  }

  /** A story you can hear, or an open microphone, always shows a way to stop it. */
  get needsStop(): boolean {
    if (this.taping) return !this.seen.has("record");
    if (!this.on) return false;
    const { page } = this.deck;
    const stopHere =
      (this.out && this.seen.has("go")) ||
      (page === 0 && this.seen.has("hear")) ||
      (page === FEEL && this.seen.has(`crayon-${this.mood}`));
    return !stopHere;
  }

  stop(): void {
    this.settle();
    if (this.taping) void this.endTake(false);
    else this.deck.pause();
  }

  /** Is the table in view, so that the arrow keys mean the book? */
  get atTable(): boolean {
    return this.out && this.seen.has("wall");
  }

  /**
   * Taking the bag down, hanging it up and the Stop along the bottom put something else under the
   * finger. The second half of a double press must not press that too.
   */
  isSecondHalf(press: { clientX: number; clientY: number }): boolean {
    this.pressed = { x: press.clientX, y: press.clientY };
    const { until = 0, at = null } = this.settling ?? {};
    return at !== null && performance.now() < until && Math.hypot(press.clientX - at.x, press.clientY - at.y) < 30;
  }

  private settle(): void {
    this.settling = { until: performance.now() + 500, at: this.pressed };
  }

  /**
   * Leaving the page: close the microphone, stop the story, let the sound go, and forget the voice.
   * Back can bring a page out of the browser's memory just as it was, for whoever presses it.
   */
  putAway(): void {
    this.left++;
    this.take?.cancel();
    this.take = null;
    this.taping = false;
    this.says = "invite";
    this.deck.dispose();
    this.deck.forget(0);
    this.changed();
  }

  /** The page is gone. */
  dispose(): void {
    this.putAway();
    this.observer?.disconnect();
    this.observer = null;
  }
}
