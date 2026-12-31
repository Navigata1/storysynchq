# Decision Log — append only

Format: date · decision · rationale. Newest at the bottom. Never rewrite history;
if a decision is reversed, append the reversal.

---

**2026-07 · Stack re-audit (v2)** — Full decision-by-decision review recorded in
`ARCHITECTURE_REVIEW.md`. Headline verdicts: published narration is always AAC/M4A
(codec matrix miss), COPPA-first privacy posture (parental gate, deletion, zero
trackers), camera-first native capture, raw Web Audio dual-bus player, jszip → fflate.

**2026-08-02 · Apply v2 to the existing Next.js app, not a fresh Vite monorepo** —
StorySyncHQ already ships a working reader/creator/library on Next.js 16 + React 19 +
Supabase, deployed on Vercel. Rebuilding as a monorepo would discard working product to
satisfy a doc written before the app existed. The tape plan's exit criteria are kept;
`packages/core|editor|player` map to `src/lib/storysync`, `StoryCreator`, and
`ImmersiveReader` + `src/lib/audio`. Mapping table added to PLAN_OF_ATTACK.md.

**2026-08-02 · Publish transcode path: client-side WebCodecs + mp4-muxer, WAV fallback** —
The Tape 1 IEQ choice between ffmpeg.wasm and a server transcode step is resolved as
*neither*: ffmpeg.wasm is a ~30 MB download that punishes every publisher, and a server
transcode moves a child's voice through infrastructure we don't need (worse COPPA posture).
Instead: (1) Safari already records AAC/MP4 → passthrough; (2) Chromium exposes WebCodecs
`AudioEncoder` with AAC → decode + re-encode client-side, mux to M4A with mp4-muxer (~10 KB);
(3) anything else falls back to WAV 16 kHz mono — bigger, but universally playable.
Opus/WebM is never written into a published story. Encoded in `docs/format-spec.md` and
`public/protocol/v2.schema.json`.

**2026-08-02 · Recorder mime is negotiated, never hardcoded** — The reader hardcoded
`audio/webm;codecs=opus`, which throws on iOS Safari (recording was simply broken there).
`src/lib/audio/recorder.ts` probes `MediaRecorder.isTypeSupported` in preference order
(mp4 → webm/opus → webm → default) and reports what it actually got.

**2026-08-02 · Images compressed at capture, not at publish** — Raw camera data URLs
(3–10 MB each) blow the ~5 MB localStorage quota after two pages and bloat Supabase rows.
`src/lib/images.ts` downscales to ≤2048px and re-encodes (JPEG q0.82) at upload time,
using `createImageBitmap(..., { imageOrientation: "from-image" })` so EXIF rotation is
baked in. Target ≤ ~350 KB/page per the 15 MB story budget.

**2026-08-02 · Supabase stays; R2 deferred** — The review recommends Cloudflare R2, but
Supabase auth + storage is already wired and working. Swapping storage backends is not on
the POC critical path. R2/presigned-Worker URLs go to the Phase 3 backlog with Tauri.

**2026-08-25 · Apply the v2 audit as a new body on the proven engine, not a monorepo** —
The redesign keeps Next.js 16 + the `src/lib` engine (dual-bus audio, recorder, transcode,
container) and rebuilds the *experience* on top: `/` immersive landing, `/studio` (create),
`/read` (receive), `/classic` (the previous single-file app, preserved). The single-file shell
convention in CLAUDE.md §7 is superseded for the new surfaces: components live in
`src/components/{studio-kit,landing,studio,player}`; `src/lib` stays the shared engine.

**2026-08-25 · Two-register design language** — Register A "studio chrome" (deep navy, glass,
Geist) for the room; Register B "tape stock" (paper/ink/label-yellow/tape-red, Fraunces + Plex
Mono) for anything that *is* a story. The rule: chrome recedes, tape glows. Source of Register B:
the prompt pack's own cassette-label aesthetic. Full brief: `docs/design-direction.md`.

**2026-08-25 · Simple mode is the product; Advanced is a toggle** — Per the recovered Protocol
Vision review ("do not start with Studio Mode"), the child/family read-record-share loop is the
default and the pitch; the inspector, mix buses, and manifest readout live behind Advanced.

**2026-08-25 · SSYNC v2.1 Signature layer (draft)** — Optional `signature` block: `shareUrl`,
`ownership`, `remixOf`, `voiceConsent[]`, `rights`. Additive; v2.0 readers ignore it. Voice
consent is written by the parental gate at publish. Spec §7, schema, and `manifest.ts` updated.

**2026-09-05 · "Public" means reachable-by-link, not indexed** — Published stories are saved
`isPublic: true` so the existing Supabase read policy lets a share-code holder load them; there is
no public index (the library page is curated). A share-by-code RLS policy that avoids `is_public`
is deferred — it needs a migration applied to production, decided with Jon.

**2026-09-05 · Push after every commit** — A container recycle stranded four unpushed commits
(recovered from a bundle Jon had downloaded). Rule: commit → push immediately, always.

**2026-09-05 · Gauntlet pass 1 — verdicts and what the critics left open** — Four Opus work
packages against `docs/10x-plan.md`: Melody band 5 (r1), Studio band 5 (r1), Landing band 5 (r2,
after a /protocol horizontal-overflow fail), Player pass at band 4 (r2, after a falsified item:
"Tap to Begin" threw without Web Audio). Permanent gates live in `tests/wp-*.spec.ts` and
`tests/critic-*.spec.ts`. Known, accepted: two studio tabs on one device share the single
`ssync-studio-draft` key and overwrite each other's autosave — per-tab draft ids are a follow-up.
The `/protocol` packet diagram uses a fixed 760px viewBox and scrolls sideways on phones by
design (keyboard-reachable, legend repeats every key); a stacked narrow variant is a follow-up.

**2026-09-06 · Pre-merge once-over, lint-clean at v1** — Final pass over the whole surface before
merging PR #1. Gates on the merge head: `tsc` clean, `next build` green (6 routes), **eslint 0 errors**
(the 9 remaining errors were all in the preserved `/classic` app: two unescaped apostrophes, a
`Math.random()` starfield rendered during SSR — a real hydration mismatch, now a fixed pseudo-random
sequence — an effect-driven `setState` for the library list (now a lazy initializer; the component
only mounts after a client action), online/offline detection (now `useSyncExternalStore`), and the
unused `AIIllustrationGenerator` (now derives its image/prompt with `useMemo`). One documented
`eslint-disable` remains: hydrating the localStorage-fallback user after mount, where a lazy
initializer would disagree with the prerendered signed-out HTML. CLAUDE.md's project structure and
the single-file convention were stale since the redesign and now describe the real tree. Vercel:
the `storysynchq` project lives in the Island Dev Crew team (Standard Protection — production URL
public, previews behind Vercel auth); its last deploy predates the v2 engine, so the Git link is the
remaining step to get the redesign live.
Also in this pass: the seven demo illustrations were ~1 MB each (1024² JPEG at near-lossless
quality) against the project's own ≤ ~350 KB/page budget — re-encoded through the same
canvas → JPEG q0.82 path the app applies to every upload (6.9 MB → 1.8 MB, identical pixel
dimensions, no visible change); the PWA manifest referenced `/icons/icon-*.png` that did not exist
(generated a cassette glyph set in the tape-stock palette, all eight sizes); `public/sw.js` cache
version bumped `v1 → v2` so returning visitors' cache-first assets from the March build are purged
on activate; README replaced (it was still the create-next-app boilerplate).

**2026-10-19 · CI is the merge gate; production is SHA-stamped; Vercel deploys from Git again** —
The gates in CLAUDE.md §6 used to run only when someone remembered. `.github/workflows/ci.yml` now
runs them on every PR and every push to `main` (npm ci → tsc → eslint → next build → full Playwright
suite, desktop + mobile, against `next start`). Under CI, `test.only` fails the run and one retry is
allowed so a timing-sensitive audio test that needs it is reported as flaky, not hidden. Every Vercel
build stamps `<meta name="ssync-build">` with `VERCEL_GIT_COMMIT_SHA` ("local" elsewhere), so "is
production serving commit X" is answered from page source, not inferred. The Vercel project had lost
its Git link after March (the Sep 6 redesign deploy was pushed by hand); Jon reconnected it on
2026-10-19, so pushes to `main` deploy to production and PR branches get preview deployments again.

**2026-10-20 · The Vision Reel is the build target; handoff written for an outside builder** — Ten
reference screens (one family's week, Side A receive/make/hand over, Side B answer/keep/open up/grow)
were produced from the full recovered vision and live in `docs/vision/` with their brief, design
foundation and renders. `docs/vision/HANDOFF.md` is the spec for building the app to them: Shipped
and Next items get built, Idea and Phase 3 items stay out, work runs PRD → vertical-slice tickets →
TDD, and the result comes back to Claude for a fidelity and taste review before merging.

**2026-10-25 · T00 · Vision fixtures live in `tests/fixtures/`, generated, reproducible, guarded.**

- The Rivera family's tapes ("Twinkle Came to My Window", "Goodnight, Mia") are committed as real
  `.storysync` files. They are packed by `packStorysync`, with pictures rasterized from the reference SVG
  symbols and narration synthesized in code (WAV, 16 kHz mono; unequal peaks for T17).
- A dedicated config (`tests/fixtures/generate.config.ts`) regenerates them byte-identically. ZIP mtimes are
  pinned to each tape's `created` time in UTC.
- A guard test fails if any cast string reaches `src/` or `public/`.
- Page helpers seed the Studio draft and the device library through an init script once per tab. A reload
  keeps what the app did since, so delete and resume flows test truthfully.
- Share codes in tests are minted as 128-bit hex. The reference's 16-hex code is exported for reference only.

**2026-10-25 · Tape labels are derived, never typed (T01)** — The landing's protocol teaser printed a hand-typed `SIDE A · 8 PAGES · 4:32 · AAC/M4A` for the house tape. That tape has no recorded voice and runs about 1:47. All runtime and label arithmetic now lives in `src/lib/storysync/tape-meta.ts`:
- `estimateRuntimeSeconds`: words ÷ 2.5 plus the autoPause sum, 3 s default, `ms` honoured.
- `narrationKind` and `tapeMetaLine`.
- The Player's `timing.ts` re-exports `estimateSeconds` / `parseDuration` / `formatClock` from it. The Player cover keeps its 20 s floor.

The landing imports `public/demo/brave-little-star.ssync.json` statically, at build time with no runtime fetch. The teaser's title, author and meta all come from it, so the label now reads `SIDE A · 8 PAGES · ~1:47 · READ-ALONG`.

The narration kind is:
- `READ-ALONG` when no page has `audioUrl`.
- `AAC/M4A` only when every recorded page is AAC.
- `WAV` when any recorded page is WAV.
- `RECORDED` when a recorded page's codec is neither declared nor readable from its URL. A label never claims a codec on a guess.

The protocol rule sentence ("Published narration is always AAC/M4A …") stays: it is a rule about published tapes, not a claim about this one.

**2026-10-25 · T04a · The validator warns; consent dates are calendar dates; one consent record per voice.**

- `validateManifest` returns `warnings: string[]` alongside `errors`. A warning is drift from the v2.1 draft that
  still opens and plays. It never makes `ok` false, never makes `packStorysync` or `unpackStorysync` throw, and
  never blocks a publish. Errors keep their exact wording.
- `signature.voiceConsent[].date` is a calendar date, `YYYY-MM-DD`: the consenting device's local date. Readers
  MUST accept the full ISO timestamps older tapes carry, and validators SHOULD warn:
  - `signature.voiceConsent[i].date is a full timestamp; the v2.1 draft asks for a date`
  - `signature.voiceConsent[i].date "<value>" is not a calendar date (YYYY-MM-DD)`

  The schema keeps `format: "date"` and adds no `pattern`, so the rule never becomes a schema failure.
- There is one `voiceConsent` record per recorded voice. `grantedBy` is conventionally `"parent/guardian"` or
  `"self"` (free text allowed; there are schema `examples`, not an enum). A tape with a recorded voice and no
  record warns `a recorded voice is on this tape but signature.voiceConsent is empty; the v2.1 draft says it
  SHOULD carry one`.

**2026-10-25 · T03 · The narrator is the lead name of "story by", and only for a recorded voice.**

- At publish, `metadata.narrator` is derived by `src/lib/storysync/narrator.ts`:
  - `resolveNarrator({ byline: <gate's story by>, existing: <draft's narrator>, hasRecordedVoice: <any published
    page has text.audioUrl> })`.
  - Without a recorded voice it is `undefined`, and the Creator **deletes** the key. A tape read by the browser
    voice never names a person, even when "story by" is filled in or the draft carried a narrator.
  - Otherwise the byline's lead name wins, then the draft's existing narrator. A re-publish with a new "story
    by" replaces the old name; it is not sticky.
- The lead name is the text before the first `,` · ` - ` · `—` · `–` · ` with ` (any case) · `(`.
  - Em and en dashes count with or without spaces; a bare hyphen inside a name does not.
  - Whitespace is collapsed and trimmed, the name is capped at 40 characters (code points), and an empty result
    is `undefined`.
  - Example: "Ada, age 4 — with Dad" → "Ada".
- The Player shows the name in two places:
  - the cover meta, which already printed `· VOICE: <narrator>`, uppercased by the tape label's CSS;
  - the deck chip, as a hairline, a lucide `Mic` at 12 px and the name.

  The deck stays `aria-hidden`; the cover meta is the accessible statement.
- Below 768 px, the deck's narrator part folds away while the top chrome is up: its width, its gap and its
  opacity. The pill keeps its counter-only size and stays clear of the chips. The part opens again when the
  controls idle out.
  - Reduced motion means no transition.
  - On phones the chrome also stays up on the end card and while paused, so the name is hidden there too. This
    is accepted: the deck is decorative (`aria-hidden`), and the cover meta carries the name for everyone.
- **Open Question 5 (Jon):** No reference screen draws a narrator field, so "story by" stands in. If a parent
  types "story by: Mom" over the child's voice, the cover says "VOICE: MOM".
  - Should the Creator ask "Whose voice?" explicitly? T14's "Whose voice is on this tape?" is the natural place.
  - If it does, that answer should take precedence over the byline. That is a small change to the order inside
    `resolveNarrator`, and its Node test pins the new order.

**2026-10-25 · T05a · SSYNC tokens live on `:root`; next/font variables sit on `<html>`.** The reference foundation tokens (`--ss-*`, `--mood-*`, `--ss-layer-*`, `--ss-ease`, `--ss-display/-ui/-mono`) are defined once, on `:root` in `src/app/globals.css`, and exposed to Tailwind 4 through `@theme inline` (`bg-ss-navy`, `ease-ss`, `font-ss-display` …). `src/components/studio-kit/tokens.ts` is the typed mirror, for SVG attributes, canvas and tests only. `tests/vision-tokens.spec.ts` fails if the CSS and the mirror resolve differently on `/`, `/read`, `/studio` or `/protocol`.

Because `:root` type tokens reference `var(--font-*)`, the next/font variable classes moved from `<body>` to `<html>`. A custom property is substituted where it is declared, so on `<body>` the type tokens computed empty.

The kit's layout convention: existing primitives stay in `kit.tsx`/`kit.css`, and each new shared component is its own `studio-kit/<Name>.tsx` (plus a scoped `<name>.css` when needed), imported from that file directly.

T05a is the only M0–M5 ticket that edits `globals.css`.

**2026-10-25 · T04b · The Creator writes one consent record per recorded voice, dated with the device's local
calendar day.**

- A recorded voice is keyed per page by `text.voice`, then "story by", then "narrator". `recordedVoices` returns
  them distinct and in page order (`src/lib/storysync/consent.ts`). The gate asks once per voice and the publish
  writes `consentRecords(voices, "parent/guardian", consentDate(now))`.
  - With one voice, the gate is exactly s04's row (`#studio-gate-consent`).
  - With several, each row carries the voice's name over the same sentence, and Continue (and Enter) waits for
    every tick.
  - A tape with no recorded voice carries no `voiceConsent` key.
- **M0-PRD Open Question 6 (per-voice ticking vs one checkbox listing the voices): per-voice ticking.** Consent to
  one recording is not consent to another (M0 story 9), and per-voice rows map one-to-one onto the records the
  file carries. Renaming the "story by" voice keeps its tick (same recordings, new credit). Any change in which
  recordings a row stands for clears every tick.
- **M0-PRD Open Question 7 (which day is "the date"): the consenting device's local calendar date.** It is built
  from `getFullYear` / `getMonth` / `getDate`, never `toISOString`, so 11:30 pm on Oct 19 in Los Angeles writes
  `2026-10-19` although UTC says Oct 20. It is the day the grown-up would name, and it matches the stamp's "OCT 19
  2026".
- The writer enforces the gate: `runPublish` refuses to assemble a tape with a recorded voice missing from the
  consented list.

**2026-10-25 · T05b · Tape stock is one implementation: TapeLabel inside Cassette; reels rest at 18°; reel face is contextual.** The kit `Cassette` (`studio-kit/Cassette.tsx` + `cassette.css`) renders the reference `.ss-cassette` and uses the kit `TapeLabel` for its label (class `sk-cassette-label`), so the band, holes, "STORYSYNC", title and meta can never drift between a label and a cassette. The cassette is `aria-hidden` and scales internally with container units. `Reel` draws the reference `#i-reel` geometry. Its spin keyframes start at 18°, so a reel at rest or under reduced motion sits on the reference's static 18° frame. Its face is `--sk-reel-face`: paper in tape-stock contexts (the Cassette window), and a faint ink tint by default so reels on studio chrome keep reading light-on-dark. `Reel.size` accepts a CSS length as well as px.

**2026-10-25 · T10 · A page's `music.duration` is the crossfade into that page's mood; the Player reads it through a pure music plan.**

- **Where the answer lives.** `src/components/player/music-plan.ts` is the one place that says which mood a page plays
  and how long the bed takes to cross into it. The Player's private mood logic moved there unchanged, and a frozen copy
  in `tests/vision-music-plan.spec.ts` proves it.
  - Callers: the Player, T12's liner notes and T24's per-page moods.
  - Relative imports only, so Node tests import it.
- **The crossfade.**
  - **Whose duration.** The duration belongs to the page being entered, whichever way the reader turns. Going back
    6 → 5 on the house tape uses page 5's 1.6 s, not page 6's 3 s.
  - **Default.** 1.6 s. It has one source: the bed's exported `DEFAULT_CROSSFADE_S`.
  - **What parses.** A non-negative `"Ns"` / `"Nms"` / bare-seconds string, clamped to 0.05–10 s. Anything else is the
    default; for example, `"-2s"` is the default, not the floor.
  - **Starting from silence.** It is not a crossfade. The bed keeps its own pad fade-in, and the duration does not
    apply.
- **Engine and bed.**
  - `startMusic` / `setMood` take an optional crossfade in seconds; when it is omitted, the behaviour is unchanged.
  - Both expose a read-only `lastCrossfadeSeconds` (null before the first crossfade).
  - `window.__ssyncPlayer.crossfadeSeconds()` reads it. It is a getter only, and nothing leaves the device.
- **Duck depth.** The engine exports `DUCK_DEPTH_DB = -20·log10(DUCK_FACTOR)` ≈ 12.04, so the UI can print "12 dB"
  from the real constant (T09a, M5).
- **Spec and schema.** §4 of the format spec documents the rule, and the v2 schema's `duration` gains a matching
  description with no structural change.

**2026-10-25 · T11 · `settings.accessibility` holds the storyteller's defaults; the viewer's own choices win, and only
those are stored.**

- **Where the answer lives.** `src/components/player/prefs.ts` is the one place that says how a page reads for this
  viewer.
  - It resolves field by field: the viewer's explicit choice, else the tape's default, else the product default.
  - Pure, relative imports only, so the Node tests import it.
- **What a tape can ask for.**
  - `highContrast: true` → high contrast.
  - `dyslexiaFont: true` → the easier-to-read font.
  - `false` is the schema default and is treated as absent.
  - `timingMultiplier` keeps its job: it scales every pause, and the viewer's pause and speed multiply on top. A
    broken multiplier reads as 1.
- **What is stored.**
  - Only choices the viewer actually made, under the unchanged key `ssync-reader-prefs`, in a sparse shape with a
    version marker: `{ "v": 2, "contrast": false }`.
  - On this device only, never sent anywhere (COPPA posture).
  - Opening a tape writes nothing. Before T11 the Player rewrote the whole prefs object on every mount.
- **Legacy entries.** A full object from before T11 counts as explicit only where a value differs from the product
  default. So the all-defaults object every old reader wrote means "no choices", and a stored `contrast: true` stays a
  choice. Legacy entries are not rewritten until the viewer changes a setting.
- **What the viewer sees.**
  - A switch whose value comes from the tape says "Set by the storyteller".
  - Turning it off is a choice that wins on every tape afterwards: "viewer preferences still win", s08 / HANDOFF §4.
  - The sheet's footer says "Saved on this device only" (s02 figure C).
- **The HC skin.** It is now pure white semibold, spoken words included, to match s02 figure C.
- **Spec.** `docs/format-spec.md` §4: "Players SHOULD apply `settings.accessibility` as defaults; a viewer's own
  choices override them, and are stored on the device only."

**2026-10-25 · T15 · The Creator opens any tape to re-voice it: pictures, words, pauses and mood carry over; voices,
voice names and the signature never do.**

- **Re-voice rules** (`src/lib/storysync/revoice.ts`, pure):
  - Version "2.0", `created` = now, and pages renumbered 1…n.
  - Kept: title, author, language, genre, ageRange and description; settings; each page's illustration, words (and
    their other text fields), timing, layout and unknown page fields.
  - Removed: `narrator`, `coverImage`, the whole signature, and per page `audioUrl`, `audioCodec`, `voice` and `music`.
    Also every other top-level field: a v1 tape's `voices` and `music` tables describe the source's voices and beds.
  - The mood is the first page's music through `resolveMood` (else Wonder). Music is on when any page had music.
  - `remix.of` is the source's `shareUrl`, else the app URL it was loaded from (house:
    `<origin>/demo/brave-little-star.ssync.json`; a code: `<origin>/read?story=<code>`), else `"<title>" by <author>`.
- **Pictures** are re-encoded through the shipped pipeline whatever their source. They are fetched only from this
  app's own `/demo/`, and never for a file. A picture that cannot be read is dropped and its alt kept, so an opened
  draft is self-contained.
- **One resolver.** `/read?story=` and `/studio?open=` share `loadTapeByCode` (`src/lib/storysync/tape-source.ts`):
  the cloud first, then this device.
- **Publishing a re-voiced tape.** The author is the original. The byline ("read by") is the reader: narrator and
  consent voice. Ownership is `© <year> <original author>` and `signature.remixOf` = `remix.of`.
- **Never lose a story.** Opening over a story, or over a saved draft at `?open=`, asks "Open <title>?" first.
  Autosave writes only on change, so keeping a story leaves its stored draft byte-identical.
- **Magic ends a re-voice.** Magic replaces every page, so the story is a new one. It drops the remix record, and over
  an opened tape it also drops the opened tape's metadata (author, description). The gate goes back to "story by", and
  the byline becomes the author. A publish then writes no `remixOf` and claims nothing of the source's credit.
- **M3-PRD Open Question 2 (opening your own tape on a new device): voices are always dropped, for now.** A tape's
  recorded voices and consent records never come along when it is opened, even when it is your own. Telling "mine" from
  "someone else's" needs an identity the file does not carry. A consent record names a voice and a grantor, not a
  device or an account, so matching them cannot prove ownership. Offering "Keep the voices on this tape (and their
  consent records)" is left to Jon; T15 does not build it. Until then, a parent who wants to keep editing her own tape
  keeps the draft on the device that made it.
- **M3-PRD Open Question 3 (credit on a re-voiced tape): the original author keeps `metadata.author` and the ownership
  line. The reader is credited as `metadata.narrator` and in the consent record, not in ownership.** `remixOf` falls
  back to the title text `"<title>" by <author>` only when the source has no link and no app URL, which in practice
  means a `.storysync` file that was never shared. That fallback is a readable id, not a URL. The schema's "share URL or
  id" admits it, and nothing in the app parses `remixOf`. Whether ownership should also name the reader is Jon's
  call. Today it does not, because the reader owns their recording, not the story.
  - **For Jon, onward sharing of unlisted links.** For a tape opened by code, `remixOf` (and therefore the re-voiced
    tape) carries `<origin>/read?story=<code>`. That is the source family's unlisted share code. When it has a
    `shareUrl`, the `shareUrl` is carried instead, which is the same link. So anyone who receives the re-voice can
    open the original family's tape, including its recorded voices, for as long as that family keeps it published.
    This is consistent with the ticket (`remix.of` is the `shareUrl`, else the app URL it was loaded from). However, it
    passes an unlisted link on beyond the people it was first shared with. The alternatives are to keep the code out
    and write the readable `"<title>" by <author>` id instead, or to ask at the gate ("Credit the original with its
    link?"). T15 builds neither. Until Jon rules, the link travels.


**2026-10-25 · T08 · The Reader opens a book on wide screens; Space pauses, P is music.**
At ≥ 1024 px wide and landscape (`useSpread`, a client-only `useSyncExternalStore` whose server snapshot is
"stacked"), every non-title page with a picture and words renders as a two-page spread. The picture is on the left
at its natural aspect (the box is sized from the loaded image's ratio; never cropped or stretched). The words are on
a sheer Register-A right page (440/560 of the left page's height) under a mono "PAGE n · MOOD" kicker. The book's
height is `min(100dvh − 140px, (100vw − 120px) / 1.7857, 880px)`. Phones and portrait tablets keep the full-bleed
and stacked pages unchanged. Spread styling lives in `src/components/player/spread.css`; `player.css` is not
edited.

The s02 keyboard hint "← → turn · space pause · P music · esc close" is printed verbatim. The bindings changed to
make it true:
- **Space now toggles pause** (it used to turn the page);
- **P now toggles the music** (it used to pause).

Arrows and Escape are unchanged, and Space on a focused control still belongs to that control. No existing test
asserted the old Space or P bindings.

**2026-10-25 · T09a · The deck chip states the three sounds; the book makes room for it.**
- **Rows:** from 768 px the Player's deck chip (kit `DeckChip`) is a `role="group"` named "Now playing" with three
  mono rows. Their words come from one pure module, `src/components/player/deck-status.ts`, which reads the manifest
  and live flags only. The MELODY number is `round(DUCK_DEPTH_DB)` from the engine, never a literal.
- **Countdown:** it ticks once a second, only during the hold the Player already schedules, and is never `aria-live`.
- **Whose voice:** the name is shown exactly once at any time. While the chrome is up, the VOICE row names the
  narrator (≥ 768); when the chrome idles out, the rows fold and T03's mic + name opens. This is now the rule at
  every width; T03 previously kept the name always open at ≥ md.
- **Book clearance:** in spread mode the book's top edge moves to 98 px. `deck.css` overrides spread.css's
  `--pl-spread-reserve-y` and re-centres with `padding-top`. The book is 950×532 at 1120×700 (was 1000×560), the
  render's chip-above-book composition, with T08's ≥ 75 % vh and centring rules intact.
- **Last page:** CHIME reads "last page" and the foot "the end in N s", because the automatic end does not chime.
- **Open question for Jon:** should the automatic end chime like a manual "next" on the last page does?

**2026-10-25 · T13a · The room fits the tablet; the Stage borrows the light; only reels loop.**
- From 768 px wide and 600 px tall the Studio shell is exactly one viewport (`height: 100dvh`). The rail runs the full
  height beside the Stage, the strip and the Transport (s03). From 1024 px an open tool card docks in its own `tool`
  column between the rail and the Stage (320 px). Below that it floats (768–1023 px) or is a bottom sheet (phones), as
  before.
- The Stage's picture zone is a CSS size container. The photo frame is the largest box of the photo's own aspect ratio
  that fits with a margin.
- The Stage's backdrop is the page's own picture (`blur(36px) brightness(.5)`, no Ken Burns). A picture-less page keeps
  the last picture's light (the Player's rule). That memory is per story (`storyKey` = the draft's `startedAt`), so
  "Delete everything" leaves no trace of the deleted pictures on screen.
- `ListeningRing` is a new kit piece. There was no T05d, so this ticket built it to the s03 inset spec. The ring is
  declared on the wrapper's `box-shadow` and painted over the child by a `::after` that inherits it, clipped to the
  frame.
- "Nothing loops in the Creator except reels" (brief): inside `.studio`, the kit's record-ring pulses
  (`BigButton` red, Transport REC) hold a frozen frame at opacity .55. Other routes keep the kit default.
- Below 400 px the Studio's transport keys are 52 px, so a 375 px phone does not scroll sideways, and the readout stays on
  one line (round 1).
- Round 1: the tool card's container comes right after the rail in the DOM and before `<main>`. Grid areas place it,
  and z-index 47 keeps a floating card or sheet above the Stage. Tab order is therefore rail → card → Stage, the order
  the eye reads (WCAG 2.4.3).
- Round 1: the docked Voice card's take stands at the card's foot (s03). On screens under 700 px tall, the card's body
  scrolls and the privacy footnote stays pinned at its foot. Nothing in the card clips the live ring during a take.

**2026-10-25 · T09b · Where the tape is: tape packs on the reels and a segmented strip that never hides.**
- **One module:** the reader shows its place as a cassette does, from one pure module,
  `src/components/player/tape-position.ts`.
  - `p = (page index + in-page fraction) / page count`.
  - Pack diameters `left = big − (big − small)·p`, `right = small + (big − small)·p`, with big = 1.55 × and
    small = 1.05 × the chip's reel (18 px pill, 20 px expanded; `DECK_REEL_PX`).
  - The strip has one segment per page, each holding its page's share of p.
- **In-page fraction:** the recorded clip's `currentTime / duration` (on `timeupdate`), or the browser voice's
  `(spoken word + 1) / words` (boundary events, whether or not the read-along lights words), then 1 once the voice or
  a wordless page's beat is done.
  - It is reset only when a page comes on screen (`enterPage`), so a forward turn never moves the tape back.
- **Motion:** sizes and fills ease out over 600 ms (`--ss-ease`); under reduced motion they snap (0 s).
- **The strip:**
  - It is a `role="progressbar"` (never a slider, no timecode) and stays on screen when the chrome idles out, as in
    s05.
  - Phones: 16 px gutters at `bottom: max(19px, safe-area)`, with the transport moved above it.
  - The open book: a tape-brown strip on the bottom edge with a 6 px tick per page.

**2026-10-25 · T13b · The filmstrip is a strip of tape: one scrolling track, a kit TapeRibbon, a per-page mood lane.**
- **Kit:** `TapeRibbon` (`studio-kit/TapeRibbon.tsx` + `tape-ribbon.css`) is the brief's LOCAL (3) tape-brown band: `data-sk="tape-ribbon"`, `variant="band"`, always `aria-hidden`, thickness by `--sk-ribbon-h` (12px default; the filmstrip spine is 10px, as s03). Static. The curved SVG variant is added by its first consumer (T20).
- **One track:** the ribbon, the frames and the mood lane share one horizontally scrolling track, so they scroll together on a phone. The ribbon runs the full track width behind the frames at mid-height; the frames row passes pointer events to its tiles only, so between frames the ribbon is what is hit.
- **Pinned controls:** the move controls (and, mid-take, the locked "move" pill) are `position: sticky; right: 0` in the track, so they sit on the ribbon at the strip's right end, as in s03, and stay in reach when the strip scrolls. Two parts keep a tile clear of them:
  - `scroll-padding-inline-end` covers the strip's own `scrollIntoView` calls: the Transport's page turn and a click on a frame.
  - A focus handler on the scroller covers Tab. The browser's focus scroll ignores scroll-padding and skips a tile that is already inside the scroller. One frame after keyboard focus, a tile that is not inside the padded scrollport is centred (`inline: "center"`), so it is its own snap position under proximity snapping.
- **Mood lane:** `Filmstrip` takes `moods: (MoodName | null)[]`, one per page. The Studio passes `musicOn ? mood : null` for every page today; T24 fills it per page. One 8px segment per page in `--mood-<name>`, under its frame; the label names the current page's mood ("WONDER · GENTLE MUSIC ADDED FOR YOU", uppercase by CSS) and wraps under the lane, right-aligned and sticky, rather than widen the tape. No page with music → no lane.
- **Snap the next drawing** replaces "+": add a page, then open the shipped camera input in the same gesture.
- **Frame size:** 112×84 at ≥ 1024px wide and ≥ 700px tall; 84×62 otherwise. A short laptop keeps the small frames so the docked Voice card's body fits (T13a's 700px line). From 1024 to 1179px wide the same frames are packed tighter: 10px gap, 12px inset, a 104px Snap tile and a slimmer housing. Five pages, the Snap tile and the move controls then fit an iPad held sideways, and the Snap tile is never under the controls on load.
- **`addPage` returns whether it added a page.** The Snap tile reuses its mid-take guard instead of repeating it.

**2026-10-25 · T12 · The end card is a modal dialog with liner notes from the tape alone.** The end card moved out of
`Player.tsx` into `src/components/player/EndCard.tsx`; it prints a J-card (`src/components/studio-kit/JCard.tsx`, the
brief's shared piece 10) from `src/components/player/liner-notes.ts`, a pure mapping that uses only manifest fields
and omits any row without data (no credits, no MADE IN, no device, no counts). Consent dates print from their own
calendar parts (UTC check), never the local clock. The J-card's rows set its height; the spine's printed line is
laid out of flow and cut to fit, so a child's long title can never stretch the card. The card is `aria-modal`, takes focus when it opens and keeps Tab
on its controls; Escape still exits; "Read it again" hands focus to the stage, so Space and the arrows keep their tape
meanings. The CONSENT row carries its lines as fields (`voice?`, `granted`, `date?`, `tail`), so no renderer parses the
printed text. The `/protocol` link is not prefetched, so nothing is fetched until a listener
follows it. Three brief colours were raised for AA contrast (J-card keys 62% ink, "PASS IT ON" in `--ss-red-ink`, the
privacy line in `--ss-fg-3`). From 880px the card lays out in two columns so a laptop sees all of it.

**2026-10-25 · T14 · The grown-up moment shows what goes into the tape; consent carries its own grantor.**
- **Two objects.** `ParentGate` is one `role="dialog"` holding two objects: the Register-A gate and a Register-B sheet, "What goes into your tape". They sit side by side from 1024px and in one scrolling column below it.
- **One source for the sheet.** The sheet's seven rows come only from `src/components/studio/tape-sheet.ts` (pure), so the sheet cannot drift from what Continue writes. A test compares the published manifest with the sheet text captured before Continue.
- **Kit pieces.** `PacketBands` and `ConsentStamp` are kit pieces (`src/components/studio-kit/`) built by their first consumer. `ConsentStamp` exposes `data-inked`, presses once in 420 ms, is static under reduced motion, and announces once through a polite live region.
- **Grantor per voice.** Voice consent is now `{ voice, grantedBy }` per recorded voice: `"parent/guardian"` by default, or `"self"` when the grown-up answers "Mine — I'm the grown-up speaking" (s06). `consentRecordsFor(choices, consentDate(now))` writes them. Changing a voice's answer clears its tick.
- **The byline is the author.** For a tape made in the Studio, the gate's byline is always written to `metadata.author`, an empty one included. A cleared byline no longer leaves the draft's old author on the tape. Re-voiced tapes keep their author (T15).
- **Pauses as the Player plays them.** The sheet's Behavior row reads pauses the way the Player will: a page without `autoPause` uses `pauseBetweenPages`, else 3 s.
- **Picture size.** "about N KB" is the mean decoded size of the page pictures, in KiB, to the nearest 10, or the nearest 1 under 5.

**2026-10-25 · T02 · One share-code minter, 128 bits, never weakened; migration 002 is HITL.**

- **One minter.** Every share link, on the device and in the cloud, is minted by `mintShareCode()` in
  `src/lib/share-code.ts`: 16 bytes from `crypto.getRandomValues`, as 32 lowercase hex characters.
- **No fallback.** Without a CSPRNG, or with one that fails when asked, it throws `ShareCodeError`. `shareBook`
  catches only that error and reports "Making the link: this browser cannot make a private link safely. Download the
  .storysync file instead." A guessable link to a child's voice is worse than no link. Local story ids may still fall
  back to a non-secret value, because ids are not links.
- **Explicit cloud codes.** The cloud insert writes `shareLinkRow(storybookId)`, so links never depend on the column
  default.
- **Old links keep working.** Cloud links made before share codes became 128-bit used 64-bit codes. They resolve by
  exact match, with no length check, until their story is deleted (PRIVACY.md rule 4). The cutoff is this change,
  not a calendar date: until it deploys, new cloud links still take the 64-bit column default.
- **No gallery query.** The unused public query `getPublicStorybooks` is deleted, so `src/` has no query that lists
  other people's stories.
- **Migration 002 is HITL and pending.** `supabase/migrations/002_share_code_128bit.sql` only changes
  `shared_links.share_code`'s default to `encode(gen_random_bytes(16), 'hex')` and changes no row. Jon applies it to
  production; it is optional for the app.
- **Raised, not fixed** (M0-PRD Open Questions):
  - **OQ1, RLS enumeration.** The broad SELECT policies on `shared_links` and `storybooks` still let anyone holding the
    anon key list share codes and published stories. Proposed fix: T02b (migration 003 plus a by-code RPC).
  - **OQ3, counter columns.** `shared_links.views` and `storybooks.view_count` now have no reader or writer in `src/`.
    Dropping them needs Jon's yes.

**2026-10-25 · T16 · Publish card: phone order is DOM order, tape budget, no false "saved"**
- **Phone order is DOM order, not CSS `order`.** The ready card chooses two columns or one from `(min-width: 1024px)` (`useSyncExternalStore`, client-only) and sets `data-layout`; `publish-card.css` lays out from that attribute. Below 1024 the left column's lower half (meter, Download, Back, delete, fine print) renders after the link column, so Tab and screen-reader order match visual order at every width (WCAG 2.4.3 / 1.3.2), and a half-typed sign-in survives an iPad rotation.
- **Tape budget.** `TAPE_BUDGET_BYTES` = 15 × 1,048,576 (format-spec §5 "≤ 15 MB"). The size meter shows an over-budget tape in tape-red with " · over the 15 MB budget" in its value text and blocks nothing; `aria-valuenow` is clamped to the budget while the value text keeps the true size.
- **No "Saved on this device" when nothing was saved.** When the save step fails, the ready card drops that sentence; the sign-in offer stays.

**2026-10-25 · T06 · The hero's one light is anchored in CSS, and insertion depth is the well's height.** The play key and HeroSky's 0×0 anchor read the same custom properties (`--ls-key-size`, `--ls-key-lift`) from `.ls-tape-stage`. The deck is the stage's last child and has no border, so the key and page 1's star are one point at every width, with no layout script. The sky box is offset by the star's fixed position in the house tape's page-1 picture (64.1% × 46.2%). How deep the tape sits in the deck is `--ls-tape-depth` (0.68 poised; 0.27 seated under reduced motion), applied as the well's `aspect-ratio: 1.6 / depth` on its content box. `[data-ls="tape-slide"]` therefore stays untransformed at rest, and `ls-insert` travels from whatever depth the well shows. The hero's title is the demo manifest's `metadata.title`, never typed into a component.

**2026-10-25 · T23a · `/protocol` FIG. 1 explodes the house tape's real page 3, and empty layers say so.**
- The exploded packet is computed, not drawn. `packetPlates()` (pure, `src/components/protocol/plates.ts`) reads the
  manifest through the Player's own music plan, `MOODS` and the engine's duck constant.
- The kit's `PacketExploded` renders the result and holds no story content.
- The Visual plate prints the path the download really writes. To guarantee that, the container's data-URL naming rule is
  now an exported pure helper, `packedAssetPath()`, which `buildStorysyncFromStory` uses itself.
- A layer the tape does not use prints a plain-words empty value in ink-3 italic.
- The Signature seal is drawn unsealed (a dashed outline) until a consent record exists, so the figure never implies
  consent the tape does not carry.
- The legacy v1 `signature.qrCode` is never surfaced.
- The figure is static at every width and motion preference, and is flat below 768 px.

**2026-10-25 · T17 · "Evening out each voice": loudness levelling before AAC.**
- **Where.** `src/lib/audio/level.ts` is pure: no DOM, no Web Audio, no dependencies. It runs on the device at publish, so a child's voice never leaves the device to be levelled. `normalizeNarration(blob, mime, { level: true })` uses it; without the option the function is byte-for-byte what it was, and `/classic` never passes it.
- **Measure.** Active-speech RMS is computed over 50 ms windows; windows under −50 dBFS are ignored, and an all-silent take is left alone.
- **Target and clamp.** −20 dBFS RMS. The gain is clamped to [−12, +18] dB. T17 proposed +15, but a −26 dBFS-peak whisper measures about −37 dBFS RMS, and +15 left it 2 dB short. No gain is applied within ±0.5 dB of the target. After the gain, the result is re-measured and nudged to within 0.1 dB, so a second pass is the identity.
- **Limiter.** A sample-wise soft knee from −6 dBFS, tanh-shaped with slope 1 at the knee, toward a −1 dBFS ceiling that no sample passes. Below the knee the gain is exactly linear.
- **Codec policy.**
  - WAV (16-bit PCM mono) is levelled in place, with the same header, rate and length.
  - Other WAV layouts are decoded, and stay as recorded when already even.
  - Draft Opus/WebM is decoded, levelled, then goes AAC, else WAV, in the same single pass.
  - AAC/MP4 (Safari) is decoded, levelled and re-encoded as AAC, but only where a WebCodecs AAC encoder exists. Otherwise it is left exactly as recorded (`aac-encoder-unavailable`), and never turned into a WAV just to level it (M3-PRD OQ 5).
  - Any compliant clip that will not decode (`undecodable`) or re-encode (`encode-failed`) is left as recorded.
  - Opus/WebM is never an output.
- **Once.** `RecordingMeta.levelled` marks a take that has been levelled or found even. Such a take passes straight through on later publishes, so a re-publish writes identical clips. A new take levels only its own page, and a clip published with levelling off is levelled on the next publish with it on.
- **UI.** The publish list gains "Evening out each voice" first (id `level`). Its detail is `<even>/<total>`, plus " · k left as recorded" for skipped takes, or "off", or "no recordings". It is always done: levelling never fails a publish.
- **Inspector.** Mix ends with the switch `#insp-level-voices`, on by default. Its setting, `StudioState.levelVoices`, is draft-only and never written to a manifest.
- **Label.** "Evening out each voice", not s09's "Voice clean-up (level, rumble)": no rumble filter is built (M3-PRD OQ 4).
- **Open for Jon.** OQ 4 (rumble high-pass and the s09 label), OQ 5 (the AAC passthrough policy), and OQ 6 (the −20 dBFS target, and now the +18 dB boost ceiling).

**2026-10-25 · T02b · A shared tape is read by its code only; migration 003 is HITL and pending Jon's apply.**

- **One way in.** A link holder reads a story only through `public.storybook_by_share_code(code text)`. It is
  SECURITY DEFINER, STABLE and STRICT, with `search_path = public`, and executable by `anon` and `authenticated`. It
  returns the one published storybook whose share code equals `code` exactly, with only the Reader's columns: no
  `user_id`, flags or counters.
- **Broad reads dropped.** Migration 003 drops "Anyone reads shared links", "Anyone reads public storybooks" and
  "Public media readable". Every owner policy stays. Media is not read separately, because pictures and narration
  live in `ssync_data`.
- **`is_public` still gates a link.** The function keeps today's rule that only published stories open by link, so the
  migration narrows access and never widens it.
- **The app does not wait for Jon.** `getStorybookByShareCode` calls the RPC first. Only on PGRST202/42883 ("function
  not found") does it fall back to the exact-match two-step select. Any other RPC error is reported as a `CloudError`.
  A code that is not lowercase hex never reaches the network.
- **Migration 003 is HITL and pending.** Jon applies `supabase/migrations/003_share_lookup_by_code.sql` to
  production. Until he does, the database still allows the enumeration that M0-PRD Open Question 1 describes, although
  nothing in `src/` performs it. Once he has, the fallback can be deleted.

**2026-10-25 · T07 · The landing's top nav overlays the hero's top padding.**

- **Overlay, not sticky.** `LandingNav` is absolutely positioned at the top of `.ls-hero`, as in s01 (bar y0–52, kicker y58). It is not a separate sticky header, so the hero fold measured by T06 is unchanged at 1080×675 and above.
- **Padding clamp.** To keep the bar off the kicker at every size, `landing-bands.css` sets `.ls-root .ls-hero { padding-top: clamp(3.625rem, 8.6svh, 4.5rem) }`. This only changes screens under 675px tall.
- **Phone menu is a disclosure.** A native button with `aria-expanded`/`aria-controls`, closed by Escape (focus back on the button), an outside pointer press, tabbing out of the nav, or following a link. There is no focus trap, because it is not a modal.
- **640–719px.** The row tightens (1rem edges, 12px gaps) so it holds with ≥12px of slack.

**2026-10-25 · T18 · A reply is a new tape that names what it answers: `signature.replyTo`, distinct from `remixOf`.**

- **Protocol.** `signature.replyTo` (optional string) is the share URL or id of the tape this one answers. A reply is
  a new tape, not a derivative, so it never uses `remixOf` and carries nothing of the answered tape: no pictures,
  words, voices, consent or title. It is in spec §7, the v2 schema (additive) and `SsyncSignature`. The validator says
  nothing about it.
- **The seed** (`src/lib/storysync/reply.ts`, pure) has the name to thank (the narrator, else the byline's lead name,
  else none), the title ("Thank you, <name>" / "Thank you"), the chip title, and `replyTo` (the tape's own `shareUrl`,
  else the link it was opened from in the form a publish writes it, else nothing; nothing is invented). It travels as
  a one-shot `sessionStorage` entry (`ssync-reply-seed`, strings only), written just before `/studio?reply=1` and
  removed by the Creator as it reads it, along with the URL flag. A refresh or a pasted URL gives the plain Creator.
- **Where the button shows.** Every tape the Read Room opens except the house tape (a link or a file). On it, the
  reply is the one filled gold action and "Make your own story" steps down to the gold outline. Pressing it silences
  narration and music before the Creator opens.
- **The Creator** opens one blank page with the default music and `signature.replyTo`, and keeps the chip title as
  draft-only state (`StudioState.reply`), never in a manifest. Over a saved story it asks "Reply to <title>?" (T15's
  dialog) in place of the restore prompt. Keep my story leaves the draft byte-identical. "Start a new story" and
  "delete everything" clear the reply. Publishing needs no change: the draft's signature is spread into the published
  one, `remixOf` stays tied to a re-voice, and an adult replying for herself consents with T14's `grantedBy: "self"`.

- **2026-10-25 · T23b · /protocol's cards column starts at 68rem (1088 px), not 1024 px.** FIG. 1's printed plates need
  their full 556 px. Beside the 428 px cards at 1024 px (iPad landscape) the figure got 492 px and its plates broke
  mid-word. At 68rem `.pr-wrap` reaches its max width, so the figure keeps 556 px from the first width that shows the
  column. Below that the cards follow the figure in one column. The hero's download keeps its 1024 px breakpoint.
  `tests/vision-protocol-cards.spec.ts` holds both widths (1024 × 768 and 1088 × 800).
- **2026-10-25 · T23b · /protocol's "Write your own player" snippet makes the optional layers optional.** *Needs Jon's
  explicit sign-off: the ticket asked for the reference's exact text, and this entry departs from it.* The page prints
  the reference's fflate snippet with `page.illustration?.url` and `page.text?.content`. Pictures and words are optional
  in SSYNC (only `metadata.title` is required), and the house tape's last page has no picture, so the reference's
  `page.illustration.url` throws on the very tape the page offers for download. The snippet is one constant
  (`src/components/protocol/snippet.ts`) that `tests/vision-protocol-cards.spec.ts` executes against the demo packed for
  real, so the page cannot show a player that does not run.
- **2026-10-25 · T23b · the validator console shows real verdicts, two of them on labelled copies.** `validationReport`
  (`src/lib/storysync/report.ts`) lays `validateManifest`'s verdict out as PASS / WARN / FAIL lines and never rewrites a
  sentence. The house tape passes cleanly, so the WARN (timestamp consent date) and the FAIL (a `.webm` narration) come
  from two hand-edited copies, each prefixed "a hand-edited copy:", in the validator's own words (double quotes kept).
  This is M5-PRD OQ 3, pending Jon.

- **2026-10-25 · T20a · The Read Room is a shelf: your tapes are radios on a ledge; pulling one out is the shipped
  delete.**
  
  - **What stands on the shelf.** Every row of this device's `ssync-library` and, when Supabase is configured and a
    grown-up is signed in, every row of their cloud library. They are merged by id (the cloud copy wins), newest first.
    The model is pure (`src/components/player/shelf.ts`). Nothing else is fetched and nothing is counted.
  - **Selecting is not opening.** Shelf tapes are `role=radio` in a "Your tapes" radio group (roving tabindex,
    arrows). The band's gold "Play this tape" opens the cover gate. The blank "Make your own" tape stays the shipped
    door (`.pl-choice-3`, a button), last on the same ledge. The house tape and the file door keep their own row.
  - **Pulling a tape out = delete everything.** It takes two presses ("Pull the tape out", then "Tap again to delete
    everything"); Escape or a new selection disarms. It runs `deleteBook(id)` (device copy, cloud row, share link) and
    clears the Studio draft only when that draft is this tape (`published.id` or `publishedIds`). The line "Pulled
    out. Pictures, voices, the saved copy and the link are gone." shows only after the delete has finished.
  - **Shelf tapes are yours**, so the Player does not offer "Send a thank-you back" on them (T18's rule: a link or a
    file, never the house tape).
  - **Kit.** `Shelf` + `ShelfTape` (LOCAL 8, with `selected`, `pulling`, `leaving`, `stamp` and the blank variant)
    and `TapeRibbon variant="loop"`. The two-column room waits for an `.rr-aside` (T22a).
  - **Test.** The blank tape is no longer a TapeLabel, so T05b's tape-stock tests count two labels on `/read` and
    check the blank as the dashed shelf face.

**2026-10-25 · T19 · READ THIS teleprompter in the Voice card.** While a take records a page with words, the Voice
card shows the page's `text.content` verbatim on a Register-B paper card above Stop: `role="note"` "Read this", no
highlight, no Tab stop (the scroller has `tabindex=-1`). It is a teleprompter, not a read-along (s03); the Stage stays
the Player's.
- Fit rule: while the card shows, the Voice body is two rows. The card is no taller than its words or 40 % of the
  screen, and gives way and scrolls first. The take never gets less than its own height.
- At ≥ 768 px the take uses T13a's compact arrangement (64 px disc beside its name), so Grandma's words fit whole at
  1180×820 and the room never scrolls.
- A docked column under 700 px tall shows no card: the take alone needs nearly all of it, and the Stage beside it
  already shows the same words.

**2026-10-25 · T20b · Sent to you keeps a link, not a tape; NEW means "received since your last look at the shelf".**

- **What is kept.** A tape opened from someone else's link stays on this device's shelf as a reference:
  `ssync-sent-to-you` = `{ v: 1, tapes: [{ code, title, author, narrator?, pages, runtime, addedAt }] }`, capped at 30
  (the oldest arrival goes), sanitized on every read (an entry with any other field is dropped whole). Never
  pictures, words, voices or URLs. The maker's delete therefore still removes every copy: the reference just resolves
  to nothing.
- **Yours or sent.** A resolved tape is yours, and never remembered, when its id or code is in this device's
  library or, signed in, in your cloud library. Cloud rows carry no code, so for them the match is the tape's
  identity: `metadata.created` to the ms, title, page count and Signature. The decision is made before the cover
  shows, and nothing is sent to decide it.
- **On the shelf.** References stand first on the same "Your tapes" ledge (NEW first, then newest), as radios with
  `data-sent`, no picture, the meta "FROM <AUTHOR> · N PAGE(S) · ~m:ss" and "SENT TO YOU" under the ledge.
  - "Play this tape" opens `/read?story=<code>`, and Close returns to the shelf.
  - "Take it off this shelf" forgets the reference in one press, with the line "Taken off this shelf. Only the
    person who made it can delete the tape itself."
  - A remembered dead link's missing state offers the same button.
- **NEW.** `ssync-shelf-visit` (one ISO time) is read once per visit on mount and rewritten. A reference added
  strictly after the previous visit is stamped NEW for the whole visit. Own tapes are never stamped.
- **Kit.** `ShelfTape` gains `newStamp` (tape-red NEW, −6°, in T20a's stamp slot) and `ledgeLabel` / `ledgeLabelId`
  (a mono label under the ledge).
- **PRIVACY.md** gains the two "What is stored where" rows.

**2026-10-25 · T21 · Resume keeps one page number per tape, on this device; the shelf chooses, every other door offers;
deleting the story forgets it everywhere.**

- **What is kept.** `ssync-resume` = `{ v: 1, tapes: { <key>: { page, of, at } } }`:
  - 1-based, page 2 onward;
  - capped at 50 tapes, with the least recently stopped dropped;
  - sanitized on every read (any other field drops the entry).
  Nothing else about reading is stored or sent: no history, no "heard", no counts, no weekdays.
- **The key.**
  - `code:<code>` from the tape's own `signature.shareUrl` `?story=`, else from the code it was opened by (a link's
    `?story=`, a shelf tape's library share code);
  - else `t:<metadata.created>|<metadata.title>`;
  - no key (not remembered) when a tape has none of these.
  - A sent tape on the shelf is `code:<its code>`, the key its link produces.
- **Who decides where it opens.**
  - The shelf always chooses: "Pick up where you left off" → N, "Start again" and "Play this tape" → 1. Its cover
    offers nothing.
  - A link, the house tape and a file offer a valid place on the cover ("You stopped at page N." + a ghost "Pick up
    where you left off", which is the same audio-unlock tap). Tap to Begin is always page 1.
  - A place whose `of` differs from the tape's page count is stale and never offered.
- **Forgetting.**
  - The end card clears the place.
  - Deleting a story clears every key any copy of it could be under: its link codes, `code:<library id>`, and
    `t:<created>|<title>`, both as stored and as played. This applies to the shelf's pull-out and to the Studio's
    "Pull the tape out — delete everything". One shared, SSR-safe helper does it,
    `src/components/player/resume-store.ts`, and `resume.ts` stays pure.
  - "Take it off this shelf" clears the sent tape's `code:` key. A tape someone sent is kept under that link code
    at every door.
  - "Start again" clears the old place once the tape has begun.
  - Clearing browser data clears it all.
  - PRIVACY.md "What is stored where" has the row.
- **Arrival.** The shelf selects the tape stopped in most recently, else the first. The Player reports settled pages
  and the end card through `onPage`; the Read Room alone writes storage.

**2026-10-25 · T22a "Read it in…" (the feeling).**
- **Panel**: the Read Room's right column at ≥ 1024px, or a block under the shelves below that. The column is the
  brief's 404px from 1024 to 1279px, so s07's shelf stands whole at 1140, and 472px from 1280px. It is about the
  selected shelf tape, or the house tape when the shelf is empty or the house row's "Read it in…" asked for it.
- **Moods**: a kit `MoodTapeChip` radio group, built from native radios, in `MOOD_NAMES` order, with names and blurbs
  verbatim from `moods.ts` and colours from `--mood-*`. The preselected mood is the target's first-page mood through
  T10's music plan, else Wonder; a sent tape gets Wonder.
- **Door**: "Make our own copy" goes to T15's `/studio?open=house|<share code>|<library id>&mood=<Mood>` with
  `router.push`, so there is no prefetch.
- **No runtime request from the panel**: the house tape's facts come from a build-time JSON import (as on the landing
  and `/protocol`). The panel's only network traffic is the house tape's own `/demo/images/` header picture,
  same-origin, and that picture is `loading="lazy"`.
- **When it shows**: the panel and its doors are not rendered while a `?story=` or `?demo=1` is opening.
- **"Who read it"**: the computer when no page carries a recorded voice; otherwise `metadata.narrator`, else
  "Someone". A sent tape's reference decides by its narrator.

**2026-10-25 · T22b "Read it in…" (whose voice).**
- **T22b · the chosen voice rides in the URL fragment.** "Read it in…" → "Make our own copy" appends the chosen name as
  `#voice=<name>` (not `&voice=`): a Next client navigation fetches the route with its query (`/studio?…&voice=Mom&_rsc=…`
  observed), and the ticket requires that names never leave the device; a fragment is never sent. The Creator reads
  `#voice=` (and a hand-typed `?voice=`) in T15's after-mount effect and cleans it off. Draft-only
  `StudioState.voiceName` prefills the gate's "read by"; the name reaches a manifest only as T03's narrator and T04b's
  consent voice.
- **T22b · known voices.** Narrators of every shelf tape (own and sent) and the lead names of your own tapes' consent
  voices, most recent first (own: saved; sent: arrived), case-insensitive dedupe keeping the most recent spelling, at
  most four; the consent fallback "narrator" is not a name; the target's own narrator is always in the row.
- **T22b · kit VoiceCassette** (brief LOCAL 6) built without its locked state; checked = label-yellow ring, reading
  now = slow reels + "READING NOW" caption (static under reduced motion).

**2026-10-25 · T24a · per-page moods (Inspector "whole story · page N", published per page, played per page)**
- **T24a · per-page moods are draft-only overrides.** `StudioState.pageMoods` (page id → mood) beside the story `mood`;
  never written to the draft's `page.music` (so stale page data still never wins); at publish every page's `music` is
  its effective mood (override, else story; absent with music off) and the overrides are re-keyed with the renumbered
  pages. Pure helpers in `src/components/studio/page-moods.ts`.
- **T24a · re-voice keeps the arc.** `open-tape.ts` reads each source page's mood through T10's `musicPlan` before
  re-voicing (house tape: 4–5 Adventure, 6–8 Calm over Wonder); `revoice.ts` unchanged; `?mood=` clears the arc.
- **T24a · Simple mode's Music card sets every page** (story mood + clears overrides) and says so first (M5-PRD open
  question 4 answered as the PRD's default).
- **T24a · Inspector order.** "mood · page N" comes before the whole-story `#insp-mood`, keeping T17's keyboard path
  (`#insp-mood` → the levelling switch).
- **T24a · `window.__ssyncStudio`** read-only getters (musicPlaying, moodName, crossfadeSeconds) mirror the Player's
  T10 hook for tests.
- **T24a · the gate's sheet names per-page moods.** T14's Sound band keeps its verbatim line for a one-mood tape and
  appends "· <Mood> on page(s) <runs>" for each other mood a page publishes (`tape-sheet.ts`, optional `pageMoods`),
  so "the sheet tells the truth" still holds; T14's house-tape test asserts the arc instead of one mood.

**2026-10-25 · T24b · "Type a feeling" (resolveMood on your own words, this page or every page)**
- **T24b · `explainMood` is `resolveMood` showing its work.** `src/lib/audio/moods.ts` exports `explainMood(value) →
  { mood, matched }`; `resolveMood` returns `explainMood(value).mood`, so the two share one decision path. `matched` is
  the normalised mood name or synonym that decided it, `null` for the house-default Wonder and for silence. Vocabulary
  lookups read own keys only (`"constructor"` is an unknown word, not `Object`).
- **T24b · the typed words are never kept.** "Type a feeling" holds the parent's words only in the Inspector field's
  component state (autocomplete off, spellcheck off); only the resolved mood name reaches the Studio, the draft, the
  manifest. The field says when Wonder is the house default rather than an understanding.
- **T24b · two explicit actions.** "Use for page N" (and Enter) sets the active page's own mood through T24a;
  "Use for every page" sets the story mood and clears every override (the Music card's rule). Each is announced
  ("Page 3 is Hush now." / "Every page is Hush now.").
- **T24b · Inspector keyboard order** is now page mood → story mood → `#insp-feeling` → its two buttons (when enabled)
  → T17's switch, following s09's row order.

**2026-10-27 · M6 · fidelity sweep fixes (critic panel → judge → adversarial verify → fix → independent review)**
- **M6 · kit BigButton gains an opt-in `shape="pill"`.** foundation.css draws `.ss-btn` as a 999px pill; the kit's
  16px BigButton stays the default (two-line doors), and Press play and the gate's actions opt into the pill.
- **M6 · the landing's visible doors-section head is removed** (supersedes T06's deviation): s01 lets the doors peek in
  at the fold; below 768px the hero drops its min-height so the doors follow the scroll hint.
- **M6 · phone full-bleed portrait-fit.** When the screen is narrower than 0.7 × the picture's own aspect, a full-bleed
  page fits the picture's width from the top over a mirrored, blurred foot of the same drawing, and the words sit under
  it. A per-page focal point would be a format change.
- **M6 · the deck foot never promises a turn mid-voice.** With a voice still speaking the foot says the page turns
  "3 s after the voice", not "next page in 3 s".
- **M6 · the cover gate blurs its own copy of the first drawing once** (s05: blur 22, brightness .5) instead of
  stacking a second blur on the room; high contrast keeps the plain dim.
- **M6 · /protocol.** One "Fig. 1" (the exploded packet); the older PacketDiagram keeps manifest order without a figure
  number. Scroll padding follows the sticky bar's measured height (`--pr-bar-h`).
- **M6 · gate.** The footer uses fg-3 (AA); a wrong answer's alert and `aria-invalid` stay until the parent types; a
  reply's gate opens with no grantor chosen (`initialGrantor={null}`); the multi-voice prompt and Continue's
  `aria-describedby` stay until every recorded voice has an answer.
- **M6 · publish honesty.** The voices step names what each take became ("Converting voices to AAC · n/n" verbatim only
  when every take is AAC; "· WAV" or "· a AAC · b WAV" otherwise). In device mode (no cloud library) the card offers no
  QR and no share sheet, because the link opens on this device only; the device note and Download remain. The ready card
  is a modal portalled to `<body>` with the Studio root `inert`. A reply's card says "Send it back to <name>".
- **M6 · nothing interrupts or leaks into a take.** Mid-take, Magic and Photo wait (aria-disabled, announced); play()
  refuses while recording (Play, Listen and Space share one handler); a take whose story changes while the microphone is
  starting is cancelled and announced; replaceStory/deleteEverything cancel any open recording. Draft codec line under
  Stop reports the negotiated mime, never a browser name.
- **M6 · phone Studio.** Below 640px the bar is one row (labelled Exit, title, a "More" popover holding Simple/Advanced
  and Open a tape, compact Finish keeping the name "Finish my story"). During a take the Voice sheet is opaque, keeps
  the photo whole above it, and is the only Stop. The filmstrip's move controls fold behind a 44px "move" key.
- **M6 · s09 Inspector** runs the full height beside the strip and transport; docked rows are denser (36px controls,
  `aria-valuetext` on sliders); headings and notes use fg-3; Music bed is a `role=switch`; mood icons follow the mood.
- **M6 · Read Room at ≥1024px** follows s07.html's own panel geometry (440px, 12px padding, 42px button) so the Read it
  in… panel fits the first screen; the resume band holds its four actions on one row (icon-only pull at 1024–1139px,
  still named).
- **M6 · shared `--ss-cream` (#F3E6C8)** for spoken read-along words and Stage words.
- **M6 · tests never rewrite tracked files.** Pictures go to test-results unless `VISION_EVIDENCE=1` (hand-back packet)
  or `UPDATE_SCREENSHOTS=1` (legacy tests/screenshots); every no-send check uses `watchSends` (ignores Next internals and
  `?_rsc=` route prefetches).

**2026-10-29 · M7 · hardening (REPORT §6 known bugs that needed no product decision)**
- **The ready card claims only what happened.** A failed save reads "NOT SAVED"; a cloud save with no link reads "IN
  YOUR CLOUD LIBRARY", never "ON THIS DEVICE". When `shareBook` throws with a sentence, the card shows it after "Saved
  on this device, but no link was made."; with no sentence the generic copy stays.
- **One clock for the gate.** The gate passes the moment it was stamped to publish; the consent record's date and the
  tape's © year come from that one moment, so they cannot straddle midnight. "Try again" reuses it.
- **The Music card keeps the bed playing.** Stopping playback takes `keepBed`; picking a page on the filmstrip or
  stepping pages with the Music card open keeps the bed and moves it to that page's mood. Closing the card still stops it.
- **Layout.** No sideways scroll at 320px (below 360px the transport keys are 46px with 8px gaps); the top bar stays one
  row at 640–767px ("Open a tape" is icon-only there, still named). A long voice name ends where the dashed line does,
  short of the record dot or plus. FIG. 1's Visual readout on `/protocol` wraps instead of ending in an ellipsis.
- **Repeated announcements re-announce.** "Type a feeling" clears the live region and writes again a frame later.
- **A paused browser voice resumes at the word it reached.** Pause still cancels speech (pause()/resume() is unreliable
  on Chrome for Android and network voices); play speaks the rest of the page from the last word boundary. A voice with
  no word boundaries still restarts its page.
- **No public-URL upload helper.** `uploadMedia` (getPublicUrl) is removed under the COPPA posture; media stays behind
  the by-code share model. The uncalled `consentRecords` is removed (superseded by `consentRecordsFor`).
- **One `MOOD_ICON`** in `studio-kit/mood-icons.ts`. The replace dialog no longer promises a draft download (drafts hold
  raw codecs and are never exported).
- **Left open, needs Jon:** a page with no music in a source tape opens in the Studio as the story mood, while the Player
  plays it silent. Matching the Player needs a "silent page" state the per-page mood store does not have (touches
  publish, Inspector, mood lane, Simple mode and the gate's sheet).

## 2026-11-01 · archipelago-2 mission kicked off (idea-storysync-poc-complete)
- Plan critic: series 1 (3 rounds) and series 2 (3 rounds) both hit the stop rule; the operator
  ruled "fix, then kick off" (ops/mission/contract.md A2). Every finding is recorded with its
  repair in ops/mission/plan-readiness.md.
- Merges to main follow contract section 2: a green `run_phase.py` of a merging phase at the PR
  head, CI green, up to date with main, a merge commit (no squash or rebase).
- Main's ruleset (ops/mission/hitl/ruleset.md) is the operator's act; until it is attested, CI
  counts as advisory (contract section 5).

## 2026-11-01 · P2 (C5): the Stage on a phone held sideways
- tests/a2-layout.spec.ts (registered first) found the Studio's picture zone collapsing under
  600 px tall in landscape: a 24 px photo at 844×390, none at 667×375, and the READ THIS
  textarea over "Add a picture". Below 600 px the room is not locked to one screen, so the
  Stage row had no height to give. Fix: on landscape screens under 600 px tall the picture
  zone holds max(150px, 50dvh) and the rest of the room follows it down the page.
- P2 review (P2-R1-01): mid-take on a landscape phone the photo was buried (0 px uncovered at
  844×390 and 667×375: the sheet or card over it, and the page scrolled away). Under 600 px tall
  in landscape (below 1024 px wide) a take now lays the room out as one screen: the photo on the
  left, the Voice card docked on the right (min(400px, 52vw)), and the strip, rail, transport and
  the Stage's words step aside (pages are locked mid-take, the card has its own Stop, READ THIS
  carries the words).
- P2 review round 2: the landscape take must never leave the child without a Stop (P2-R2-01).
  The transport steps aside only while the Voice card is open (`data-take-card`); closing the
  card mid-take brings the transport's Stop back under the photo. Focus follows the one live
  Stop at every width (`stopAside`), and focus left on a control the layout has hidden counts
  as lost (P2-R2-02).

## 2026-11-01 · P3 (C6): accessibility fixes the axe judge found
- Contrast: the landing deck readout's amber 0.5→0.64 alpha (3.4→4.9:1); the READ THIS label and
  the Listening pill use the existing ink red `--ss-red-ink` (#b4301f) for text on paper and
  under white type; the dot and the ring keep tape red.
- Keyboard: the protocol format table's sideways scroller is a named region with a Tab stop;
  READ THIS words take a Tab stop (a named region) only while they overflow, so Tab still runs
  Close Voice → Stop when they fit (T19's rule holds for words that fit).
- P2-R3-02: closing the Voice card mid-take on a landscape phone brings the page's words back
  as a compact line; the Stage's head row, status line and progress rule step aside (the
  Listening pill and the transport carry the take), keeping the photo ≥120 px.
- Follow-up (P3-R1-03, P3-R2-02): the protocol format table's scroller, like READ THIS, is a
  named region with a Tab stop only while it actually scrolls; both re-measure when a web font
  swaps in, as well as on resize.

## 2026-11-01 · P4 (C7): first-load JavaScript within a reasoned budget
- Budget (contract A7, judges/js-budget.json): 170 KB gzip for /, /read, /protocol; 250 KB for
  /studio. Measured by js_measure.mjs on a production build: scripts requested up to load.
- What moved off first load: the Supabase client (src/lib/supabase-lazy.ts loads `./supabase`
  on the first cloud call; "is the cloud configured" is read from the public env vars; /classic
  keeps the direct import), the AAC encoder (imported at publish), the ZIP reader (imported
  when a .storysync file is opened), and the Player (next/dynamic: /read shows the shelf first;
  a share link fetches the Player while the tape loads).
- Before → after: /read 248 → 161 KB, /studio 295 → 232 KB, / 143 → 139 KB, /protocol 167 → 164 KB.

## 2026-11-01 · P4 round 1 (C7): the Player a share link opens is measured, and within budget
- Correction to the entry above: "a share link fetches the Player while the tape loads" was not
  true at 509e62f. The Player was a next/dynamic chunk fetched only once the tape was ready (a
  blank screen meanwhile), the judge never measured it, and with a cloud configured the shelf
  loaded supabase-js on every visit (P4-R1-01, -02, -04).
- The judge (contract A9) now measures `/read?demo=1` and `/read?story=<code>` (the cloud
  answered with the house tape) until the cover shows, on a build with a placeholder cloud
  project, counting every script the page requests; link prefetch is excluded.
- A share code resolves over plain PostgREST requests (src/lib/share-lookup.ts: the by-code
  RPC, then the pre-003 two-step select), as the anonymous visitor supabase-js would be for
  it. supabase-js loads for the shelf only with a sign-in stored on this device
  (`sb-<ref>-auth-token`), and for publishing. A failed fetch of it is retried next call and
  reported as `CloudError("network")`.
- Every way a tape opens fetches the Player as it starts (`loadPlayer`), the reels stay up if
  the tape is first, and a Player that cannot be fetched says so with Try again. The end card
  (and its QR encoder) loads while the last page plays, with a plain end-of-tape fallback; the
  "Read it in…" panel, the house tape and the tape library load in the room that shows them.
- Measured: / 140 KB, /read 161, /read?demo=1 165, the share link 168, /protocol 164,
  /studio 232. The share link has the least headroom (about 2 KB): anything new on the
  Player's path should be weighed against it.

## 2026-11-01 · P5 (C8, C2b): the judges land; both gates cannot run in this container
- P4-R3-01: pulling a tape out sweeps this device's copy (`src/lib/device-library.ts`, imported
  by the Read Room) and its draft before any cloud code is fetched; the library code is fetched
  only when a cloud is configured. Offline, a child's voice still leaves the device. If the
  cloud half then fails, the parent is told the device copy is gone and the cloud copy stays.
- C2b's judge `tests/a2-aac.spec.ts` (contract A12): a Chrome-style take (Opus/WebM) must
  publish as AAC, never WAV, and a Safari-style take (real AAC/MP4, `tests/fixtures/aac-tone.m4a`)
  must stay AAC; both play through in the Player with no media error.
- P5 ran at aec4631: P5-G1 (WebKit) and P5-G2 (AAC encoder) both exit 77. This container has
  only Chromium 153, with no AAC encoder, and the Playwright download host is blocked, so C8
  and C2b stay unverified. They need a machine with WebKit and a WebCodecs AAC encoder (a Mac:
  `npx playwright install webkit`, and Chrome on macOS has one).

## 2026-11-01 · P5, continued: the codec rule meets Chromium's MP4 (A13)
- Probing for P5 found that Chromium (126+) records Opus inside MP4 when asked for "audio/mp4"
  (`audio/mp4;codecs=opus`, an `Opus` sample entry with its `dOps` box). The recorder asked for
  a bare MP4 first, and publish passed every MP4 through as AAC, so a Chrome take could be
  published as Opus labelled AAC.
  - The recorder now asks for `audio/mp4;codecs=mp4a.40.2` first, then WebM, and a bare MP4
    only last.
  - Publish calls an MP4 AAC only when neither its type nor its sample description says Opus
    (`recordedAsAac`, transcode.ts). Anything else goes through the draft ladder (AAC where
    WebCodecs can, else WAV).
  - `isPublishCompliant` refuses any type naming opus, webm or ogg.
  - Pinned by tests/a2-codec.spec.ts, which fails on the old rule.
- The AAC gate's encoder probe ran on `about:blank`. WebCodecs is secure-context only, so a
  capable browser read as incapable. The probe now runs from a page served on 127.0.0.1. The
  answer here is unchanged: Opus yes, AAC no (exit 77).
- This Chromium cannot decode AAC either, so neither of tests/a2-aac.spec.ts's two tests can
  pass here (A13 corrects A12's text, which said the Safari-path test passes).

## 2026-11-05 · P6 (close): republished takes re-checked; one-tap deletion says exactly what happened
- This supersedes the P5 entry's line that, when the cloud half fails, "the parent is told the
  device copy is gone and the cloud copy stays". The room no longer claims a cloud copy exists.
- P6-R1-01: a take an earlier publish labelled `aac` was passed straight through on republish.
  Before the codec check, that label could sit on Chromium's Opus-in-MP4. The Studio now
  re-checks the bytes of every take labelled AAC (`recordedAsAac`); Opus goes through the
  ladder. A tape already handed out keeps its narration until it is republished.
- P6-R1-02: pulling a tape out is `pullTapeOut` (src/lib/device-library.ts). It sweeps this
  device's copy first, then the cloud half when a cloud is configured. It forgets the draft and
  reading places only once a copy is really gone, and reports gone / cloud-unreached / kept.
  `pullOutcomeLine` gives the words. For an unreachable cloud they are "Taken off this device.
  The cloud library could not be reached, so a cloud copy may still be there." A cloud-only
  tape whose cloud cannot be reached keeps its draft and places.
- Judged by tests/a2-codec.spec.ts and tests/a2-pullout.spec.ts (contract A15, A16).

## 2026-11-16 · C2b on a Mac: WebKit's AAC description is an ES_Descriptor
- P5's gates ran on a Mac on 2026-11-09 (WebKit 26.0) and the AAC gate failed: every take
  publish re-encoded in WebKit was AAC/MP4 that no browser could decode. Measured 2026-11-16:
  WebKit's `AudioEncoder` gives `decoderConfig.description` as a 39-byte MPEG-4 ES_Descriptor
  (the 2-byte AudioSpecificConfig 0x1188 inside tag 5); Chromium gives the bare 2 bytes.
  mp4-muxer 5.2.2 writes whatever it is given into `esds`, so WebKit's was nested in a second
  descriptor. The same chunks muxed with the bare config decode in WebKit, Chromium and Chrome.
- Fix (`src/lib/audio/transcode.ts`): `aacSpecificConfig` reduces either shape to the bare
  config before the muxer sees it (null, so the muxer's own config from rate and channels, for
  anything else). `encodeAacM4a` also decodes what it wrote and throws if that fails, so the
  existing ladders fall back (WAV, or the take as recorded) and no undecodable AAC is published.
- Who met it: Safari records AAC/MP4 and publishes it as recorded, so only a take Safari
  re-encodes was affected: one changed by "Evening out each voice", or a non-AAC draft
  published from Safari.
- `tests/aac-description.spec.ts` (new, registered): the two shapes Node-side, and in the
  Studio an encoder standing in for WebKit's (real AAC frames, WebKit's own description bytes).
  The real-WebKit proof is still the P5 gate on a Mac.

## 2026-12-24 · A desktop app, three front pages and a redesign, all proposed on one branch
- `desktop/` holds a Tauri 2 shell around the static export (`STORYSYNC_EXPORT=1`), built and driven
  in CI on Windows, macOS and Ubuntu, and by hand on Arch Linux. It is an unsigned test build.
  Tauri was chosen over Electron for size and because WebKitGTK publishes AAC on Linux, where
  Chrome and Chromium cannot. Five WebKitGTK sound faults are worked around inside the shell
  (`desktop/README.md`). The shell switches the website's service worker off, because on Windows it
  answered for pages that live in the program.
- `docs/launch/` holds three working front pages, a prototype studio, a State of the Union and a
  plan. They are static, sit outside the app, and change nothing on the live site. The hang-up bag
  is recommended for the front: three of four blind AI reviewers put it first, against the page the
  builder preferred (House lights). No family has been asked yet.
- `docs/redesign-direction.md` proposes replacing Simple and Advanced with one dial: Listen, Tell,
  Arrange, Direct, Build. It also proposes making in daylight, which would reverse the locked navy
  background. **Both wait for the owner.**
- Left alone on purpose: `src/lib/audio/transcode.ts`. PR #13 rewrites the lines that would hold the
  permanent fix for WebKitGTK's repeated AAC timestamps, so that fix follows #13.

## 2026-12-25 · The hang-up bag is the front page
- The owner asked for it ("Build the front page"). `/` is now The hang-up bag, drawn first in
  `docs/launch/1-library/`: read-along bags on a library rail, in daylight. It replaces the
  cassette-into-deck landing, whose hero, bands, sky and nav are deleted with the kit's `Cassette`,
  which nothing else used. The studio, the reader and /protocol keep the two registers of
  `docs/design-direction.md`; whether they follow into daylight is still open.
- Press play no longer goes to `/read?demo=1`. The story comes off the rail and reads itself where
  you are. `/read` stays one press away ("Open a story") at every size.
- The demo tape has a voice on this page: eight AAC readings by an open computer voice (Kokoro),
  with a time for every word, in `public/demo/voice/` and `public/demo/brave-little-star.voice.json`.
  The manifest itself is unchanged, so `/read?demo=1` still uses the browser's voice. The page says
  the voice is a computer's. A person should read it one day.
- Page one can be recorded here. The take lives in the page's memory: not stored, not sent, gone
  when you leave, also when Back brings the page out of the browser's memory (PRIVACY.md). Anything
  saved to the library or shared still goes through the Creator and its parental gate.
- The page has its own style sheet and two self-hosted faces (Caprasimo, Andika). All of its rules
  sit inside `.landing`, so they cannot reach another page after an in-app visit. The exception is
  the `art-*` classes: they colour shapes inside `<symbol>`, and the copies `<use>` makes do not
  match a rule that starts from an ancestor.
- The front page uses none of the studio's fonts, so the root layout no longer preloads them. The
  pages that use them import `src/app/studio-fonts.ts`, which preloads the same seven files there.
- It differs from the drawing in one way that matters: on a phone the rail slides sideways, so all
  five bags can be reached. The drawing hid two of them.
- The service worker is v3. It keeps the demo voice once it has been heard, and no longer answers a
  missing sound with the home page.
- A page whose voice fails to load, or takes more than six seconds, runs its words in silence and
  asks for the voice again on the next visit. A melody that is late comes in when it is here. The recorder keeps a take when its microphone is
  unplugged part way, and closes the microphone when a recording cannot start.
- Judged by `tests/front-page.spec.ts` and the unchanged landing checks (contract A21).

## 2026-12-27 · "Everything deleted." only when it is
- `deleteBooks` returns the copies it could not remove, and the studio shows them in a note under
  the top bar with "Try again". Ids and reasons are kept in this browser (`ssync-undeleted`), never
  content, so the offer survives a closed tab. Signing in tries them again by itself.
- Row level security answers a signed-out delete with no rows and no error, so `deleteStorybook`
  returns how many rows went, and none while signed out counts as not deleted. None while signed in
  counts as already gone.
- A copy kept on the device in place of a cloud one is marked `inCloud`, so a tape that was only ever
  on this device raises no false alarm.
