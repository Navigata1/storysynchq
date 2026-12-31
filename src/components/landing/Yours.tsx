"use client";

/** Page one, big enough to read from: hear the computer, then put your own voice in its place. */
import * as React from "react";
import type { Says } from "./library";
import { useLibrary, useLibraryItself, useSeen, useStory } from "./LibraryPage";
import { useReels } from "./reels";
import { Words } from "./Words";

const SAYS: Record<Says, string> = {
  invite: "Read it the way you would at bedtime. Press again when you are done.",
  asking: "Waiting for the microphone.",
  listening: "Listening. Press the red key after the last word, and it plays back.",
  kept: "That is you. The book on the table has your page one in it now.",
  silent: "That came out silent. Move a little closer and read it again.",
  restored: "The computer is back on page one.",
  "no-microphone": "No microphone here. Let this page use one and press again, or try on a phone.",
};

export function Yours() {
  const library = useLibraryItself();
  const { pages } = useStory();
  const word = useLibrary((l) => l.wordOn(0));
  const yours = useLibrary((l) => l.deck.isYours(0));
  const taping = useLibrary((l) => l.taping);
  const reading = useLibrary((l) => l.on && l.deck.page === 0);
  const says = useLibrary((l) => l.says);
  const reels = useReels();
  const record = React.useRef<HTMLButtonElement>(null);
  const hear = React.useRef<HTMLButtonElement>(null);
  useSeen("record", record);
  useSeen("hear", hear);

  return (
    <section className="yours" id="yours">
      <div className="yours__say">
        <h2>This one is read by a computer.</h2>
        <p>It reads well enough. It has also never met anyone you love. Read page one yourself, then hear it back with the melody underneath.</p>
        <p className="small">What you record stays in this page and is gone when you close it.</p>
        <svg className="yours__tape" viewBox="0 0 300 191" role="img" aria-label="A blank cassette" ref={reels}>
          <use href="#cassette" />
          <text className="art-tape-title" x="149" y="45" textAnchor="middle">{yours ? "Page one, read by you" : "Your voice here"}</text>
        </svg>
      </div>
      <div className="sheet">
        <p className="sheet__words"><Words text={pages[0].text} now={word} /></p>
        <div className="sheet__desk">
          <button className="key" type="button" ref={record} onClick={() => library.recordOrStop()}>
            <svg viewBox="0 0 20 20" aria-hidden="true"><circle className="i-rec" cx="10" cy="10" r="8" /><path className="i-end" d="M3 3h14v14H3z" /></svg>
            <span>{taping ? "I have read it" : yours ? "Read it again" : "Record page one"}</span>
          </button>
          <Bars />
        </div>
        <div className="sheet__more">
          <p role="status">{SAYS[says]}</p>
          <button className="key key--white hear" type="button" ref={hear} onClick={() => library.hearPageOne()}>
            {reading ? "Stop" : yours ? "Hear it back" : "Hear the computer"}
          </button>
          <button
            className="plain"
            type="button"
            hidden={taping || !yours}
            onClick={() => {
              library.forgetTake();
              record.current?.focus();
            }}
          >
            Put the computer back
          </button>
        </div>
      </div>
    </section>
  );
}

const BARS = 48;

/** What the microphone hears while it is open; afterwards, the shape of what you read. */
function Bars() {
  const library = useLibraryItself();
  const taping = useLibrary((l) => l.taping);
  const box = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const draw = (levels?: number[] | null) =>
      [...(box.current?.children ?? [])].forEach((bar, i) => (bar as HTMLElement).style.setProperty("--h", Math.max(0.05, levels?.[i] ?? 0).toFixed(3)));

    if (!taping) {
      const redraw = () => draw(library.deck.peaks(0, BARS));
      redraw();
      return library.deck.on("take", redraw);
    }
    // measured from the hum of the room up to the loudest moment of this take, so a quiet voice moves the line too
    let bars: number[] = Array(BARS).fill(0);
    let hum = library.hearing();
    let loudest = 0.1;
    let peak = 0; // the most since the last bar
    let last = 0;
    let frame = requestAnimationFrame(function listen(now) {
      const level = library.hearing();
      hum += (level - hum) * (level < hum ? 0.3 : 0.006);
      peak = Math.max(peak, level - hum * 1.6 - 0.006);
      loudest = Math.max(loudest, peak);
      if (now - last > 90) {
        draw((bars = [...bars.slice(1), (peak / loudest) ** 0.6]));
        peak = 0;
        last = now;
      }
      frame = requestAnimationFrame(listen);
    });
    return () => cancelAnimationFrame(frame);
  }, [library, taping]);

  return <div className="bars" aria-hidden="true" ref={box}>{Array.from({ length: BARS }, (_, i) => <i key={i} />)}</div>;
}
