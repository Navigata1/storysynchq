import Link from "next/link";
import { DueCard, EmptyBag, Foot, Fridge } from "./closing";
import { KitchenTable } from "./KitchenTable";
import { LibraryPage } from "./LibraryPage";
import { Ministop } from "./Ministop";
import { OpenBag } from "./OpenBag";
import { Sprite } from "./Sprite";
import { frontPageStory } from "./story";
import { Wall } from "./Wall";
import { Yours } from "./Yours";
import "./landing.css";

const SOURCE = "https://github.com/Navigata1/storysynchq";

/**
 * The hang-up bag (docs/launch/1-library is the drawing it was built from): read-along books hanging
 * on a rail, the way libraries lent them out with a cassette. Everything here is rendered on the
 * server except the pieces that play, record or answer: Wall, Yours, feelings, BagFront, NameBag
 * and Ministop, which share one story through LibraryPage.
 */
export default function Landing({ className }: { className: string }) {
  const story = frontPageStory();
  return (
    <LibraryPage story={story} className={className}>
      <Sprite title={story.title} cover={story.cover} />
      <a className="skip" href="#start">Skip to the story</a>
      <main>
        <Wall>
          <svg className="daylight" viewBox="0 0 1440 900" preserveAspectRatio="xMinYMin slice" aria-hidden="true">
            <path d="M150-40l236 0 150 420-236 0zM410-40l236 0 150 420-236 0zM309 405l236 0 178 500-236 0zM569 405l236 0 178 500-236 0z" />
          </svg>
          <header className="top">
            <Link className="logo" href="/">StorySyncHQ</Link>
            <nav aria-label="Main">
              <a href="#make">How to make one</a>
              <a href="#bag">What is in the bag</a>
              <Link href="/protocol">The format</Link>
              <a href="#parents">For parents</a>
              <Link href="/read">Open a story</Link>
            </nav>
          </header>
        </Wall>
        <Yours />
        <KitchenTable />
        <OpenBag title={story.title} author={story.author} source={SOURCE} />
        <DueCard />
        <Fridge />
        <EmptyBag />
      </main>
      <Foot source={SOURCE} />
      <Ministop />
    </LibraryPage>
  );
}
