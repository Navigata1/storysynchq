"use client";

/** The live pieces of the kitchen table: whose story is being made, and eight feelings to hear under page five. */
import * as React from "react";
import type { MoodName } from "@/lib/audio/moods";
import { FEEL, still } from "./library";
import { useLibrary, useLibraryItself, useSeen, useStory } from "./LibraryPage";
import { Words } from "./Words";

export function MakeFor() {
  const title = useLibrary((l) => l.making?.title);
  return <p className="make__for" hidden={!title}>Here is how to make <b>{title}</b></p>;
}

export function GiftCover() {
  const cover = useLibrary((l) => l.making?.cover ?? "#cover-snail");
  return <use href={cover} x="36" y="176" width="288" height="288" />;
}

const CRAYONS: Record<MoodName, { wax: string; r: number; x: number }> = {
  Wonder: { wax: "#8f7ad6", r: -1.5, x: 6 },
  Adventure: { wax: "#e8742c", r: 1, x: 0 },
  Calm: { wax: "#4aa3c4", r: -0.6, x: 14 },
  Joy: { wax: "#f8c63a", r: 1.8, x: 4 },
  Hush: { wax: "#8dbb8a", r: -1.2, x: 18 },
  Rain: { wax: "#4470b8", r: 0.8, x: 2 },
  Suspense: { wax: "#8c3140", r: -1.8, x: 12 },
  Melancholy: { wax: "#7d8f99", r: 1.2, x: 0 },
};

function Crayon({ mood }: { mood: MoodName }) {
  const library = useLibraryItself();
  const mine = useLibrary((l) => l.mood === mood);
  const playing = useLibrary((l) => l.on && l.deck.page === FEEL);
  const button = React.useRef<HTMLButtonElement>(null);
  useSeen(`crayon-${mood}`, button);
  const { wax, r, x } = CRAYONS[mood];
  return (
    <button
      className={`crayon${mine ? " is-mine" : ""}`}
      type="button"
      aria-pressed={mine && playing}
      style={{ "--wax": wax, "--r": `${r}deg`, "--x": `${x}px` } as React.CSSProperties}
      ref={button}
      onClick={() => library.feel(mood)}
    >
      <svg viewBox="0 0 280 48" aria-hidden="true"><use href="#crayon" /></svg>
      <span>{mood}<i>Stop</i></span>
    </button>
  );
}

export function Crayons() {
  return (
    <div className="crayons" role="group" aria-label="Eight feelings to hear under page five">
      {(Object.keys(CRAYONS) as MoodName[]).map((mood) => <Crayon key={mood} mood={mood} />)}
    </div>
  );
}

/** Page five along the front of the cloth, underlined in the crayon you pressed. */
export function Heard() {
  const { pages } = useStory();
  const mood = useLibrary((l) => l.mood);
  const word = useLibrary((l) => l.wordOn(FEEL));
  const scribble = React.useRef<SVGSVGElement>(null);
  const drawn = React.useRef(mood);
  React.useLayoutEffect(() => {
    if (drawn.current === mood) return;
    drawn.current = mood;
    if (!still()) scribble.current?.animate({ transform: ["scaleX(0)", "none"] }, { duration: 620, easing: "cubic-bezier(.3,.1,.3,1)" });
  }, [mood]);
  return (
    <div className="heard" style={{ "--wax": CRAYONS[mood].wax } as React.CSSProperties}>
      <p className="heard__page">Page five, with <b>{mood}</b> underneath</p>
      <p className="heard__words"><Words text={pages[FEEL].text} now={word} /></p>
      <svg className="heard__wax" viewBox="0 0 1200 40" preserveAspectRatio="none" aria-hidden="true" ref={scribble}>
        <path d="M8 24c60-14 90 8 150-2s100-12 160-2 110 10 170-2 120-8 180 2 110 8 170-2 110-10 160 0 80 8 150-4M1040 26c-90 10-160-4-250 4s-170 6-250 0-160 2-260 2" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" filter="url(#wax)" />
      </svg>
    </div>
  );
}
