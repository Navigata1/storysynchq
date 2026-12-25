"use client";

import { useLibrary, useLibraryItself } from "./LibraryPage";
import { useReels } from "./reels";

/** The Stop along the bottom edge, there whenever something plays or records and its own key is out of sight. */
export function Ministop() {
  const library = useLibraryItself();
  const needed = useLibrary((l) => l.needsStop);
  const taping = useLibrary((l) => l.taping);
  const reels = useReels();
  return (
    <button className="ministop" type="button" hidden={!needed} onClick={() => library.stop()}>
      <svg viewBox="0 0 300 191" aria-hidden="true" ref={reels}><use href="#cassette" /></svg>
      {taping ? "Stop recording" : "Stop the story"}
    </button>
  );
}
