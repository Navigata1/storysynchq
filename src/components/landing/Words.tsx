import * as React from "react";
import { tokensOf } from "./story";

/** A page's sentence, read along: the words before number `now` have been read, and that one is being read. */
export function Words({ text, now }: { text: string; now: number }) {
  return tokensOf(text).map(({ text, word }, i) => (
    <React.Fragment key={i}>
      {i > 0 && " "}
      {word < 0 ? text : <span data-w={word} className={word < now ? "said" : word === now ? "now" : undefined}>{text}</span>}
    </React.Fragment>
  ));
}
