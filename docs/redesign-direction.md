# StorySync redesign direction

Proposed on 24 December 2026. The working version is `docs/launch/studio/index.html`: open it before reading this. If the owner accepts it, this replaces `docs/design-direction.md`.

## The idea

Every view of a story is the same story, seen from a different height. One dial moves between them, and the lights come up as you go deeper: dark for listening, daylight for making.

| Stop | Who it is for | What is on the screen |
|---|---|---|
| Listen | Anyone | The picture, the words lighting up, one play key |
| Tell | A child with a grown-up | The picture, the words to read, a very large record key, hear it, next picture, put it back |
| Arrange | A parent or a teacher | Every page as a card: order, words, feeling, scenes, and what each page still needs |
| Direct | An author or a producer | Pictures, words, voice, melody, chime and pauses, as lanes over time |
| Build | A developer | The manifest, the file list and the checker's answer as you type |

This replaces Simple and Advanced, and it joins the reader to the studio. A reader who turns the dial has already begun to make something.

## Where it comes from

The first version, committed on 12 February 2026, was a mock-up with an editor, a plot grid, a corkboard and a timeline of one story. The March site brought the library book, the cassette and a narrator. Today's app kept the second idea and lost the first. The dial puts them back together.

## Rules

1. **One story, one page, one undo.** All five stops share the same story, the same selected page and the same history. A change at one stop shows at the others at once.
2. **A stop may hide a setting. It may never erase one.** Today, picking a feeling in Simple wipes the feelings chosen page by page in Advanced.
3. **The picture is the hinge.** When the dial moves, the picture travels to its new place first, in 300 to 450 ms, and everything else arrives after it.
4. **Two heights at once.** On a wide screen, Side by side opens a second view of the same story: a child records while a producer adjusts the pauses.
5. **Anything can be put back,** and the button names what it will restore: "Put page 4 back".
6. **Say what is true.** If a device has no voice, a file did not save or a link will not travel, the screen says so where the person is looking.

## Look

- **Light.** The five levels run from plum `#2A1B3D` through dusk and lamplight to white. The working values are in `docs/launch/3-one-page/page.js`. This replaces navy, amber glow, glass and stars, which came from no library.
- **Colour.** Yellow `#F6C85F` marks the one thing to press. Rose `#C43F59` marks recording. The strongest colour on any screen is the drawing.
- **Type.** Literata for the story and the headings, Schibsted Grotesk for the interface, JetBrains Mono for code only. Nothing a person must read is under 15px. No spaced-out capitals.
- **Keep** the paper cassette label, the liner notes and the inked consent stamp. A finished story still becomes a tape.
- **Drop** the glass panels, the starfield, and engineering notes on family screens.

## Sound

- Ring a real bell when it is time to turn the page. No version of the app has had one. The prototype does, and calls it the chime.
- Add "wait for me", where the story stops at the bell until the child turns the page. That was the job the cassette gave a child.
- Record a person reading the example story.

## What each stop must measure up to

| Measure | Today | Target |
|---|---|---|
| Picture's share of the screen while recording, on a computer or a tablet held sideways | 9 to 11% | 35% or more |
| Controls a child sees on an empty story, besides the dial | 20 | 4 |
| Letters under 12px on a phone, Simple mode | about a third | none |
| Deleting a page | one tap, final | can always be put back |
| A page's own feeling after a visit to every stop | can be lost | unchanged, checked by a machine |

## Order of work

Each step ships alone and leaves the app working.

1. A story store with one undo history, under the current screens. Undo and the survival test arrive here, before anything looks different.
2. Listen and Tell. Simple mode retires.
3. Arrange.
4. Direct. Advanced mode retires.
5. Build, then Side by side.

## Open for the owner

- Making in daylight reverses the locked navy background in `CLAUDE.md` section 4.
- Opening a saved tape in the Studio drops its voices today, on purpose, because a tape's consent covers what was recorded for it (question Q16). The dial cannot join reader and studio until that is settled. The recommendation is to keep the voices when the tape was made on the same device, and to ask for consent again otherwise.
- No child has tried any of this. Watch three children before building step 3.
