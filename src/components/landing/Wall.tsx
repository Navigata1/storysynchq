"use client";

/**
 * The first screen: a rail of hang-up bags, as libraries lent them out with a cassette inside.
 * One is finished. Press play and it comes off the rail, the wall sinks behind a table, and its
 * book and tape lie on it, already reading.
 */
import * as React from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { Book } from "./Book";
import { still } from "./library";
import { useLibrary, useLibraryItself, useSeen, useStory } from "./LibraryPage";
import { useReels } from "./reels";
import { useSwing } from "./swing";

/** Bags nobody has made yet. Pressing one shows how that very story gets made. */
const WISHES = [
  { title: "Bedtime in two languages", label: "Not made yet", wish: "Waiting for someone who says good night in two languages, twice.", cover: "#cover-bed", hang: { "--k": -1.84, "--s": 1.03, "--tilt": -1, "--handle": "#0d5557", "--label": "#f8c63a" } },
  { title: "The day we got the dog", label: "Wanted", more: ": one voice", wish: "Waiting for the photos on your phone and everyone who was in the car.", cover: "#cover-dog", hang: { "--k": -1, "--s": 0.97, "--tilt": 1.1, "--handle": "#fff", "--label": "#0d5557" } },
  { title: "Our snail", by: "Room 12", label: "Wanted", more: ": a class", wish: "Waiting for a class to draw a page each and a teacher to read them.", cover: "#cover-snail", hang: { "--k": 1, "--s": 1.02, "--tilt": -0.9, "--handle": "#0d5557", "--label": "#5d9c3c" } },
  { title: "How Papa learned to swim", label: "Not made yet", wish: "Waiting for Papa to tell it himself.", cover: "#cover-swim", hang: { "--k": 1.84, "--s": 0.98, "--tilt": 1.3, "--handle": "#fff", "--label": "#d63e23" } },
];

function Wish({ title, by, label, more, wish, cover, hang }: (typeof WISHES)[number]) {
  const library = useLibraryItself();
  const { swing, ref, onPointerMove } = useSwing();
  return (
    <li className="bag" style={hang as React.CSSProperties}>
      <a href="#make" ref={ref} onPointerMove={onPointerMove} onFocus={(e) => { swing.push(14); slideToFocus(e); }} onClick={() => library.make({ title, cover })}>
        <span className="sr">{by ? `${title}, by ${by}` : title}. Not made yet. See how to make it.</span>
        <span className="wish"><span>{wish}</span></span>
        <svg viewBox="0 0 360 548" aria-hidden="true">
          <use href="#bag-back" /><use href="#bag-label" /><use href="#bag-set" />
          <use href={cover} x="36" y="176" width="288" height="288" />
          <text className="typed" x="180" y="156">{label}{more && <tspan className="more">{more}</tspan>}</text>
          <use href="#slip" x="228" y="438" width="86" height="86" />
          <use href="#cassette" x="36" y="412" width="174" height="111" />
          <use href="#bag-front" />
        </svg>
      </a>
    </li>
  );
}

const Triangle = () => <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 2l14 8-14 8z" /></svg>;

/** The cassette on its way from the bag to the player. It starts `from` there and ends at its own place. */
interface Flight {
  left: number;
  top: number;
  width: number;
  from: string;
}

/** On a phone the rail slides: bring one of its bags to the middle. */
function slideTo(bag: Element | null | undefined): void {
  const rail = bag?.parentElement;
  if (rail && bag instanceof HTMLElement) rail.scrollLeft = bag.offsetLeft + (bag.offsetWidth - rail.clientWidth) / 2;
}

/** A bag reached with the keyboard comes to the middle too. Under a finger it must stay where it is. */
function slideToFocus({ currentTarget }: React.FocusEvent<HTMLElement>): void {
  if (currentTarget.matches(":focus-visible")) slideTo(currentTarget.parentElement);
}

export function Wall({ children }: { children: React.ReactNode }) {
  const library = useLibraryItself();
  const { title, pages } = useStory();
  const out = useLibrary((l) => l.out);
  const done = useLibrary((l) => l.done);
  const yours = useLibrary((l) => l.deck.isYours(0));
  const [flight, setFlight] = React.useState<Flight | null>(null);
  /** The star's bag has dropped out of sight behind the table. */
  const [dropped, setDropped] = React.useState(false);

  const { swing: starBag, ref: starRef, onPointerMove } = useSwing();
  const wall = React.useRef<HTMLElement>(null);
  const table = React.useRef<HTMLDivElement>(null);
  const cover = React.useRef<SVGUseElement>(null);
  const tape = React.useRef<SVGSVGElement>(null);
  const play = React.useRef<HTMLButtonElement>(null);
  const bags = React.useRef<HTMLUListElement>(null);
  const book = React.useRef<HTMLDivElement>(null);
  const right = React.useRef<HTMLDivElement>(null);
  const player = React.useRef<HTMLDivElement>(null);
  const go = React.useRef<HTMLButtonElement>(null);
  useSeen("wall", wall);

  const slideToStar = React.useCallback(() => slideTo(bags.current?.children[2]), []);
  React.useLayoutEffect(() => {
    bags.current?.classList.add("is-awake"); // from now on it rests at any of them
    slideToStar();
    const phone = window.matchMedia("(max-width: 480px)"); // where the rail slides; a phone can be turned
    phone.addEventListener("change", slideToStar);
    return () => phone.removeEventListener("change", slideToStar);
  }, [slideToStar]);

  const takeDown = () => {
    if (library.out) return;
    window.scrollTo({ top: 0 });
    const from = { cover: cover.current?.getBoundingClientRect(), tape: tape.current?.getBoundingClientRect() };
    flushSync(() => library.takeDown());
    go.current?.focus({ preventScroll: true });
    if (still()) return setDropped(true);

    // the bag hops off its hook and drops behind the table
    const drop = starBag.element?.animate(
      { transform: ["none", "translateY(-7%) rotate(-3deg)", "translateY(90%) rotate(4deg)"], offset: [0, 0.25, 1] },
      { duration: 620, easing: "ease-in" },
    );
    if (drop) drop.onfinish = () => setDropped(true);

    // the book leaves it and lands on the table, closed; its cover then opens (Leaf, in Book.tsx)
    const half = right.current?.getBoundingClientRect();
    const whole = book.current?.getBoundingClientRect();
    if (from.cover && half && whole) {
      const scale = from.cover.width / half.width;
      const x = from.cover.left - whole.left - (half.left - whole.left) * scale;
      const y = from.cover.top - whole.top - (half.top - whole.top) * scale;
      book.current?.animate({ transform: [`translate(${x}px, ${y}px) scale(${scale})`, "none"] }, { duration: 560, easing: "cubic-bezier(.3,.1,.2,1)" });
    }

    // the cassette goes into the player, which is still rising: measure the place it rises to
    const deck = player.current;
    const well = deck?.querySelector(".player__tape");
    if (!deck || !well || !wall.current || !from.tape) return;
    deck.style.transition = "none";
    deck.style.transform = "none";
    const slot = well.getBoundingClientRect();
    deck.style.transform = "";
    deck.getBoundingClientRect();
    deck.style.transition = "";
    const room = wall.current.getBoundingClientRect();
    setFlight({
      left: slot.left - room.left,
      top: slot.top - room.top,
      width: slot.width,
      from: `translate(${from.tape.left - slot.left}px, ${from.tape.top - slot.top}px) scale(${from.tape.width / slot.width})`,
    });
  };

  const hangUp = React.useCallback(() => {
    if (!library.out) return;
    flushSync(() => {
      library.hangUp();
      setDropped(false);
      setFlight(null);
    });
    slideToStar();
    for (const drop of starBag.element?.getAnimations() ?? []) drop.cancel(); // hung up again before it had landed
    starBag.push(40);
    play.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [library, starBag, slideToStar]);

  // the keys work while the table is in view, also when a click on the book has left nothing in focus
  React.useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (!library.atTable || e.ctrlKey || e.metaKey || e.altKey || !(e.target instanceof Element)) return;
      if (e.target !== document.body && !table.current?.contains(e.target)) return;
      if (e.target.matches("input") && e.key !== "Escape") return;
      if (e.key === "Escape") hangUp();
      else if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      else if (!e.repeat) library.turnBy(e.key === "ArrowRight" ? 1 : -1);
      e.preventDefault();
    };
    document.addEventListener("keydown", press);
    return () => document.removeEventListener("keydown", press);
  }, [library, hangUp]);

  return (
    <section
      className={`wall${out ? " is-out" : ""}${done ? " is-done" : ""}`}
      id="story"
      ref={wall}
      // the second half of a double press selects nothing
      onMouseDown={(e) => e.detail > 1 && !(e.target as Element).closest("input") && e.preventDefault()}
    >
      {children}
      <span id="start" tabIndex={-1} />
      <div className="rail" aria-hidden="true" />

      <div className="say" inert={out}>
        <h1><span className="sr">StorySyncHQ. </span>Remember the book <br className="wide" />that came with a tape?</h1>
        <div className="say__side">
          <p>StorySync makes them again. Make one tonight, with photos and your own voice.</p>
          <div className="say__do">
            <button className="key" type="button" ref={play} onClick={takeDown}><Triangle />Press play</button>
            <Link className="plain" href="/studio">Make one</Link>
          </div>
        </div>
        <p className="say__note">Only the middle one is finished. The others are waiting to be made.</p>
      </div>

      <ul className="bags" inert={out} ref={bags}>
        {WISHES.slice(0, 2).map((wish) => <Wish key={wish.title} {...wish} />)}
        <li className="bag bag--star" style={{ "--k": 0, "--handle": "#d63e23" } as React.CSSProperties}>
          <button type="button" ref={starRef} style={{ visibility: dropped ? "hidden" : undefined }} onPointerMove={onPointerMove} onFocus={(e) => { starBag.push(14); slideToFocus(e); }} onClick={takeDown}>
            <span className="sr">Take {title} off the rail and play it</span>
            <svg viewBox="0 0 360 548" aria-hidden="true">
              <use href="#bag-back" /><use href="#bag-label" />
              <text className="typed" x="180" y="156">Book and tape<tspan className="more">, {pages.length} pages</tspan></text>
              <g style={{ visibility: out ? "hidden" : undefined }}>
                <use href="#bag-set" />
                <use href="#cover-star" x="36" y="176" width="288" height="288" ref={cover} />
                <use href="#slip" x="228" y="438" width="86" height="86" />
                <svg x="36" y="412" width="174" height="111" viewBox="0 0 300 191" ref={tape}><use href="#cassette" /><use href="#scrawl" /></svg>
              </g>
              <use href="#bag-front" />
            </svg>
          </button>
        </li>
        {WISHES.slice(2).map((wish) => <Wish key={wish.title} {...wish} />)}
      </ul>

      <div className="floor" aria-hidden="true" />

      <div className="set" inert={!out} ref={table}>
        <svg className="phones" viewBox="0 0 760 220" aria-hidden="true">
          <g fill="none" strokeLinecap="round">
            <path d="M716 15c-26 0-22 46-32 78-22 70-92 98-176 92-66-5-70-52-34-52s34 58-40 66c-80 8-150 14-200-22" stroke="#062f31" strokeWidth="9" />
            <path d="M714 12c-26 0-22 46-32 78-22 70-92 98-176 92-66-5-70-52-34-52s34 58-40 66c-80 8-150 14-200-22" stroke="#3f8583" strokeWidth="3.5" />
          </g>
          <path d="M708 6h20v18h-20z" fill="#0c2220" /><path d="M728 8h12v14h-12z" fill="#c2cfc9" /><path d="M728 8h12v4h-12z" fill="#fff" />
          <use href="#headphones" transform="translate(212 50) rotate(-9 110 40) scale(.74)" />
        </svg>
        <Book
          book={book}
          right={right}
          onAgain={() => {
            go.current?.focus({ preventScroll: true });
            library.readOn(0);
          }}
        />
        <Player player={player} go={go} flying={flight !== null} />
        <p className="scrap tape">
          {yours ? "Page one is in your voice now. " : "This one is read by a computer. "}
          <a href="#yours">{yours ? "Read it again." : "Yours goes here."}</a>
        </p>
        <button className="hangup" type="button" onClick={hangUp}>Hang it back up</button>
      </div>
      {flight && <Flying {...flight} onLanded={() => setFlight(null)} />}
    </section>
  );
}

function Flying({ left, top, width, from, onLanded }: Flight & { onLanded: () => void }) {
  const cassette = React.useRef<HTMLDivElement>(null);
  const landed = React.useEffectEvent(onLanded);
  React.useLayoutEffect(() => {
    const flight = cassette.current?.animate({ transform: [from, "none"] }, { duration: 640, easing: "cubic-bezier(.4,0,.2,1)" });
    if (!flight) return;
    flight.onfinish = () => landed();
    return () => flight.cancel();
  }, [from]);
  return <div className="fly" ref={cassette} style={{ left, top, width }}><svg viewBox="0 0 300 191" aria-hidden="true"><use href="#cassette-star" /></svg></div>;
}

function Player({ player, go, flying }: {
  player: React.Ref<HTMLDivElement>;
  go: React.RefObject<HTMLButtonElement | null>;
  flying: boolean;
}) {
  const library = useLibraryItself();
  const { deck } = library;
  const on = useLibrary((l) => l.on);
  const page = useLibrary((l) => l.deck.page);
  const reels = useReels();
  const meter = React.useRef<SVGSVGElement>(null);
  useSeen("go", go);

  // the needle follows the voice
  React.useEffect(() => {
    const point = (loud: number) => meter.current?.style.setProperty("--loud", loud.toFixed(3));
    const off = [
      deck.on("tick", () => void (still() || point(deck.level()))),
      deck.on("state", () => void (deck.playing || point(0))),
    ];
    return () => off.forEach((stop) => stop());
  }, [deck]);

  return (
    <div className={`player${flying ? " is-flying" : ""}`} role="group" aria-label="Tape player" ref={player}>
      <div className="player__speaker" aria-hidden="true" />
      <svg className="player__meter" viewBox="0 0 100 62" aria-hidden="true" ref={meter}>
        <rect width="100" height="62" rx="8" fill="#fff" />
        <path d="M16 40a44 44 0 0 1 68 0" fill="none" stroke="#14302e" strokeWidth="2.5" />
        <path d="M66 27a44 44 0 0 1 18 13" fill="none" stroke="#d63e23" strokeWidth="5" />
        <path d="M16 40l-4-4M33 28l-2-5M50 24v-5M67 28l2-5M84 40l4-4" stroke="#14302e" strokeWidth="2" />
        <g className="needle"><path d="M50 58V26" stroke="#d63e23" strokeWidth="2.5" strokeLinecap="round" /></g>
        <path d="M38 62a12 12 0 0 1 24 0z" fill="#14302e" />
      </svg>
      <div className="player__door" aria-hidden="true">
        <svg className="player__tape" viewBox="0 0 300 191" ref={reels}><use href="#cassette-star" /></svg>
      </div>
      <div className="player__keys">
        <button className="pkey" type="button" aria-disabled={page === 0} onClick={() => library.turnBy(-1)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M17 2v16L7 10zM3 2h3v16H3z" /></svg>Back</button>
        <button className="pkey pkey--go" type="button" ref={go} onClick={() => library.playOrStop()}><svg viewBox="0 0 20 20" aria-hidden="true"><path className="i-play" d="M4 2l14 8-14 8z" /><path className="i-stop" d="M3 3h14v14H3z" /></svg><span>{on ? "Stop" : page === deck.last ? "Again" : "Play"}</span></button>
        <button className="pkey" type="button" aria-disabled={page === deck.last} onClick={() => library.turnBy(1)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 2v16l10-8zM14 2h3v16h-3z" /></svg>Turn</button>
      </div>
      <div className="player__faders">
        <label>Voice <input type="range" min="0" max="1" step=".05" defaultValue="1" autoComplete="off" onChange={(e) => deck.mix({ voice: Number(e.target.value) })} /></label>
        <label>Melody <input type="range" min="0" max="1" step=".05" defaultValue="1" autoComplete="off" onChange={(e) => deck.mix({ music: Number(e.target.value) })} /></label>
      </div>
    </div>
  );
}
