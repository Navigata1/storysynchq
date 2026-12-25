# StorySync on the desktop

The website, unchanged, in a window of its own. The shell ([Tauri 2](https://v2.tauri.app)) adds two
things a browser tab cannot give. It registers `.storysync` files, so that a double-click should open
them (nobody has tried the double-click yet), and it records on Linux as AAC, which phones can play.
Saved tapes go to Downloads. The program is about 9 MB because it uses the web engine each system
already has.

This is a working test build, not a release. Nobody has signed it, and no person has used it yet.

## Omarchy and Arch

```sh
cd desktop/linux
makepkg -sir   # r: take the build tools away again afterwards
```

That installs `storysync`, its icon, its place in the launcher and the `.storysync` file type, and
brings four GStreamer sound plugins that a new Omarchy does not have (10 MB to download, 32 MB on
disk).
`pacman -R storysync` takes the app away again.

From a terminal, open a tape with `storysync my-story.storysync` or `gio open my-story.storysync`.
`xdg-open` takes the file for a plain zip and opens something else. On an NVIDIA card,
WebKitGTK before 2.54.2 crashed at startup with "Error 71". Nobody has checked the fix with this app;
if it still crashes, try `__NV_DISABLE_EXPLICIT_SYNC=1 storysync`.

## Windows, macOS and other Linux

`.github/workflows/desktop.yml` builds them. Open its latest run on GitHub and take
`storysync-unsigned-<system>` from the bottom of the page. Windows will warn about an unknown
publisher. macOS will refuse at first; allow it under System Settings → Privacy & Security.

To build one yourself: Node 24, Rust, and Tauri's
[prerequisites](https://v2.tauri.app/start/prerequisites/) for your system.

```sh
npm ci
STORYSYNC_EXPORT=1 npm run build           # the website as plain files, in out/
cd desktop
npx @tauri-apps/cli@2.13.1 build           # the app, and its installer on Windows and macOS
```

On Linux, add `--bundles deb,appimage` to that last line. Without it, no installer is made.

## How it is tested

`journey.js` drives the real app: three pictures, words, three recordings, the grown-up question,
the finished tape, the saved file. Then the app is started with that file and has to play it to the
last page. It uses a stand-in microphone (a tone), because the machines that run it have none.

```sh
cd desktop/src-tauri && cargo build --release --features probe && cd ../..
STORYSYNC_SCRIPT=desktop/journey.js STORYSYNC_PROBE=make.txt desktop/src-tauri/target/release/storysync
STORYSYNC_SCRIPT=desktop/journey.js STORYSYNC_PROBE=play.txt desktop/src-tauri/target/release/storysync ~/Downloads/my-story.storysync
STORYSYNC_PROBE=probe.json desktop/src-tauri/target/release/storysync   # what this webview can do
```

The `probe` feature is off in every normal build, so an installed app has no way to run a script.

## What WebKitGTK gets wrong

The first four measured on Arch, 24 December 2026, WebKitGTK 2.54.6; the last on Ubuntu 24.04 the same
day. `src-tauri/src/linux-sound.js` works around all five, on Linux only.

| What the app asks for | What WebKitGTK does | What the shell does |
|---|---|---|
| Record the microphone | Writes a file of 0 bytes | Passes the microphone through the audio graph first |
| Record straight to AAC | States the wrong length (2.995 s for 4.16 s) | Records Opus; the app's own AAC step makes the published file |
| Encode AAC | Gives the 46 or so packets in each second the same timestamp | Counts the packets and stamps them |
| Say when a sound has ended | Sometimes never says it, so the page never turns | Says it when the sound has stopped at its end |
| Finish encoding | Once, in fifteen takes on Ubuntu, it said it was done a second early, and the voice was cut short | Waits for the last packet. If it never comes, the app saves the voice as WAV, whole |

The third one belongs in the website too (`src/lib/audio/transcode.ts`): counting packets is right
in every browser. It waits for pull request #13, which rewrites the same line.

## What the other systems needed

- **Windows.** The website's service worker runs inside WebView2 and, from the second start, answered
  for the app's own pages from the network, so a tape opened on a 404. The shell removes
  `navigator.serviceWorker`: the app already has every page.
- **macOS 26.** Its AAC encoder hands back a whole MPEG-4 descriptor where two bytes belong, and the
  published voice cannot be decoded, even by the same Mac. The test caught it on 24 December 2026.
  `src-tauri/src/mac-sound.js` drops the descriptor, and the test now passes. This is the fault pull request #13 fixes for
  Safari. macOS 15 has no AAC encoder, so it publishes its own recording and is not affected.
- **Any Linux without a named Downloads folder.** Saved tapes went astray. The shell falls back to
  `~/Downloads` and makes it.

## What is missing

- **A public web address for shared tapes.** Links made in the app start with the app's own address
  (`tauri://localhost`, or `http://tauri.localhost` on Windows) and open nowhere else. Share the `.storysync` file until that address is a setting.
- **A voice for tapes without a recording.** WebKitGTK has no speech voices, so nobody reads the
  demo tape aloud in the Linux app. The melody still plays.
- **A licence.** `linux/PKGBUILD` says `LicenseRef-none-chosen-yet` until the owner picks one.
- **Signing and updates**, on Windows and macOS.
