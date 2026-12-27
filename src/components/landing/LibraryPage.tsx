"use client";

import * as React from "react";
import { Library, type Seen } from "./library";
import type { Story } from "./story";

const LibraryContext = React.createContext<{ library: Library; story: Story } | null>(null);

function useShelf() {
  const shelf = React.useContext(LibraryContext);
  if (!shelf) throw new Error("Only for components inside <LibraryPage>.");
  return shelf;
}

export const useStory = (): Story => useShelf().story;
export const useLibraryItself = (): Library => useShelf().library;

/** Read one thing from the library, and render again when it changes. Select a value, not a new object. */
export function useLibrary<T>(select: (library: Library) => T): T {
  const library = useLibraryItself();
  const read = () => select(library);
  return React.useSyncExternalStore(library.subscribe, read, read);
}

/** Something whose being on screen decides whether the page shows its Stop. */
export function useSeen(name: Seen, ref: React.RefObject<Element | null>): void {
  const library = useLibraryItself();
  React.useEffect(() => (ref.current ? library.watch(name, ref.current) : undefined), [library, name, ref]);
}

/** The page's root. What it wraps is rendered on the server; the pieces that play find the story here. */
export function LibraryPage({ story, className, children }: { story: Story; className: string; children: React.ReactNode }) {
  const [shelf] = React.useState(() => ({ library: new Library(story), story }));
  const { library } = shelf;
  const on = React.useSyncExternalStore(library.subscribe, () => library.on, () => false);
  const taping = React.useSyncExternalStore(library.subscribe, () => library.taping, () => false);

  React.useEffect(() => {
    const press = (e: MouseEvent) => {
      if (!library.isSecondHalf(e)) return;
      e.preventDefault();
      e.stopPropagation();
    };
    // a key held down is one press
    const held = (e: KeyboardEvent) => {
      if (e.repeat && e.key === "Enter" && e.target instanceof Element && e.target.closest("button, a")) e.preventDefault();
    };
    const leave = () => library.putAway();
    window.addEventListener("pagehide", leave);
    document.addEventListener("click", press, true);
    document.addEventListener("keydown", held);
    return () => {
      window.removeEventListener("pagehide", leave);
      document.removeEventListener("click", press, true);
      document.removeEventListener("keydown", held);
      library.dispose();
    };
  }, [library]);

  return (
    <LibraryContext value={shelf}>
      <div className={`landing ${className}${on ? " is-playing" : ""}${taping ? " is-taping" : ""}`} data-landing="hang-up-bag">
        {children}
      </div>
    </LibraryContext>
  );
}
