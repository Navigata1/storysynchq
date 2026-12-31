# Launch pages

Open `index.html` in a browser. Nothing to install or build, and it works from the disk.

| Page | What it is |
|---|---|
| `index.html` | One place to open everything below, with the recommendation |
| `1-library/` | The hang-up bag. The recommended front page, and since 25 December 2026 the app's own (`src/components/landing/`) |
| `3-one-page/` | House lights. How one story runs from a child to a studio |
| `2-blank-tape/` | The blank tape. For people who build things |
| `studio/` | A working prototype of the redesigned studio. Nothing in it is saved |
| `union.html` | State of the Union: what works, what is broken, what nobody has proved |
| `plan.html` | Plan of attack, and how to run StorySync on Omarchy, Windows and macOS |

`kit/` is shared by the pages. `engine.js` is the app's own melody, packer and checker, bundled from `src/lib` by `kit/build-kit.sh`, so the pages play and pack real tapes. A sandboxed frame needs fonts carried inside the styles: `kit/embed.py` writes them into `fonts.css` for House lights and The blank tape, The hang-up bag has its own `type.css`, and the other pages share `kit/type.css`. `deck.js` plays a story, `tape.js` builds and opens a real `.storysync` file.

## Where things came from

- **Pictures** in `kit/art/`: from the example story in `public/demo/`, made with an image model for this project.
- **Voice** in `kit/voice.js` and `kit/tape-assets.js`: Kokoro-82M, a synthetic voice, Apache 2.0. The pages say a computer is reading.
- **Fonts** in `kit/fonts/`: Andika, Archivo, Caprasimo, JetBrains Mono, Literata and Schibsted Grotesk, all under the SIL Open Font License 1.1, which is in `kit/fonts/OFL.txt`.
- **ZIP packing** in `kit/engine.js`: the fflate library, MIT License, in `kit/fflate-LICENSE.txt`.
- **Screenshots** in `img/`: the desktop app from `desktop/`, running on Arch Linux, Windows and macOS 26 with a stand-in microphone, and these pages.

None of the pages load anything from another server.
