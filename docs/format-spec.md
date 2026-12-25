# The `.storysync` Format — SSYNC Protocol v2 Specification

Status: v2.0 · August 2026
Schema twin: [`/public/protocol/v2.schema.json`](../public/protocol/v2.schema.json)
Runtime implementation: [`/src/lib/storysync/`](../src/lib/storysync/)

SSYNC is to storybooks what PDF is to documents: an open format for immersive,
narrated, illustrated, musical reading experiences. It is **not video** — it is
lightweight synchronized stills plus layered audio.

## 1. Container

A `.storysync` file is a **ZIP archive** with this layout:

```
my-story.storysync
├── manifest.json            REQUIRED — SSYNC v2 manifest (UTF-8 JSON)
└── assets/                  All bundled media, flat, referenced by manifest
    ├── cover.jpg
    ├── page-1.jpg
    ├── narration-1.m4a
    ├── page-2.jpg
    ├── narration-2.wav      (fallback codec — see §3)
    └── ...
```

Rules:

- `manifest.json` MUST exist at the archive root and validate against the v2 schema.
- Every `assets/…` path referenced by the manifest MUST exist in the archive.
  A reader MUST reject a container with dangling references.
- Asset entries SHOULD be stored uncompressed (deflate level 0) — media is
  already compressed; recompression wastes time for ~0 gain.
- Readers MUST ignore unknown files in the archive (forward compatibility).
- Unknown manifest fields MUST be ignored, never fatal (forward compatibility).

## 2. Manifest

Top level: `version` (`"2.0"`), `metadata` (requires `title`), optional
`settings`, and `pages[]` (at least one).

A page:

```jsonc
{
  "id": 3,
  "illustration": { "url": "assets/page-3.jpg", "alt": "A drawing of a red boat" },
  "text": {
    "content": "The little boat sailed on.",
    "audioUrl": "assets/narration-3.m4a",   // recorded narration for this page
    "audioCodec": "aac"                      // "aac" | "wav"
  },
  "music": "Calm",                           // mood name for the music bed
  "timing": { "autoPause": "3s" }
}
```

URL fields (`coverImage`, `illustration.url`, `text.audioUrl`) accept either a
container-relative `assets/…` path or an external `https:`/`data:` URL. A
self-contained story (the normal case) uses only `assets/…` paths.

## 3. The published-audio codec rule (normative)

This rule exists because MediaRecorder output differs per browser: Safari
records **AAC/MP4**, Chrome/Android records **Opus/WebM** — and iOS Safari
cannot reliably play Opus/WebM. Without normalization, a story recorded on an
Android phone silently fails on an iPhone: the exact cross-device magic moment
the format exists to deliver.

Therefore, in a **published** `.storysync`:

1. Narration audio **MUST** be AAC-LC in an MP4/M4A container
   (`assets/narration-N.m4a`, `audioCodec: "aac"`). The reference target is
   mono, 48 kHz, ~96 kbps.
2. When the authoring environment cannot encode AAC, narration **MAY** fall
   back to 16-bit PCM WAV, 16 kHz mono (`audioCodec: "wav"`). WAV is larger but
   meant to play everywhere; it is the *only* permitted fallback.
3. Narration **MUST NOT** be Opus, WebM, or Ogg. Those codecs are valid only in
   unpublished editor drafts that never leave the authoring device.

Normalization happens at **publish time** ("Finish my story"), client-side —
a child's voice is never sent to a server just to be transcoded. The reference
ladder (implemented in `src/lib/audio/transcode.ts`):

| Source recording | Action |
|---|---|
| AAC/MP4 (Safari) | passthrough — already compliant |
| Opus/WebM (Chromium), AAC encoder available (WebCodecs) | decode → AAC-LC 48 kHz mono 96 kbps → M4A |
| Opus/WebM, no AAC encoder (e.g. Firefox) | decode → WAV 16 kHz mono |

## 4. Playback model

- **Two audio buses**: narration (foreground) and music bed (background). While
  narration plays, the music bed ducks approximately −12 dB with smooth gain
  ramps (~0.6 s), restoring afterward — the cassette-book sound.
- **Per-page mood and crossfade**: each page plays the mood its own `music`
  names (a mood string, a v1 track id, or `{ "crossfade": "<mood>" }`); a page
  that names no music is silence. `pages[].music.duration` is the crossfade
  into this page's mood, written as a duration (`"2s"`, `"450ms"`); default
  1.6 s; players MAY clamp (the reference player clamps to 0.05–10 s and reads
  anything that is not a non-negative duration as the default). It belongs to
  the page being entered, whichever way the reader turns. A bed that starts
  from silence fades in on its own envelope.
- **Tap to Begin**: browsers (iOS Safari especially) block audio before a user
  gesture. Players MUST gate playback behind an initial tap and resume the
  audio context inside that gesture.
- **Auto-advance**: when a page's narration ends, wait `timing.autoPause`
  (scaled by `settings.accessibility.timingMultiplier`), optionally play a
  page-turn cue, then advance. Manual navigation re-syncs narration to the new
  page.
- **Author-default accessibility**: Players SHOULD apply `settings.accessibility`
  as defaults; a viewer's own choices override them, and are stored on the
  device only. `highContrast: true` opens the tape in high contrast and
  `dyslexiaFont: true` with an easier-to-read font, unless the viewer has chosen
  otherwise; `false` is the same as absent. The viewer's choice wins field by
  field: a viewer who turned high contrast off still gets the tape's font.
  `timingMultiplier` scales every pause as above, and a viewer's own pause
  setting multiplies on top. The reference player stores only the settings a
  viewer explicitly changed (under `ssync-reader-prefs`, never sent anywhere),
  and says "Set by the storyteller" on a switch whose value comes from the tape.
- **No text-to-speech requirement**: if `text.audioUrl` is absent, a player MAY
  synthesize narration from `text.content` (the reference reader uses the Web
  Speech API) or display text silently.

## 5. Size budget

Reference budget for an 8-page story with ~5 minutes of narration: **≤ 15 MB**.
Illustrations SHOULD be ≤ 2048 px on the long edge, JPEG/WebP, ~350 KB each.
At AAC 96 kbps, 5 minutes of narration is ≈ 3.6 MB.

## 6. Privacy posture (normative for the reference implementation)

- Publishing (upload/share) is gated behind a **parental gate** — a neutral
  adult-verification interaction a pre-reader cannot pass by tapping through.
- Deleting a story deletes **all** of it: manifest, images, narration, share
  code. No soft-delete of children's voice data.
- Players ship **zero third-party trackers**. See [`/PRIVACY.md`](../PRIVACY.md).

## 7. The Signature layer (v2.1 draft)

The seven-layer packet model from the protocol vision (Metadata / Visual / Text /
Voice / Sound / Behavior / **Signature**) reserves a top-level `signature` block
for what must travel WITH a story to make it ownable and remixable outside any
one app: `shareUrl`, `ownership`, `remixOf` (remix ancestry), `replyTo`,
`voiceConsent[]` (who consented to which recorded voice — sacred for children's
and family voices), and `rights`. All fields optional and additive; v2.0 readers
ignore them. A published story containing a recorded human voice SHOULD carry a
`voiceConsent` record.

`replyTo` is the share URL or id of the tape this one answers; a reply is a new
tape, not a derivative, so it is distinct from `remixOf`.

### 7.1 `voiceConsent[]` — consent travels in the tape

The file carries the consent, not a server. There is **one `voiceConsent`
record per recorded voice** on the tape: a story narrated by a child and
answered by a grandparent carries two records.

| Field | Required | Meaning |
|---|---|---|
| `voice` | yes | Whose voice, as credited on the tape. |
| `grantedBy` | yes | Who consented. Conventionally `"parent/guardian"` (a child's voice, consented by their grown-up) or `"self"` (an adult's own voice). Free text is allowed. |
| `date` | no | Calendar date of consent, **`YYYY-MM-DD`**: the consenting device's local date. |

```json
{ "voice": "Ada, age 4 — with Dad", "grantedBy": "parent/guardian", "date": "2026-10-19" }
```

`date` is a calendar date, `YYYY-MM-DD`, not a timestamp. Older tapes carry a
full ISO timestamp (`2026-10-19T18:09:58.123Z`): readers MUST accept it and
keep opening the tape, and validators SHOULD warn. The schema types `date` as
`format: "date"` and adds no `pattern`, so the rule stays a warning rather than
a schema failure.

The reference validator (`validateManifest` in
[`/src/lib/storysync/manifest.ts`](../src/lib/storysync/manifest.ts)) prints
these warnings. A warning never fails validation and never blocks packing,
unpacking or publishing:

```
WARN  signature.voiceConsent[0].date is a full timestamp; the v2.1 draft asks for a date
WARN  signature.voiceConsent[0].date "Oct 19 2026" is not a calendar date (YYYY-MM-DD)
WARN  a recorded voice is on this tape but signature.voiceConsent is empty; the v2.1 draft says it SHOULD carry one
```

## 8. Versioning

- `1.0` — bare JSON document (`.ssync.json`), external/data-URL media only.
  Readers keep accepting v1 documents.
- `2.0` — this spec: ZIP container, bundled assets, codec rule, `audioCodec`.
- `2.1` (draft) — the Signature layer (§7): ownership, remix ancestry, replies, consent.
- Future versions bump `version` and migrate in `src/lib/storysync/`.
