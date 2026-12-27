# StorySync design review

The ten Vision Reel screens beside the app as it stands today: what was built, what was built differently and why, what was left out by design, and the calls still waiting on you.

- **Mark it live:** <https://claude.ai/artifact/VNvhiXnZnqTHvDFxKyFfbk> is this review as a page with Keep, Rework and Add buttons and a note on every item, saved as you go. It is private to its owner.
- **The full layout:** `index.html` in this folder is that page. Open it in a browser; away from claude.ai it is read-only.
- **Or mark this file:** fill in [the table at the end](#your-marks) and commit it.
- **The reel itself:** [`docs/vision/reel/index.html`](../reel/index.html); the build plan is [`docs/vision/HANDOFF.md`](../HANDOFF.md) and the build report [`docs/vision/evidence/REPORT.md`](../evidence/REPORT.md).

| Screens built | Tickets shipped | Open calls | Build claims verified |
|---|---|---|---|
| 8 of 10, and one more in part | 34, T00 to T24b | 23 | 8 of 12, band 3 of 5 |

Today's screenshots come from a production build of main (6bbf03c), driven into each reference state by `tests/vision-fidelity.spec.ts`. The family in the reel is invented, and its names never enter `src/` or `public/`.

## The ten screens

Screens 1 to 8 are built, each with small, recorded differences. Screen 9 is built as far as the web Studio goes, and screen 10 is Phase 3 by design.

| Track | Screen | Status | Open calls |
|---|---|---|---|
| A1 | [Press play](#s01) | Built | [Q20](#q20) |
| A2 | [The room around a page](#s02) | Built | [Q14](#q14), [Q22](#q22), [Q9](#q9) |
| A3 | [Snap. Tell. Hear it.](#s03) | Built | [Q17](#q17), [Q16](#q16) |
| A4 | [A grown-up moment](#s04) | Built | [Q17](#q17) |
| A5 | [One link, Grandma's iPhone](#s05) | Built | [Q15](#q15), [Q17](#q17), [Q6](#q6), [Q13](#q13), [Q10](#q10) |
| B1 | [Grandma answers back](#s06) | Built | [Q12](#q12), [Q11](#q11), [Q18](#q18) |
| B2 | [Our shelf](#s07) | Built | [Q18](#q18), [Q5](#q5) |
| B3 | [One file holds the whole storybook](#s08) | Built | [Q8](#q8), [Q19](#q19) |
| B4 | [Both are the same room](#s09) | Web part built | [Q19](#q19), [Silent](#silent) |
| B5 | [Room 4, and the shelf to come](#s10) | Phase 3 | [Phase 3](#p3-schools) |

### Side A: receive, make, hand over

<a id="s01"></a>

#### A1 · Press play

*Laptop and phone. Sunday 7:52 pm, first contact.* Status: **Built**

> The front door and the only spectacle in StorySync: the house tape slides into a deck under page 1's star. Beside it, the phone version has already gone calm, with two doors, the library-cassette words and the three surfaces that share one file.

<table><tr><th>Vision Reel</th><th>Today: Laptop, 1080×675</th></tr><tr><td><img src="img/ref-s01.jpg" width="440" alt="Vision Reel reference, screen 1"></td><td><img src="img/now-s01-landing-1080x675.jpg" width="440" alt="Today: Laptop, 1080×675"></td></tr></table>

More of today: [Phone, 390×844](img/now-s01-landing-390x844.jpg), [Reduced motion: the tape is already seated](img/now-s01-landing-1080x675-reduced.jpg).

**Built**

- The cassette pressed into the deck, the one spectacle. Under reduced motion it is still and already seated.
- The teaser label is computed from the tape: “~1:47 · READ-ALONG”.
- The “Remember the magic?” band, the “Three surfaces · one file” row, the company line and a top nav with a phone menu.
- A gold Press play pill, and door cards that peek in at the fold.
- 140 KB of first-load JavaScript against a 170 KB budget.

**Built differently**

- At rest the deck reads “DECK · READY”, not the frozen “PLAY · SIDE A”. No motion blur or ghost trails.
- “How the magic works” and the protocol teaser still sit above the footer. The reference phone column drops them.
- The doors are larger than the reference, so the phone page runs longer.
- The phone menu button is 44 px, not 36, for the tap-target rule.
- From 960 px the band and the surfaces row sit side by side. The reference only drew the phone.

**Not built, by design**

- Nothing. All of it was in scope.

**Open calls for you**

- [Q20](#q20) Retire the two extra sections, the wordmark icon, an in-app privacy page

<a id="s02"></a>

#### A2 · The room around a page

*Laptop. Sunday 7:53 pm, page 2 of 8.* Status: **Built**

> The house tape reading itself on the family laptop: an open book in a room lit by its own colours, the word “cats” glowing. The deck chip shows the three cassette sounds at once: the narrator, the melody dipping under it and the chime waiting for the turn.

<table><tr><th>Vision Reel</th><th>Today: Laptop, 1120×700</th></tr><tr><td><img src="img/ref-s02.jpg" width="440" alt="Vision Reel reference, screen 2"></td><td><img src="img/now-s02-reader-1120x700.jpg" width="440" alt="Today: Laptop, 1120×700"></td></tr></table>

More of today: [Phone, 375×812](img/now-s02-reader-375x812.jpg).

**Built**

- An art-dominant two-page spread from 1024 px landscape. Phones keep full-bleed.
- The deck chip: VOICE with the narrator's name, MELODY “12 dB under the voice”, and a CHIME countdown.
- Tape packs on the reels follow your place, and a per-page tape strip fills.
- Per-page moods and crossfades from one music plan.
- The storyteller's accessibility defaults, marked “Set by the storyteller”. A viewer's own choice still wins.
- A gold current word with an underline and halo. Space pauses, P toggles music, focus wakes the chrome.

**Built differently**

- The book is 950×532, a little smaller and lower, so it clears the chip.
- Chips are 44 px tall (reference 30) for touch.
- CHIME says “after the voice” while the voice speaks and counts down only during the hold. On the last page it says “last page”.
- Pack discs are smaller: 31 and 21 px against 38 and 29.
- Between 768 and 850 px the chip's VOICE and MELODY rows are cut with an ellipsis.

**Not built, by design**

- Tap a word and the picture answers (word hotspots). Idea.

**Open calls for you**

- [Q14](#q14) Fullscreen on open, behind Tap to Begin
- [Q22](#q22) Should the automatic last-page end chime?
- [Q9](#q9) Whose name follows “VOICE:”

<a id="s03"></a>

#### A3 · Snap. Tell. Hear it.

*Tablet. Monday 6:05 pm, page 3 of 5.* Status: **Built**

> The North Star, happening: a four-year-old photographs her crayon drawings and tells each page in her own voice, with gentle music already underneath. Three big tools around a glowing Stage, and a tape-red ring that means the tape is listening.

<table><tr><th>Vision Reel</th><th>Today: Tablet, 1180×820</th></tr><tr><td><img src="img/ref-s03.jpg" width="440" alt="Vision Reel reference, screen 3"></td><td><img src="img/now-s03-studio-1180x820.jpg" width="440" alt="Today: Tablet, 1180×820"></td></tr></table>

More of today: [Recording, with READ THIS](img/now-s03-studio-1180x820-recording.jpg), [Phone, 375×812](img/now-s03-studio-375x812.jpg).

**Built**

- Three tools on the rail with Magic set apart. The Stage borrows the Player's light, and a tape-red ring circles the photo during a take.
- The filmstrip is one scrolling tape with a per-page mood lane. “Snap the next drawing” adds a page and opens the camera.
- READ THIS: while recording, the page's words sit in large type above Stop.
- Nothing can interrupt or leak into a take. The room fits one screen from 768 px, and landscape phones keep the photo in view.
- A published tape can never carry Opus or WebM narration.

**Built differently**

- The Magic tile is 44 px (reference 64).
- Words don't light up during a take, which would need on-device alignment. READ THIS shows them unlit.
- No “words typed by Mom” credit line, because no manifest field carries it.
- The mood lane is per-page segments, not one gradient, so each page can have its own mood.
- Shipped controls kept: the Close Voice key, the Stage VOICE chip, the Listen and Delete block, the mode switch and a 40 px Finish.

**Not built, by design**

- The listening mascot and the giant “Hear it” button. Idea.

**Open calls for you**

- [Q17](#q17) New copy: the trust line, the Snap tile, the 15 MB warning
- [Q16](#q16) Keep the voices when you reopen your own tape

<a id="s04"></a>

#### A4 · A grown-up moment

*Tablet. Monday 6:09 pm, before anything leaves.* Status: **Built**

> Before anything leaves the tablet, a grown-up answers a question no pre-reader can tap through and gives consent in one sentence. Beside the gate, a printed sheet lists everything inside the tape, and ticking the box inks a stamp onto the Signature layer.

<table><tr><th>Vision Reel</th><th>Today: Tablet, 1180×820</th></tr><tr><td><img src="img/ref-s04.jpg" width="440" alt="Vision Reel reference, screen 4"></td><td><img src="img/now-s04-gate-1180x820.jpg" width="440" alt="Today: Tablet, 1180×820"></td></tr></table>

More of today: [Consent ticked, stamp inked](img/now-s04-gate-1180x820-stamped.jpg).

**Built**

- The gate asks once for each recorded voice and refuses a tape with a voice nobody consented for.
- “What goes into your tape”: a printed sheet of the seven layers of this story. Ticking consent inks the stamp.
- “Whose voice is on this tape?”, with a grown-up's own voice recorded as self-consent.
- Consent dates are plain calendar days. The validator warns about a bad date and never fails the tape.
- A wrong answer's alert stays until the parent types again, and focus returns on close.

**Built differently**

- It says DEVICE, not TABLET. The app can't know the device.
- The bands use generic wording (“5 pictures · about 70 KB each”), not the family's credits.
- No live ✓ on the answer, so a pre-reader can't type numbers until it turns green.
- The question is random each time. The reference shows 7 × 6.
- The voice glyph is a standard waveform icon, not the 15-bar mini waveform.

**Not built, by design**

- Nothing. All of it was in scope.

**Open calls for you**

- [Q17](#q17) The adult trust line “Your voice never goes anywhere without you.”

<a id="s05"></a>

#### A5 · One link, Grandma's iPhone

*Tablet and iPhone. Monday 6:11 pm, shared by text.* Status: **Built**

> The tape prints with the child's drawing on its label and “Made in 7:48” beside it: a private link, a QR, a file and a delete that really deletes. On Grandma's iPhone, one tap later, the word “window” lights up in Mia's own voice.

<table><tr><th>Vision Reel</th><th>Today: Publish card, 1180×820</th></tr><tr><td><img src="img/ref-s05.jpg" width="440" alt="Vision Reel reference, screen 5"></td><td><img src="img/now-s05-publish-1180x820.jpg" width="440" alt="Today: Publish card, 1180×820"></td></tr></table>

More of today: [The phone reader on page 3](img/now-s05-reader-390x844-page3.jpg), [Tap to Begin on the phone](img/now-s05-reader-390x844.jpg), [Publish card on a phone](img/now-s05-publish-375x812.jpg).

**Built**

- The publish card: the first page on the tape label, layer chips with “consent written”, a size meter against 15 MB and “Pull the tape out — delete everything”.
- Share codes are 128-bit, and links can't be listed once migration 003 is applied.
- The narrator is written into the tape: “VOICE: name” on the cover and in the deck chip.
- Each take is evened out on the device to −20 dBFS before encoding.
- Narration publishes as AAC/M4A with a WAV fallback, and the voices step says what each take really became.
- The unlisted link, QR, `.storysync` download and “Made in m:ss” were already live before this build.

**Built differently**

- “Evening out each voice” is the first step and shows as done. s09 calls it “Voice clean-up (level, rumble)”, but there is no rumble filter.
- The biggest boost allowed is +18 dB, not +15, so the quietest test clip can reach −20.
- Without a cloud library the card offers no QR and no share sheet, because the link only opens on this device.
- Test tapes carry WAV narration (1.1 MB), since nothing in this environment can encode AAC.

**Not built, by design**

- The passport-stamp ribbon. It explains the journey; it isn't UI.

**Open calls for you**

- [Q15](#q15) Levelling: rumble filter, −20 or −18 dBFS, the +18 dB ceiling
- [Q17](#q17) Over 15 MB shows red but isn't blocked
- [Q6](#q6) Device-mode files carry a device-only link
- [Q13](#q13) Keep the full URL in the QR row
- [Q10](#q10) Old 64-bit links

### Side B: answer, keep, open up, grow

Screens 6 and 7 were marked Next in the reel and are built now. Screen 9's desktop app and screen 10's classroom stay drawn, not built.

<a id="s06"></a>

#### B1 · Grandma answers back

*Two iPhones. Monday 6:31 pm, the reply.* Status: **Built**

> The tape ends on liner notes: who drew it, whose voice, and the consent record inside the file. Then a new button, send a thank-you back. Grandma records one page in her own voice on her own phone, reading her words in large type.

<table><tr><th>Vision Reel</th><th>Today: End card with liner notes</th></tr><tr><td><img src="img/ref-s06.jpg" width="440" alt="Vision Reel reference, screen 6"></td><td><img src="img/now-s06-endcard-390x844.jpg" width="230" alt="Today: End card with liner notes"></td></tr></table>

More of today: [The one-page reply](img/now-s06-reply-390x844.jpg), [Recording, with READ THIS](img/now-s06-reply-390x844-readthis.jpg).

**Built**

- The end card prints liner notes built only from the tape, and links “What's inside this tape?” to `/protocol`.
- “Send a thank-you back” opens the Creator as a one-page reply and records which tape it answers.
- READ THIS shows the page's words in large type while she records.
- A grown-up recording their own voice consents for themselves.

**Built differently**

- Liner-note rows are derived (“5 pictures”, “35 words on 5 pages”). There is no MADE IN row, since the tape has no credits or making-time field.
- The reply says “its own little tape”, not “her own”. The app can't know pronouns.
- The reply title is prefilled “Thank you, name”.
- READ THIS lives in the Voice sheet, so the Stage stays identical to the Player.

**Not built, by design**

- “Keep it on this phone” for offline tapes. Idea.

**Open calls for you**

- [Q12](#q12) Credits and making time on the J-card
- [Q11](#q11) Replies and remixes carry the source tape's link
- [Q18](#q18) Shelf and reply wording

<a id="s07"></a>

#### B2 · Our shelf

*Laptop. Tuesday 7:40 am, breakfast.* Status: **Built**

> A library is cassettes on a shelf: Grandma's reply stamped NEW, Mia's tape lifted in gold, one half pulled out because deleting means pulling the tape out. Beside the shelf sits the wedge: any storybook can read itself in the voices and mood you choose.

<table><tr><th>Vision Reel</th><th>Today: Laptop, 1140×712</th></tr><tr><td><img src="img/ref-s07.jpg" width="440" alt="Vision Reel reference, screen 7"></td><td><img src="img/now-s07-shelf-1140x712.jpg" width="440" alt="Today: Laptop, 1140×712"></td></tr></table>

**Built**

- The Read Room is a ledge of cassettes, device and cloud tapes together. Pulling a tape out (two presses) runs the full delete, offline too.
- Sent to you: tapes opened from someone's link stay as references, with a NEW stamp, at most 30.
- Resume: “You stopped at page N.”, kept on this device only.
- Read it in…: eight mood chips, a “Make our own copy” door, and blank cassettes for the voices this device knows.

**Built differently**

- The house tape is a door in its own row, not a face on the shelf.
- Resume shows a place, not “On Sunday you heard all 8 pages”. Listening history is not kept.
- Sent tapes have no picture. A cached thumbnail would be a copy the maker's delete couldn't reach.
- The chosen voice travels in the link's `#fragment`, so a name never reaches server logs.

**Not built, by design**

- Search, genre pills, “Keep tapes on this laptop”, the curated catalog with sealed originals, Premium badges. Ideas.
- Made voices. Phase 3.

**Open calls for you**

- [Q18](#q18) Six shelf details to confirm
- [Q5](#q5) The home link's background prefetch

<a id="s08"></a>

#### B3 · One file holds the whole storybook

*Laptop and e-reader. Saturday 9:40 am, taking it apart.* Status: **Built**

> The SSYNC protocol taken apart on Marco's desk: page 3 of Mia's tape explodes into seven printed layers, next to the codec rule, a validator and the few lines it takes to write your own player.

<table><tr><th>Vision Reel</th><th>Today: FIG. 1, the exploded page</th></tr><tr><td><img src="img/ref-s08.jpg" width="440" alt="Vision Reel reference, screen 8"></td><td><img src="img/now-s08-protocol-1140x712-fig.jpg" width="440" alt="Today: FIG. 1, the exploded page"></td></tr></table>

More of today: [Hero and download](img/now-s08-protocol-1140x712.jpg), [FIG. 1 on a phone](img/now-s08-protocol-375x812-fig.jpg), [Phone, 375×812](img/now-s08-protocol-375x812.jpg).

**Built**

- FIG. 1 takes a real page apart into seven printed plates. A layer the tape doesn't carry says so in plain words.
- The codec rule as MUST, MAY and MUST NOT.
- A validator console that prints real verdicts.
- “Write your own player”: a snippet tested against the packed house tape. The download moved into the hero.

**Built differently**

- It explodes the house tape's page 3, not the tape you came from. Its Voice and Signature plates are honestly empty.
- The player snippet adds two `?.` so it doesn't throw on a page with no picture.
- Only FIG. 1 is numbered. The older seven-band diagram stays, unnumbered.
- Connectors are paper dashes, because ink would vanish on navy.

**Not built, by design**

- Nothing. The e-reader player in the reference is illustrative.

**Open calls for you**

- [Q8](#q8) Approve the two `?.` in the snippet
- [Q19](#q19) Explode the tape you came from; keep the validator's wording

<a id="s09"></a>

#### B4 · Both are the same room

*Desktop app. Saturday 10:15 am, imagined in Phase 3.* Status: **Web part built**

> Advanced, shown late and as depth: the same Stage and tape with the engineer's tools beside it. Imagined in the Phase 3 desktop Creator, the family re-voices the house tape on a timeline whose lanes are the SSYNC layers.

<table><tr><th>Vision Reel</th><th>Today: Advanced mode in the web Studio, 1290×900</th></tr><tr><td><img src="img/ref-s09.jpg" width="440" alt="Vision Reel reference, screen 9"></td><td><img src="img/now-s09-advanced-1290x900.jpg" width="440" alt="Today: Advanced mode in the web Studio, 1290×900"></td></tr></table>

**Built**

- Per-page moods: “mood · page N” overrides, published as each page's music and played per page.
- Type a feeling: your words map to one of the eight moods (“a quiet lullaby for bedtime” becomes Hush). The words are never stored.
- An “Evening out each voice” switch in the Inspector.
- A full-height Inspector with denser rows.

**Built differently**

- The page mood select sits above the whole-story select, and both are native selects.
- Two explicit buttons, “Use for page N” and “Use for every page”, instead of one arrow.

**Not built, by design**

- The desktop app window, the multi-lane timeline, Cast (several narrators per page) and the sound-effects lane. Phase 3.

**Open calls for you**

- [Q19](#q19) Simple mode's mood clears per-page moods; unknown feelings become Wonder
- [Silent](#silent) Silent pages

<a id="s10"></a>

#### B5 · Room 4, and the shelf to come

*Classroom and tablet. A school morning, Phase 3.* Status: **Phase 3**

> Phase 3, shown as Phase 3: a classroom plays the star book in Spanish with the English beneath, and the teacher's tablet shows progress as 22 little cassettes that turn yellow when a page is recorded.

<table><tr><th>Vision Reel</th><th>Today: A link opens with no account</th></tr><tr><td><img src="img/ref-s10.jpg" width="440" alt="Vision Reel reference, screen 10"></td><td><img src="img/now-s10-read-from-qr-390x844.jpg" width="230" alt="Today: A link opens with no account"></td></tr></table>

**Built**

- `/read` opens from a link or QR with no account. That is the only part in scope.

**Built differently**

- Nothing differs.

**Not built, by design**

- StorySync for Schools, bilingual tracks, the class shelf, sealed roadmap tapes and plans. Phase 3 or Idea.

**Open calls for you**

- [Phase 3](#p3-schools) Schools in Phase 3: consent from home and a retention policy

## Design language

The design language holds, and one weight budget is nearly full. Two registers carry every screen: the studio chrome is the room, the tape stock is the object (`docs/design-direction.md`).

| Register | What it is | Colours | Type |
|---|---|---|---|
| Studio chrome | The room around the story | navy `#0a0e1a`, glass (white 5%), gold `#F59E0B`, violet `#7C6BFF` | Geist |
| Tape stock | The object you hold | paper `#FFFDF6`, ink `#1E1A16`, label yellow `#FFC93C`, tape red `#E3452F`, shell `#3B3733` | Fraunces for the story, IBM Plex Mono for labels |

The rule: chrome recedes, the story glows.

**Eight moods**, one vocabulary for the music bed, the mood lane, the chips and the Read it in… panel:

| Wonder | Adventure | Calm | Joy | Hush | Rain | Suspense | Melancholy |
|---|---|---|---|---|---|---|---|
| `#f5b544` | `#f28c38` | `#5db4e8` | `#f7d348` | `#a98bf5` | `#8c9bb0` | `#7b7fe8` | `#e58fa6` |

**Motion and the one spectacle**

- Exactly one spectacle: the cassette pressed into the deck on the landing.
- Everything else eases out in 300 to 600 ms.
- Reduced motion is honoured everywhere; the tape is then still and already seated.
- Don't lead with the Studio: the first door is Press play, the second is Make your own.
- The ten-minute test: a newcomer hears a story within ten minutes of arriving, with nothing to install.

**First-load JavaScript**, as a share of each route's frozen budget on the last mission run. The Player a share link opens has 1 KB left, so new Player code needs room made first.

| Route | Path | Used | Budget |
|---|---|---|---|
| Landing | `/` | 140 KB | 170 KB |
| Read Room | `/read` | 162 KB | 170 KB |
| Player from Press play | `/read?demo=1` | 166 KB | 170 KB |
| Player from a share link | `/read?story=…` | 169 KB | 170 KB |
| Protocol | `/protocol` | 164 KB | 170 KB |
| Studio | `/studio` | 232 KB | 250 KB |

## Architecture

One open file sits between the Creator and the Reader. The Creator publishes a `.storysync` file of seven layers, the Reader opens it from a link, a QR code or the file itself, and every story ends with an invitation to make one back.

![The StorySync system map: Creator, the .storysync file of seven layers, Reader, and the loop back](../reference/system-map.svg)

**The seven layers**

1. **Metadata**: title, author, age, narrator
2. **Visual**: pages, 2048 px or less
3. **Text**: read-along words
4. **Voice**: AAC/M4A, always
5. **Sound**: mood bed, ducked about 12 dB
6. **Behavior**: timing, turns, accessibility
7. **Signature**: consent, remix, reply

SSYNC v1 is a bare JSON document; v2 adds the ZIP container and the codec rule; the Signature layer is a v2.1 draft. The spec is `docs/format-spec.md`, and the schemas are under `public/protocol/`.

**Locked decisions**, from `CLAUDE.md`, with the reasons in `ARCHITECTURE_REVIEW.md`:

| Decision | Resolution |
|---|---|
| <a id="d-file"></a>File format | A `.storysync` file is a ZIP (fflate) holding `manifest.json` and `assets/`. |
| <a id="d-codec"></a>Published narration | Always AAC/M4A, normalised at publish. WAV is the only fallback. Opus or WebM is never valid in a published story; raw codecs stay in drafts. |
| <a id="d-recorder"></a>Recorder | MediaRecorder with a negotiated mime type. Never hardcode a codec: Safari throws on `audio/webm`. |
| <a id="d-engine"></a>Audio engine | Raw Web Audio: a narration bus and a music bed ducked about 12 dB under the voice. iOS unlocks on a tap. No Howler. |
| <a id="d-images"></a>Image input | Camera-first native file input. Every upload is resized to 2048 px or less and compressed. |
| <a id="d-voice"></a>Voice synthesis | The browser's Web Speech API now; ElevenLabs in Phase 3. |
| <a id="d-dist"></a>Distribution | Playback stays on the web for good: a share link, nothing to install. The editor assumes no server, so a Tauri 2 wrap is a Phase 3 packaging job. |
| <a id="d-storage"></a>Storage | Supabase with a localStorage fallback. R2 or Worker URLs come back up in Phase 3. |
| <a id="d-privacy"></a>Privacy | COPPA first: a parent's gate before publish or share, one-tap full deletion, no trackers in the player, unguessable unlisted share codes. |

## Open calls (23)

The build stopped short of each of these on purpose. The first four need hands in production or on GitHub; the rest are product, privacy and format calls.

### Production and repo

These need your hands.

- <a id="q1"></a>**Q1 · Apply migration 002**  
  The share_code default becomes 16 random bytes. The app doesn't depend on it, because it already inserts 128-bit codes. *On [A5](#s05).*
- <a id="q2"></a>**Q2 · Apply migration 003**  
  Adds the by-code lookup and drops the public read policies. Until it is applied, anyone with the shipped anon key can list every share code and published story, and each cloud link open costs one extra request. Afterwards the old fallback in `supabase.ts` can go. *On [A5](#s05).*
- <a id="q3"></a>**Q3 · Drop the unused view counters**  
  `shared_links.views` and `storybooks.view_count` still exist, and nothing reads or writes them. The COPPA posture says no counters. This is a production migration.
- <a id="q4"></a>**Q4 · Delete the leftover branch**  
  `claude/push-probe` is still on origin.

### Privacy and product

- <a id="q5"></a>**Q5 · Home link prefetch in the Read Room**  
  Production Next prefetches the visible home link. Nothing personal is sent, but should it use `prefetch={false}` so the Read Room makes zero background requests? *On [B2](#s07).*
- <a id="q6"></a>**Q6 · Device-mode link inside the file**  
  A device-mode `.storysync` still carries its device-only share link in the signature. It's harmless, since it only opens on that device. Drop it? *On [A5](#s05).*
- <a id="q7"></a>**Q7 · Supabase on the Vercel preview**  
  The cloud card, the signed-in shelf and Sent to you from a cloud link are tested only in dev. Is the preview configured with Supabase so they can be walked by hand? *On [A5](#s05), [B2](#s07).*
- <a id="q8"></a>**Q8 · The /protocol snippet**  
  Approve the two `?.` in “Write your own player”, or keep the reference's exact text, which throws on a page with no picture? *On [B3](#s08).*
- <a id="q9"></a>**Q9 · Whose name follows “VOICE:”**  
  Today it's the lead name of “story by”. If a parent types “story by: Mom” over the child's voice, the cover says MOM. Should the Creator ask “Whose voice?” directly? *On [A2](#s02), [A5](#s05).*
- <a id="q10"></a>**Q10 · Old 64-bit links**  
  Keep resolving them, or add “renew link”? Each cloud re-publish also adds a new link row, so a story can hold several codes; delete revokes them all. *On [A5](#s05).*
- <a id="q11"></a>**Q11 · Onward sharing**  
  Replies and remixes carry the source tape's unlisted link inside the new tape. Acceptable? *On [B1](#s06).*

### Format and audio

- <a id="q12"></a>**Q12 · Credits on the J-card**  
  Add an optional `metadata.credits` and a making-time field (duration only)? *On [B1](#s06).*
- <a id="q13"></a>**Q13 · The QR row**  
  Keep the full URL with its scheme? *On [A5](#s05).*
- <a id="q14"></a>**Q14 · Fullscreen on open**  
  Go fullscreen behind Tap to Begin? *On [A2](#s02).*
- <a id="q15"></a>**Q15 · Levelling**  
  *On [A5](#s05).*
  - Add an 80 Hz rumble filter and use s09's “Voice clean-up (level, rumble)” label?
  - Safari AAC takes stay as recorded where no AAC encoder exists. Agree?
  - Level to −20 dBFS, or −18 for phone speakers?
  - The +18 dB boost ceiling needs your yes.
- <a id="q16"></a>**Q16 · Opening your own tape drops its voices**  
  Offer “Keep the voices” when the consent records match? How should a re-voiced tape credit the reader? *On [A3](#s03).*
- <a id="q17"></a>**Q17 · New copy**  
  *On [A3](#s03), [A4](#s04), [A5](#s05).*
  - The adult trust line “Your voice never goes anywhere without you.”
  - “Snap the next drawing” adds a page and opens the camera.
  - Over 15 MB shows red but isn't blocked.
- <a id="q18"></a>**Q18 · The shelf**  
  *On [B1](#s06), [B2](#s07).*
  - Sent tapes have no thumbnail.
  - NEW is only for received tapes.
  - The reply wording “its own little tape”.
  - Reply is hidden on the house tape.
  - Names learned from someone else's tape appear in the voice row.
  - A signed-in cloud tape with no link can't be copied from another device.
- <a id="q19"></a>**Q19 · Protocol and moods**  
  *On [B3](#s08), [B4](#s09).*
  - Explode the tape you came from on `/protocol`?
  - Keep the validator's real wording?
  - Simple mode's mood choice clears per-page overrides.
  - An unrecognised feeling applies Wonder.
- <a id="q20"></a>**Q20 · Landing**  
  *On [A1](#s01).*
  - Retire “How the magic works” and the protocol teaser to match s01?
  - The wordmark icon.
  - An in-app privacy page?
- <a id="q21"></a>**Q21 · Fixtures and fonts**  
  Test tapes use WAV narration. The extra Fraunces 800 and italic and Plex Mono 600 weights are self-hosted.
- <a id="q22"></a>**Q22 · The last-page chime**  
  When the last page ends on its own, the end card opens without the page-turn chime. Should it chime? *On [A2](#s02).*

### Decided later

Raised after the report, in the M7 fixes.

- <a id="silent"></a>**M7 · Silent pages**  
  A page with no music in a source tape opens in the Studio as the story mood, while the Player plays it silent. Matching the Player needs a “silent page” state the per-page mood store doesn't have. It touches publish, the Inspector, the mood lane, Simple mode and the gate's sheet. *On [B4](#s09), [A3](#s03).*

## Phase 3 and ideas

Phase 3 stays drawn, not built. These are in the reel so the road is visible, and labelled so nobody mistakes them for shipped. Mark one Add to pull it forward.

- <a id="p3-desktop"></a>**Desktop, iPad and Android Creator.** The Creator as a Tauri 2 app with a professional timeline whose lanes are the SSYNC layers.
- <a id="p3-cast"></a>**Cast and bilingual narration.** Several voice tracks per page. A change to the format (SSYNC v2.x).
- <a id="p3-voices"></a>**Made voices.** Only with written, revocable consent. ElevenLabs is the planned engine.
- <a id="p3-schools"></a>**StorySync for Schools.** Consent from home and a written retention policy; the class shelf from screen 10.
- <a id="p3-library"></a>**Library and reach.** A licensed music library, PDF import, embed, print and EPUB3, and storysynchq.com.
- <a id="p3-plans"></a>**Plans.** Drafted as tape lengths C-30, C-60 and C-90. Not on sale.

<a id="ideas"></a>**Ideas, never shown as working:** Tap a word and the picture answers; The listening mascot and “Hear it”; “Keep it on this phone”; Shelf search and genre pills; The curated catalog and sealed originals; Premium badges; The violet “Next” chips.

## Before the next build

The project is moving to a local setup first, so the Supabase steps can wait until it is connected.

**Waiting on the operator**

- Turn on main's ruleset, then post `A2-ATTEST ruleset` on a PR.
- Apply migrations 002 and 003 to production ([Q1](#q1), [Q2](#q2)). Until 003, anyone with the anon key can list stories.
- Authorise the cloud run that PR #12's spec judges (C3b, C4).
- Run the two Safari checks on a Mac (C2b, C8). Branch `fix/webkit-aac-esds` holds an unmerged Safari AAC fix.
- Check row-level security on the `booksynchq` project.

**Branches not merged**

- `fix/webkit-aac-esds`: makes AAC encoded in Safari's engine playable, and pins the CI runner.
- `claude/project-thread-w5dmsa`: a cloud-judge variant and a state reconcile.
- `diag/webkit-aac`: a diagnostic, not for merging.
- `wip-migration`: a snapshot from March.
- `claude/push-probe`: leftover; delete it ([Q4](#q4)).

**The build's claims**: 8 verified, 4 waiting on Safari or production.

| Claim | What it proves | Status |
|---|---|---|
| C1 | The Child Journey runs end to end in a production build, laptop and phone | Verified |
| C2 | Published narration is AAC/M4A or WAV, never Opus/WebM; a tape round-trips unchanged | Verified |
| C2b | The AAC path works on a browser with an AAC encoder | Unverified: needs Safari or an AAC encoder |
| C3 | The client keeps the COPPA posture: gate, one-tap delete, no third-party requests, 128-bit codes | Verified |
| C3b | Production's database refuses anonymous listing | Waiting on migration 003 |
| C4 | A link shared from production opens on another device with no account | Waiting on the cloud run |
| C5 | No sideways scroll from 320 to 1440 px or on landscape phones | Verified |
| C6 | No serious or critical accessibility violations on the product routes | Verified |
| C7 | First-load JavaScript stays within each route budget | Verified |
| C8 | The Player reads a tape in WebKit as it does in Chromium | Unverified: needs Safari or an AAC encoder |
| C9 | Every merge crossed the full ladder and a review round | Verified |
| C10 | Production serves main's tip and opens the demo tape | Verified |

## Your marks

Put Keep, Rework or Add in the Mark column and anything else in the Note, then commit. Marks made on [the live page](https://claude.ai/artifact/VNvhiXnZnqTHvDFxKyFfbk) stay with that page.

| ID | Item | Mark | Note |
|---|---|---|---|
| `s01` | A1 Press play |  |  |
| `s02` | A2 The room around a page |  |  |
| `s03` | A3 Snap. Tell. Hear it. |  |  |
| `s04` | A4 A grown-up moment |  |  |
| `s05` | A5 One link, Grandma's iPhone |  |  |
| `s06` | B1 Grandma answers back |  |  |
| `s07` | B2 Our shelf |  |  |
| `s08` | B3 One file holds the whole storybook |  |  |
| `s09` | B4 Both are the same room |  |  |
| `s10` | B5 Room 4, and the shelf to come |  |  |
| `lang-registers` | Design language: the two registers and type |  |  |
| `lang-moods` | Design language: the eight moods |  |  |
| `lang-motion` | Design language: motion and the one spectacle |  |  |
| `lang-budgets` | Design language: weight budgets |  |  |
| `arch-map` | Architecture: the system and its seven layers |  |  |
| `d-file` | Decision: File format |  |  |
| `d-codec` | Decision: Published narration |  |  |
| `d-recorder` | Decision: Recorder |  |  |
| `d-engine` | Decision: Audio engine |  |  |
| `d-images` | Decision: Image input |  |  |
| `d-voice` | Decision: Voice synthesis |  |  |
| `d-dist` | Decision: Distribution |  |  |
| `d-storage` | Decision: Storage |  |  |
| `d-privacy` | Decision: Privacy |  |  |
| `q1` | Q1 Apply migration 002 |  |  |
| `q2` | Q2 Apply migration 003 |  |  |
| `q3` | Q3 Drop the unused view counters |  |  |
| `q4` | Q4 Delete the leftover branch |  |  |
| `q5` | Q5 Home link prefetch in the Read Room |  |  |
| `q6` | Q6 Device-mode link inside the file |  |  |
| `q7` | Q7 Supabase on the Vercel preview |  |  |
| `q8` | Q8 The /protocol snippet |  |  |
| `q9` | Q9 Whose name follows “VOICE:” |  |  |
| `q10` | Q10 Old 64-bit links |  |  |
| `q11` | Q11 Onward sharing |  |  |
| `q12` | Q12 Credits on the J-card |  |  |
| `q13` | Q13 The QR row |  |  |
| `q14` | Q14 Fullscreen on open |  |  |
| `q15` | Q15 Levelling |  |  |
| `q16` | Q16 Opening your own tape drops its voices |  |  |
| `q17` | Q17 New copy |  |  |
| `q18` | Q18 The shelf |  |  |
| `q19` | Q19 Protocol and moods |  |  |
| `q20` | Q20 Landing |  |  |
| `q21` | Q21 Fixtures and fonts |  |  |
| `q22` | Q22 The last-page chime |  |  |
| `silent` | M7 Silent pages |  |  |
| `p3-desktop` | Phase 3: Desktop, iPad and Android Creator |  |  |
| `p3-cast` | Phase 3: Cast and bilingual narration |  |  |
| `p3-voices` | Phase 3: Made voices |  |  |
| `p3-schools` | Phase 3: StorySync for Schools |  |  |
| `p3-library` | Phase 3: Library and reach |  |  |
| `p3-plans` | Phase 3: Plans |  |  |
| `ideas` | Ideas not built |  |  |
| `ops` | Before the next build |  |  |
| `general` | Something new |  |  |

---

Sources: `docs/vision/HANDOFF.md`, `docs/vision/evidence/REPORT.md`, `docs/design-direction.md`, `CLAUDE.md`, `agent_docs/decisions.md` (M7) and the mission records under `ops/mission/`.
This file and `index.html` are generated by `build.py` in this folder from one set of data; edit the data there and rerun it.
