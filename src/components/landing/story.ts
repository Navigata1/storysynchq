/**
 * The story on the front page: the demo storybook (`public/demo/brave-little-star.ssync.json`)
 * joined with its recorded voice (`brave-little-star.voice.json`: the reading, each word's time in
 * it, and the feeling of melody under each page).
 *
 * `frontPageStory()` runs on the server, so the browser gets one small object and no JSON.
 * The voice, the melody and the page pictures are fetched by the page only once somebody asks to hear it.
 */
import type { MoodName } from "@/lib/audio/moods";
import tape from "../../../public/demo/brave-little-star.ssync.json";
import voice from "../../../public/demo/brave-little-star.voice.json";

export interface StoryPage {
  id: number;
  text: string;
  /** The picture; the last page has none. */
  art?: string;
  alt?: string;
  mood: MoodName;
  /** The reading: AAC in M4A, the published narration codec. */
  audioUrl: string;
  /** How long the reading lasts, in seconds. */
  seconds: number;
  /** Start and end of every word, in seconds inside the reading. */
  words: WordTime[];
}

export type WordTime = readonly [start: number, end: number];

export interface Story {
  title: string;
  author: string;
  narrator: string;
  description: string;
  cover: string;
  pages: StoryPage[];
}

const PICTOGRAPH = /\p{Extended_Pictographic}/u;
const SPOKEN = /[\p{L}\p{N}]/u;

export interface Token {
  text: string;
  /** The word's place in the reading, or -1 for a dash nobody says. */
  word: number;
}

/** A sentence as the pieces between its spaces, each spoken one numbered as the voice says it. */
export function tokensOf(text: string): Token[] {
  let word = 0;
  return text.split(" ").map((piece) => ({ text: piece, word: SPOKEN.test(piece) ? word++ : -1 }));
}

export function frontPageStory(): Story {
  return {
    title: tape.metadata.title,
    author: tape.metadata.author,
    narrator: voice.narrator,
    description: tape.metadata.description,
    cover: "/demo/images/cover.webp",
    pages: voice.pages.map((read) => {
      const page = tape.pages.find((p) => p.id === read.id);
      if (!page) throw new Error(`The voice reads page ${read.id}, which the demo storybook does not have.`);
      return {
        id: read.id,
        // a star at the end of a line is a picture, and nobody reads it out
        text: page.text.content.split(" ").filter((piece) => !PICTOGRAPH.test(piece)).join(" "),
        art: page.illustration?.url,
        alt: page.illustration?.alt,
        mood: read.mood as MoodName,
        audioUrl: read.audioUrl,
        seconds: read.seconds,
        words: read.words as unknown as WordTime[],
      };
    }),
  };
}
