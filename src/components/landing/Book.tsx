"use client";

import * as React from "react";
import type { Turn } from "./library";
import { useLibrary, useLibraryItself, useStory } from "./LibraryPage";
import { Words } from "./Words";

/** On a phone the book is bound along its top edge. */
const upright = () => window.matchMedia("(max-width: 640px)").matches;

/** Longer sentences are set smaller: the first number is for a square page, the second for a shallow one. */
function size({ length }: string): string {
  if (length < 120) return "min(7.4cqw, 11cqh)";
  if (length < 125) return "min(7.4cqw, 10.2cqh)";
  if (length < 130) return "min(6.7cqw, 10cqh)";
  if (length < 160) return "min(6.7cqw, 9.6cqh)";
  return "min(5.9cqw, 8.9cqh)";
}

/** The left page: a picture, or on the last spread the library pocket with the visitor's turn in it. */
function PicturePage({ page, className = "", onAgain, ref }: { page: number | null; className?: string; onAgain: () => void; ref?: React.Ref<HTMLDivElement> }) {
  const { pages } = useStory();
  const art = page === null ? undefined : pages[page].art;
  return (
    <div className={`page page--picture ${className}`} ref={ref}>
      {page === null ? null : art ? (
        // eslint-disable-next-line @next/next/no-img-element -- story art is not run through next/image (CLAUDE.md §3)
        <img key={art} src={art} alt={pages[page].alt ?? ""} width={1024} height={1024} />
      ) : (
        <div className="pocket">
          <div className="pocket__card">
            <h2>Now you read it.</h2>
            <p>Page one, in your own voice.</p>
            <div className="pocket__do">
              <a className="key" href="#yours">Read page one</a>
              <button className="plain" type="button" onClick={onAgain}>Play it again</button>
            </div>
          </div>
          <div className="pocket__front" />
        </div>
      )}
    </div>
  );
}

/** The right page: the words, lit as they are read. `lit` holds them where the reading left off. */
function WordsPage({ page, lit, ref }: { page: number | null; lit?: number; ref?: React.Ref<HTMLDivElement> }) {
  const { pages } = useStory();
  const reading = useLibrary((l) => (page === null ? -1 : l.wordOn(page)));
  if (page === null) return <div className="page page--words" ref={ref} />;
  const { text, art } = pages[page];
  return (
    <div className={`page page--words${art ? "" : " page--end"}`} ref={ref}>
      <p className="words" style={{ "--size": size(text) } as React.CSSProperties}>
        <span><Words text={text} now={lit ?? reading} /></span>
      </p>
      <p className="folio">Page {page + 1} of {pages.length}</p>
    </div>
  );
}

/** One leaf swinging over the gutter, from the words side to the picture side or back. */
function Leaf({ turn, under, onAgain }: { turn: Turn; under: React.RefObject<HTMLDivElement | null>; onAgain: () => void }) {
  const library = useLibraryItself();
  const leaf = React.useRef<HTMLDivElement>(null);
  const [first] = React.useState(turn); // the leaf is one turn; only `landed` changes while it lives
  const opening = first.from === "cover";
  const over = first.from === "cover" || first.to > first.from;

  React.useLayoutEffect(() => {
    const [axis, angle] = upright() ? ["1, 0, 0", 180] : ["0, 1, 0", -180];
    const start = `rotate3d(${axis}, 0deg)`;
    const gone = `rotate3d(${axis}, ${angle}deg)`;
    const swing = leaf.current?.animate(
      { transform: over ? [start, gone] : [gone, start] },
      opening
        ? { duration: 620, delay: 330, easing: "cubic-bezier(.4,.05,.3,1)", fill: "both" }
        : { duration: 640, easing: "cubic-bezier(.45,.05,.3,1)", fill: "both" },
    );
    if (!swing) return;
    swing.onfinish = () => library.land(first);
    return () => swing.cancel();
  }, [library, first, over, opening]);

  // keep the leaf until the picture under it can be painted
  React.useEffect(() => {
    if (!turn.landed) return;
    const clear = () => library.clear(turn);
    const picture = under.current?.querySelector("img");
    if (picture) picture.decode().then(clear, clear);
    else clear();
  }, [library, turn, under]);

  return (
    <div className="leaf" aria-hidden="true" inert ref={leaf}>
      {first.from === "cover" ? (
        <div className="page page--words page--cover">
          <svg className="cover" viewBox="0 0 288 288" preserveAspectRatio="xMidYMin slice"><use href="#cover-star" /></svg>
        </div>
      ) : (
        <WordsPage page={over ? first.from : first.to} lit={over ? first.lit : -1} />
      )}
      <PicturePage page={first.from === "cover" || over ? first.to : first.from} onAgain={onAgain} />
    </div>
  );
}

export function Book({ book, right, onAgain }: { book: React.Ref<HTMLDivElement>; right: React.Ref<HTMLDivElement>; onAgain: () => void }) {
  const { title, pages } = useStory();
  const opened = useLibrary((l) => l.opened);
  const at = useLibrary((l) => l.openAt);
  const turn = useLibrary((l) => l.turn);
  const left = React.useRef<HTMLDivElement>(null);

  // the next picture is here before its page is
  React.useEffect(() => {
    const next = opened && pages[at + 1]?.art;
    if (next) new Image().src = next;
  }, [opened, at, pages]);

  const moving = turn && !turn.landed ? turn : null;
  const from = moving && moving.from !== "cover" ? moving.from : at;
  // turning on, the old picture lies under the leaf and the new words appear; turning back, the other way round
  const picture = Math.min(from, at);
  const words = Math.max(from, at);

  return (
    <div
      className={`book${moving?.from === "cover" ? " shut" : ""}`}
      role="group"
      aria-label={`${title}, open on the table`}
      style={{ "--read": from / (pages.length - 1) } as React.CSSProperties}
      ref={book}
    >
      <div className="boards" aria-hidden="true" />
      <PicturePage page={opened ? picture : null} onAgain={onAgain} ref={left} />
      <WordsPage page={opened ? words : null} ref={right} />
      {turn && <Leaf key={turn.id} turn={turn} under={left} onAgain={onAgain} />}
    </div>
  );
}
