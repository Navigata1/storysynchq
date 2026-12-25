import type { CSSProperties } from "react";
import Link from "next/link";
import { NameBag } from "./NameBag";

const vars = (values: Record<`--${string}`, string>) => values as CSSProperties;

/** Who borrows them: the date-due slip in the back of a library book. */
export function DueCard() {
  return (
    <section className="borrow" id="card">
      <div className="card">
        <div className="card__top"><h2>Who borrows them</h2><p>One app for all of them, from a first drawing to a finished book.</p></div>
        <p className="card__cols" aria-hidden="true"><span>Date due</span><span>Borrower</span><span>What they do with it</span></p>
        <ul>
          <li><b className="stamp" style={vars({ "--r": "-5deg" })}>Bedtime</b><h3>A family</h3><p>A four-year-old holds the phone over the drawing. Someone who loves them does the reading.</p></li>
          <li><b className="stamp" style={vars({ "--r": "3deg", "--x": "14px" })}>Monday</b><h3>A classroom</h3><p>Everyone draws a page and the teacher reads it out. It plays back as a book by the whole room.</p></li>
          <li><b className="stamp" style={vars({ "--r": "-2deg", "--x": "-4px" })}>Saturday</b><h3>A librarian</h3><p>Story time for the child who could not come, in the voice they already know.</p></li>
          <li><b className="stamp" style={vars({ "--r": "5deg", "--x": "8px" })}>Deadline</b><h3>A writer and illustrator</h3><p>Set the pause after each page and the feeling under it, and hear the pacing before you print.</p></li>
          <li><b className="stamp" style={vars({ "--r": "-4deg", "--x": "18px" })}>Midnight</b><h3>A developer</h3><p>Unzip the file, read the manifest, and see how a story is put together.</p></li>
        </ul>
      </div>
    </section>
  );
}

/** What parents ask, answered on the fridge door. */
export function Fridge() {
  return (
    <section className="fridge" id="parents">
      <div className="freezer" aria-hidden="true"><svg className="grab" viewBox="0 0 84 300"><use href="#grab" /></svg></div>
      <div className="door">
        <svg className="grab" viewBox="0 0 84 300" aria-hidden="true"><use href="#grab" /></svg>
        <div className="letter">
          <h2>A note for <span>the grown-ups</span></h2>
          <p>Making a story happens on your device. The pictures and the recordings stay there until a grown-up says yes.</p>
          <p>For a recorded voice, that yes is written into the file, so the permission goes wherever the story goes. This part of the format is still a draft.</p>
          <p>There are no ads and no trackers.</p>
          <p>Delete a story while you are signed in and online, and its pictures, its voice and its link go with it. A file you have already sent stays with whoever has it.</p>
        </div>
        <div className="magnets" aria-hidden="true">
          <svg className="kid" viewBox="0 0 320 280"><path d="M0 0h320v280H0z" fill="#fff" /><use href="#snail" x="22" y="-14" width="280" height="280" /></svg>
          <b>y</b><b>e</b><b>s</b>
        </div>
      </div>
    </section>
  );
}

export function EmptyBag() {
  return (
    <section className="empty">
      <div className="rail" aria-hidden="true" />
      <div className="empty__bag">
        <NameBag />
      </div>
      <div className="empty__say">
        <h2>There is an empty one on the rail.</h2>
        <p>Write your name on it. Then find a drawing, a photo or a book nobody else has, and read it to someone.</p>
        <Link className="key" href="/studio">Make one</Link>
      </div>
    </section>
  );
}

export function Foot({ source }: { source: string }) {
  return (
    <footer className="foot">
      <p className="logo">StorySyncHQ</p>
      <nav aria-label="StorySyncHQ elsewhere">
        <Link href="/read">Reader</Link>
        <Link href="/studio">Creator</Link>
        <Link href="/protocol">The spec</Link>
        <a href={source} target="_blank" rel="noopener noreferrer">Source on GitHub</a>
        <a href={`${source}/blob/main/PRIVACY.md`} target="_blank" rel="noopener noreferrer">Privacy</a>
        <Link href="/classic">Classic site</Link>
      </nav>
      <p>Next: a licence, which is not chosen yet, and desktop apps for Omarchy Linux first, then Windows and Mac.</p>
      <p>No ads and no trackers. What you record on this page never leaves it.</p>
      <p>The pictures in the story and the voice that reads it were made by computers.</p>
      <p>A product of Island Development Crew LLC, part of the SyncHQ Suite.</p>
    </footer>
  );
}
