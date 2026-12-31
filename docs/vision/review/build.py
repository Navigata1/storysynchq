#!/usr/bin/env python3
"""Builds the StorySync design review from the data below.

Writes index.html (the page, standalone) and README.md (the same review as GitHub renders it).
With --artifact PATH it also writes the page as the claude.ai Artifact tool publishes it.
Run from anywhere: python3 docs/vision/review/build.py  (needs Pillow, for image sizes).
"""
import html, re, os, sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.environ.get('SSYNC_REPO') or os.path.abspath(os.path.join(HERE, '..', '..', '..'))
ARTIFACT_URL = 'https://claude.ai/artifact/VNvhiXnZnqTHvDFxKyFfbk'
MARK_LABELS = {}

def esc(s):
    return html.escape(s, quote=True)

def fmt(s):
    """Escape, then turn `x` into <code>x</code>."""
    return re.sub(r'`([^`]+)`', lambda m: '<code>' + m.group(1) + '</code>', esc(s))

def size(rel):
    with Image.open(os.path.join(HERE, rel)) as im:
        return im.size

# ---------------------------------------------------------------- screens
SCREENS = [
 dict(n=1, code='A1', title='Press play', device='Laptop and phone', moment='Sunday 7:52 pm, first contact', status=('built', 'Built'),
  vision="The front door and the only spectacle in StorySync: the house tape slides into a deck under page 1's star. Beside it, the phone version has already gone calm, with two doors, the library-cassette words and the three surfaces that share one file.",
  now=[('now-s01-landing-1080x675.jpg', 'Laptop, 1080×675'), ('now-s01-landing-390x844.jpg', 'Phone, 390×844'), ('now-s01-landing-1080x675-reduced.jpg', 'Reduced motion: the tape is already seated')],
  built=["The cassette pressed into the deck, the one spectacle. Under reduced motion it is still and already seated.",
         "The teaser label is computed from the tape: “~1:47 · READ-ALONG”.",
         "The “Remember the magic?” band, the “Three surfaces · one file” row, the company line and a top nav with a phone menu.",
         "A gold Press play pill, and door cards that peek in at the fold.",
         "140 KB of first-load JavaScript against a 170 KB budget."],
  diff=["At rest the deck reads “DECK · READY”, not the frozen “PLAY · SIDE A”. No motion blur or ghost trails.",
        "“How the magic works” and the protocol teaser still sit above the footer. The reference phone column drops them.",
        "The doors are larger than the reference, so the phone page runs longer.",
        "The phone menu button is 44 px, not 36, for the tap-target rule.",
        "From 960 px the band and the surfaces row sit side by side. The reference only drew the phone."],
  notbuilt=[], calls=[(20, 'Retire the two extra sections, the wordmark icon, an in-app privacy page')]),
 dict(n=2, code='A2', title='The room around a page', device='Laptop', moment='Sunday 7:53 pm, page 2 of 8', status=('built', 'Built'),
  vision="The house tape reading itself on the family laptop: an open book in a room lit by its own colours, the word “cats” glowing. The deck chip shows the three cassette sounds at once: the narrator, the melody dipping under it and the chime waiting for the turn.",
  now=[('now-s02-reader-1120x700.jpg', 'Laptop, 1120×700'), ('now-s02-reader-375x812.jpg', 'Phone, 375×812')],
  built=["An art-dominant two-page spread from 1024 px landscape. Phones keep full-bleed.",
         "The deck chip: VOICE with the narrator's name, MELODY “12 dB under the voice”, and a CHIME countdown.",
         "Tape packs on the reels follow your place, and a per-page tape strip fills.",
         "Per-page moods and crossfades from one music plan.",
         "The storyteller's accessibility defaults, marked “Set by the storyteller”. A viewer's own choice still wins.",
         "A gold current word with an underline and halo. Space pauses, P toggles music, focus wakes the chrome."],
  diff=["The book is 950×532, a little smaller and lower, so it clears the chip.",
        "Chips are 44 px tall (reference 30) for touch.",
        "CHIME says “after the voice” while the voice speaks and counts down only during the hold. On the last page it says “last page”.",
        "Pack discs are smaller: 31 and 21 px against 38 and 29.",
        "Between 768 and 850 px the chip's VOICE and MELODY rows are cut with an ellipsis."],
  notbuilt=["Tap a word and the picture answers (word hotspots). Idea."],
  calls=[(14, 'Fullscreen on open, behind Tap to Begin'), (22, 'Should the automatic last-page end chime?'), (9, 'Whose name follows “VOICE:”')]),
 dict(n=3, code='A3', title='Snap. Tell. Hear it.', device='Tablet', moment='Monday 6:05 pm, page 3 of 5', status=('built', 'Built'),
  vision="The North Star, happening: a four-year-old photographs her crayon drawings and tells each page in her own voice, with gentle music already underneath. Three big tools around a glowing Stage, and a tape-red ring that means the tape is listening.",
  now=[('now-s03-studio-1180x820.jpg', 'Tablet, 1180×820'), ('now-s03-studio-1180x820-recording.jpg', 'Recording, with READ THIS'), ('now-s03-studio-375x812.jpg', 'Phone, 375×812')],
  built=["Three tools on the rail with Magic set apart. The Stage borrows the Player's light, and a tape-red ring circles the photo during a take.",
         "The filmstrip is one scrolling tape with a per-page mood lane. “Snap the next drawing” adds a page and opens the camera.",
         "READ THIS: while recording, the page's words sit in large type above Stop.",
         "Nothing can interrupt or leak into a take. The room fits one screen from 768 px, and landscape phones keep the photo in view.",
         "A published tape can never carry Opus or WebM narration."],
  diff=["The Magic tile is 44 px (reference 64).",
        "Words don't light up during a take, which would need on-device alignment. READ THIS shows them unlit.",
        "No “words typed by Mom” credit line, because no manifest field carries it.",
        "The mood lane is per-page segments, not one gradient, so each page can have its own mood.",
        "Shipped controls kept: the Close Voice key, the Stage VOICE chip, the Listen and Delete block, the mode switch and a 40 px Finish."],
  notbuilt=["The listening mascot and the giant “Hear it” button. Idea."],
  calls=[(17, 'New copy: the trust line, the Snap tile, the 15 MB warning'), (16, 'Keep the voices when you reopen your own tape')]),
 dict(n=4, code='A4', title='A grown-up moment', device='Tablet', moment='Monday 6:09 pm, before anything leaves', status=('built', 'Built'),
  vision="Before anything leaves the tablet, a grown-up answers a question no pre-reader can tap through and gives consent in one sentence. Beside the gate, a printed sheet lists everything inside the tape, and ticking the box inks a stamp onto the Signature layer.",
  now=[('now-s04-gate-1180x820.jpg', 'Tablet, 1180×820'), ('now-s04-gate-1180x820-stamped.jpg', 'Consent ticked, stamp inked')],
  built=["The gate asks once for each recorded voice and refuses a tape with a voice nobody consented for.",
         "“What goes into your tape”: a printed sheet of the seven layers of this story. Ticking consent inks the stamp.",
         "“Whose voice is on this tape?”, with a grown-up's own voice recorded as self-consent.",
         "Consent dates are plain calendar days. The validator warns about a bad date and never fails the tape.",
         "A wrong answer's alert stays until the parent types again, and focus returns on close."],
  diff=["It says DEVICE, not TABLET. The app can't know the device.",
        "The bands use generic wording (“5 pictures · about 70 KB each”), not the family's credits.",
        "No live ✓ on the answer, so a pre-reader can't type numbers until it turns green.",
        "The question is random each time. The reference shows 7 × 6.",
        "The voice glyph is a standard waveform icon, not the 15-bar mini waveform."],
  notbuilt=[], calls=[(17, 'The adult trust line “Your voice never goes anywhere without you.”')]),
 dict(n=5, code='A5', title="One link, Grandma's iPhone", device='Tablet and iPhone', moment='Monday 6:11 pm, shared by text', status=('built', 'Built'),
  vision="The tape prints with the child's drawing on its label and “Made in 7:48” beside it: a private link, a QR, a file and a delete that really deletes. On Grandma's iPhone, one tap later, the word “window” lights up in Mia's own voice.",
  now=[('now-s05-publish-1180x820.jpg', 'Publish card, 1180×820'), ('now-s05-reader-390x844-page3.jpg', 'The phone reader on page 3'), ('now-s05-reader-390x844.jpg', 'Tap to Begin on the phone'), ('now-s05-publish-375x812.jpg', 'Publish card on a phone')],
  built=["The publish card: the first page on the tape label, layer chips with “consent written”, a size meter against 15 MB and “Pull the tape out — delete everything”.",
         "Share codes are 128-bit, and links can't be listed once migration 003 is applied.",
         "The narrator is written into the tape: “VOICE: name” on the cover and in the deck chip.",
         "Each take is evened out on the device to −20 dBFS before encoding.",
         "Narration publishes as AAC/M4A with a WAV fallback, and the voices step says what each take really became.",
         "The unlisted link, QR, `.storysync` download and “Made in m:ss” were already live before this build."],
  diff=["“Evening out each voice” is the first step and shows as done. s09 calls it “Voice clean-up (level, rumble)”, but there is no rumble filter.",
        "The biggest boost allowed is +18 dB, not +15, so the quietest test clip can reach −20.",
        "Without a cloud library the card offers no QR and no share sheet, because the link only opens on this device.",
        "Test tapes carry WAV narration (1.1 MB), since nothing in this environment can encode AAC."],
  notbuilt=["The passport-stamp ribbon. It explains the journey; it isn't UI."],
  calls=[(15, 'Levelling: rumble filter, −20 or −18 dBFS, the +18 dB ceiling'), (17, "Over 15 MB shows red but isn't blocked"), (6, 'Device-mode files carry a device-only link'), (13, 'Keep the full URL in the QR row'), (10, 'Old 64-bit links')]),
 dict(n=6, code='B1', title='Grandma answers back', device='Two iPhones', moment='Monday 6:31 pm, the reply', status=('built', 'Built'),
  vision="The tape ends on liner notes: who drew it, whose voice, and the consent record inside the file. Then a new button, send a thank-you back. Grandma records one page in her own voice on her own phone, reading her words in large type.",
  now=[('now-s06-endcard-390x844.jpg', 'End card with liner notes'), ('now-s06-reply-390x844.jpg', 'The one-page reply'), ('now-s06-reply-390x844-readthis.jpg', 'Recording, with READ THIS')],
  built=["The end card prints liner notes built only from the tape, and links “What's inside this tape?” to `/protocol`.",
         "“Send a thank-you back” opens the Creator as a one-page reply and records which tape it answers.",
         "READ THIS shows the page's words in large type while she records.",
         "A grown-up recording their own voice consents for themselves."],
  diff=["Liner-note rows are derived (“5 pictures”, “35 words on 5 pages”). There is no MADE IN row, since the tape has no credits or making-time field.",
        "The reply says “its own little tape”, not “her own”. The app can't know pronouns.",
        "The reply title is prefilled “Thank you, name”.",
        "READ THIS lives in the Voice sheet, so the Stage stays identical to the Player."],
  notbuilt=["“Keep it on this phone” for offline tapes. Idea."],
  calls=[(12, 'Credits and making time on the J-card'), (11, "Replies and remixes carry the source tape's link"), (18, 'Shelf and reply wording')]),
 dict(n=7, code='B2', title='Our shelf', device='Laptop', moment='Tuesday 7:40 am, breakfast', status=('built', 'Built'),
  vision="A library is cassettes on a shelf: Grandma's reply stamped NEW, Mia's tape lifted in gold, one half pulled out because deleting means pulling the tape out. Beside the shelf sits the wedge: any storybook can read itself in the voices and mood you choose.",
  now=[('now-s07-shelf-1140x712.jpg', 'Laptop, 1140×712')],
  built=["The Read Room is a ledge of cassettes, device and cloud tapes together. Pulling a tape out (two presses) runs the full delete, offline too.",
         "Sent to you: tapes opened from someone's link stay as references, with a NEW stamp, at most 30.",
         "Resume: “You stopped at page N.”, kept on this device only.",
         "Read it in…: eight mood chips, a “Make our own copy” door, and blank cassettes for the voices this device knows."],
  diff=["The house tape is a door in its own row, not a face on the shelf.",
        "Resume shows a place, not “On Sunday you heard all 8 pages”. Listening history is not kept.",
        "Sent tapes have no picture. A cached thumbnail would be a copy the maker's delete couldn't reach.",
        "The chosen voice travels in the link's `#fragment`, so a name never reaches server logs."],
  notbuilt=["Search, genre pills, “Keep tapes on this laptop”, the curated catalog with sealed originals, Premium badges. Ideas.", "Made voices. Phase 3."],
  calls=[(18, 'Six shelf details to confirm'), (5, "The home link's background prefetch")]),
 dict(n=8, code='B3', title='One file holds the whole storybook', device='Laptop and e-reader', moment='Saturday 9:40 am, taking it apart', status=('built', 'Built'),
  vision="The SSYNC protocol taken apart on Marco's desk: page 3 of Mia's tape explodes into seven printed layers, next to the codec rule, a validator and the few lines it takes to write your own player.",
  now=[('now-s08-protocol-1140x712-fig.jpg', 'FIG. 1, the exploded page'), ('now-s08-protocol-1140x712.jpg', 'Hero and download'), ('now-s08-protocol-375x812-fig.jpg', 'FIG. 1 on a phone'), ('now-s08-protocol-375x812.jpg', 'Phone, 375×812')],
  built=["FIG. 1 takes a real page apart into seven printed plates. A layer the tape doesn't carry says so in plain words.",
         "The codec rule as MUST, MAY and MUST NOT.",
         "A validator console that prints real verdicts.",
         "“Write your own player”: a snippet tested against the packed house tape. The download moved into the hero."],
  diff=["It explodes the house tape's page 3, not the tape you came from. Its Voice and Signature plates are honestly empty.",
        "The player snippet adds two `?.` so it doesn't throw on a page with no picture.",
        "Only FIG. 1 is numbered. The older seven-band diagram stays, unnumbered.",
        "Connectors are paper dashes, because ink would vanish on navy."],
  notbuilt=["Nothing. The e-reader player in the reference is illustrative."],
  calls=[(8, 'Approve the two `?.` in the snippet'), (19, "Explode the tape you came from; keep the validator's wording")]),
 dict(n=9, code='B4', title='Both are the same room', device='Desktop app', moment='Saturday 10:15 am, imagined in Phase 3', status=('partial', 'Web part built'),
  vision="Advanced, shown late and as depth: the same Stage and tape with the engineer's tools beside it. Imagined in the Phase 3 desktop Creator, the family re-voices the house tape on a timeline whose lanes are the SSYNC layers.",
  now=[('now-s09-advanced-1290x900.jpg', 'Advanced mode in the web Studio, 1290×900')],
  built=["Per-page moods: “mood · page N” overrides, published as each page's music and played per page.",
         "Type a feeling: your words map to one of the eight moods (“a quiet lullaby for bedtime” becomes Hush). The words are never stored.",
         "An “Evening out each voice” switch in the Inspector.",
         "A full-height Inspector with denser rows."],
  diff=["The page mood select sits above the whole-story select, and both are native selects.",
        "Two explicit buttons, “Use for page N” and “Use for every page”, instead of one arrow."],
  notbuilt=["The desktop app window, the multi-lane timeline, Cast (several narrators per page) and the sound-effects lane. Phase 3."],
  calls=[(19, "Simple mode's mood clears per-page moods; unknown feelings become Wonder"), ('silent', 'Silent pages')]),
 dict(n=10, code='B5', title='Room 4, and the shelf to come', device='Classroom and tablet', moment='A school morning, Phase 3', status=('later', 'Phase 3'),
  vision="Phase 3, shown as Phase 3: a classroom plays the star book in Spanish with the English beneath, and the teacher's tablet shows progress as 22 little cassettes that turn yellow when a page is recorded.",
  now=[('now-s10-read-from-qr-390x844.jpg', 'A link opens with no account')],
  built=["`/read` opens from a link or QR with no account. That is the only part in scope."],
  diff=[],
  notbuilt=["StorySync for Schools, bilingual tracks, the class shelf, sealed roadmap tapes and plans. Phase 3 or Idea."],
  calls=[('p3-schools', 'Schools in Phase 3: consent from home and a retention policy')]),
]

CODE_BY_SID = {'s%02d' % s['n']: s['code'] for s in SCREENS}

# ---------------------------------------------------------------- open calls
QGROUPS = [
 ('Production and repo', 'These need your hands.', [
  (1, 'Apply migration 002', "The share_code default becomes 16 random bytes. The app doesn't depend on it, because it already inserts 128-bit codes.", [], ['s05']),
  (2, 'Apply migration 003', "Adds the by-code lookup and drops the public read policies. Until it is applied, anyone with the shipped anon key can list every share code and published story, and each cloud link open costs one extra request. Afterwards the old fallback in `supabase.ts` can go.", [], ['s05']),
  (3, 'Drop the unused view counters', "`shared_links.views` and `storybooks.view_count` still exist, and nothing reads or writes them. The COPPA posture says no counters. This is a production migration.", [], []),
  (4, 'Delete the leftover branch', "`claude/push-probe` is still on origin.", [], []),
 ]),
 ('Privacy and product', None, [
  (5, 'Home link prefetch in the Read Room', "Production Next prefetches the visible home link. Nothing personal is sent, but should it use `prefetch={false}` so the Read Room makes zero background requests?", [], ['s07']),
  (6, 'Device-mode link inside the file', "A device-mode `.storysync` still carries its device-only share link in the signature. It's harmless, since it only opens on that device. Drop it?", [], ['s05']),
  (7, 'Supabase on the Vercel preview', "The cloud card, the signed-in shelf and Sent to you from a cloud link are tested only in dev. Is the preview configured with Supabase so they can be walked by hand?", [], ['s05', 's07']),
  (8, 'The /protocol snippet', "Approve the two `?.` in “Write your own player”, or keep the reference's exact text, which throws on a page with no picture?", [], ['s08']),
  (9, 'Whose name follows “VOICE:”', "Today it's the lead name of “story by”. If a parent types “story by: Mom” over the child's voice, the cover says MOM. Should the Creator ask “Whose voice?” directly?", [], ['s02', 's05']),
  (10, 'Old 64-bit links', "Keep resolving them, or add “renew link”? Each cloud re-publish also adds a new link row, so a story can hold several codes; delete revokes them all.", [], ['s05']),
  (11, 'Onward sharing', "Replies and remixes carry the source tape's unlisted link inside the new tape. Acceptable?", [], ['s06']),
 ]),
 ('Format and audio', None, [
  (12, 'Credits on the J-card', "Add an optional `metadata.credits` and a making-time field (duration only)?", [], ['s06']),
  (13, 'The QR row', "Keep the full URL with its scheme?", [], ['s05']),
  (14, 'Fullscreen on open', "Go fullscreen behind Tap to Begin?", [], ['s02']),
  (15, 'Levelling', None, ["Add an 80 Hz rumble filter and use s09's “Voice clean-up (level, rumble)” label?",
                          "Safari AAC takes stay as recorded where no AAC encoder exists. Agree?",
                          "Level to −20 dBFS, or −18 for phone speakers?",
                          "The +18 dB boost ceiling needs your yes."], ['s05']),
  (16, 'Opening your own tape drops its voices', "Offer “Keep the voices” when the consent records match? How should a re-voiced tape credit the reader?", [], ['s03']),
  (17, 'New copy', None, ["The adult trust line “Your voice never goes anywhere without you.”",
                         "“Snap the next drawing” adds a page and opens the camera.",
                         "Over 15 MB shows red but isn't blocked."], ['s03', 's04', 's05']),
  (18, 'The shelf', None, ["Sent tapes have no thumbnail.", "NEW is only for received tapes.", "The reply wording “its own little tape”.",
                          "Reply is hidden on the house tape.", "Names learned from someone else's tape appear in the voice row.",
                          "A signed-in cloud tape with no link can't be copied from another device."], ['s06', 's07']),
  (19, 'Protocol and moods', None, ["Explode the tape you came from on `/protocol`?", "Keep the validator's real wording?",
                                   "Simple mode's mood choice clears per-page overrides.", "An unrecognised feeling applies Wonder."], ['s08', 's09']),
  (20, 'Landing', None, ["Retire “How the magic works” and the protocol teaser to match s01?", "The wordmark icon.", "An in-app privacy page?"], ['s01']),
  (21, 'Fixtures and fonts', "Test tapes use WAV narration. The extra Fraunces 800 and italic and Plex Mono 600 weights are self-hosted.", [], []),
  (22, 'The last-page chime', "When the last page ends on its own, the end card opens without the page-turn chime. Should it chime?", [], ['s02']),
 ]),
]
SILENT = ("A page with no music in a source tape opens in the Studio as the story mood, while the Player plays it silent. "
          "Matching the Player needs a “silent page” state the per-page mood store doesn't have. It touches publish, the Inspector, "
          "the mood lane, Simple mode and the gate's sheet.")

# ---------------------------------------------------------------- architecture
LAYERS = [('Metadata', 'title, author, age, narrator'), ('Visual', 'pages, 2048 px or less'), ('Text', 'read-along words'),
          ('Voice', 'AAC/M4A, always'), ('Sound', 'mood bed, ducked about 12 dB'), ('Behavior', 'timing, turns, accessibility'),
          ('Signature', 'consent, remix, reply')]
DECISIONS = [
 ('d-file', 'File format', "A `.storysync` file is a ZIP (fflate) holding `manifest.json` and `assets/`."),
 ('d-codec', 'Published narration', "Always AAC/M4A, normalised at publish. WAV is the only fallback. Opus or WebM is never valid in a published story; raw codecs stay in drafts."),
 ('d-recorder', 'Recorder', "MediaRecorder with a negotiated mime type. Never hardcode a codec: Safari throws on `audio/webm`."),
 ('d-engine', 'Audio engine', "Raw Web Audio: a narration bus and a music bed ducked about 12 dB under the voice. iOS unlocks on a tap. No Howler."),
 ('d-images', 'Image input', "Camera-first native file input. Every upload is resized to 2048 px or less and compressed."),
 ('d-voice', 'Voice synthesis', "The browser's Web Speech API now; ElevenLabs in Phase 3."),
 ('d-dist', 'Distribution', "Playback stays on the web for good: a share link, nothing to install. The editor assumes no server, so a Tauri 2 wrap is a Phase 3 packaging job."),
 ('d-storage', 'Storage', "Supabase with a localStorage fallback. R2 or Worker URLs come back up in Phase 3."),
 ('d-privacy', 'Privacy', "COPPA first: a parent's gate before publish or share, one-tap full deletion, no trackers in the player, unguessable unlisted share codes."),
]
MOODS = [('Wonder', '#f5b544'), ('Adventure', '#f28c38'), ('Calm', '#5db4e8'), ('Joy', '#f7d348'),
         ('Hush', '#a98bf5'), ('Rain', '#8c9bb0'), ('Suspense', '#7b7fe8'), ('Melancholy', '#e58fa6')]
BUDGETS = [('Landing', '/', 140, 170), ('Read Room', '/read', 162, 170), ('Player from Press play', '/read?demo=1', 166, 170),
           ('Player from a share link', '/read?story=…', 169, 170), ('Protocol', '/protocol', 164, 170), ('Studio', '/studio', 232, 250)]
PHASE3 = [
 ('p3-desktop', 'Desktop, iPad and Android Creator', "The Creator as a Tauri 2 app with a professional timeline whose lanes are the SSYNC layers."),
 ('p3-cast', 'Cast and bilingual narration', "Several voice tracks per page. A change to the format (SSYNC v2.x)."),
 ('p3-voices', 'Made voices', "Only with written, revocable consent. ElevenLabs is the planned engine."),
 ('p3-schools', 'StorySync for Schools', "Consent from home and a written retention policy; the class shelf from screen 10."),
 ('p3-library', 'Library and reach', "A licensed music library, PDF import, embed, print and EPUB3, and storysynchq.com."),
 ('p3-plans', 'Plans', "Drafted as tape lengths C-30, C-60 and C-90. Not on sale."),
]
IDEAS = ["Tap a word and the picture answers", "The listening mascot and “Hear it”", "“Keep it on this phone”",
         "Shelf search and genre pills", "The curated catalog and sealed originals", "Premium badges", "The violet “Next” chips"]
CLAIMS = [
 ('C1', 'The Child Journey runs end to end in a production build, laptop and phone', 'ok'),
 ('C2', 'Published narration is AAC/M4A or WAV, never Opus/WebM; a tape round-trips unchanged', 'ok'),
 ('C2b', 'The AAC path works on a browser with an AAC encoder', 'no-safari'),
 ('C3', 'The client keeps the COPPA posture: gate, one-tap delete, no third-party requests, 128-bit codes', 'ok'),
 ('C3b', "Production's database refuses anonymous listing", 'no-003'),
 ('C4', 'A link shared from production opens on another device with no account', 'no-cloud'),
 ('C5', 'No sideways scroll from 320 to 1440 px or on landscape phones', 'ok'),
 ('C6', 'No serious or critical accessibility violations on the product routes', 'ok'),
 ('C7', 'First-load JavaScript stays within each route budget', 'ok'),
 ('C8', 'The Player reads a tape in WebKit as it does in Chromium', 'no-safari'),
 ('C9', 'Every merge crossed the full ladder and a review round', 'ok'),
 ('C10', "Production serves main's tip and opens the demo tape", 'ok'),
]
CLAIM_STATE = {'ok': ('ok', 'Verified'), 'no-safari': ('wait', 'Unverified: needs Safari or an AAC encoder'),
               'no-003': ('wait', 'Waiting on migration 003'), 'no-cloud': ('wait', 'Waiting on the cloud run')}

# ---------------------------------------------------------------- pieces
def mark(mid, label, placeholder='Note: what to keep, rework or add', compact=False, heading=None):
    MARK_LABELS[mid] = label
    tid = 'note-' + mid
    head = f'<p class="mlab">{esc(heading)}</p>' if heading else ''
    return (f'<div class="mark{" compact" if compact else ""}" data-id="{esc(mid)}" data-label="{esc(label)}">{head}'
            f'<div class="seg" role="group" aria-label="Your verdict on {esc(label)}">'
            '<button type="button" data-v="keep" aria-pressed="false">Keep</button>'
            '<button type="button" data-v="rework" aria-pressed="false">Rework</button>'
            '<button type="button" data-v="add" aria-pressed="false">Add</button></div>'
            f'<textarea id="{tid}" rows="2" placeholder="{esc(placeholder)}" aria-label="Note on {esc(label)}"></textarea>'
            '<p class="st" aria-live="polite"></p></div>')

def call_link(ref):
    if ref == 'silent':
        return '#silent', 'Silent'
    if isinstance(ref, str):
        return '#' + ref, 'Phase 3'
    return f'#q{ref}', f'Q{ref}'

def ul(items, cls):
    return f'<ul class="{cls}">' + ''.join(f'<li>{fmt(i)}</li>' for i in items) + '</ul>'

def zoom(rel, cap, cls='', thumb=False, eager=False):
    src = 'img/t/' + rel if thumb else 'img/' + rel
    w, h = size(src)
    load = '' if eager else ' loading="lazy"'
    return (f'<a class="zoom {cls}" href="img/{esc(rel)}" data-cap="{esc(cap)}">'
            f'<img src="{esc(src)}" width="{w}" height="{h}" alt="{esc(cap)}"{load} decoding="async"></a>')

def screen_section(s):
    sid = f's{s["n"]:02d}'
    label = f'{s["code"]} {s["title"]}'
    main_now, rest = s['now'][0], s['now'][1:]
    calls = ''.join(f'<li><a href="{call_link(r)[0]}">{call_link(r)[1]}</a> {fmt(t)}</li>' for r, t in s['calls'])
    states = ''
    if rest:
        states = ('<div class="states"><span class="states-l">More of today</span>' +
                  ''.join(f'<a class="zoom st-thumb" href="img/{esc(f)}" data-cap="{esc(c)}"><img src="img/t/{esc(f)}" alt="" loading="lazy" decoding="async"><span>{esc(c)}</span></a>' for f, c in rest) +
                  '</div>')
    lists = [('l-built', 'Built', ul(s['built'], 'b')), ('l-diff', 'Built differently', ul(s['diff'], 'd') if s['diff'] else '<p class="none">Nothing differs.</p>'),
             ('l-not', 'Not built, by design', ul(s['notbuilt'], 'n') if s['notbuilt'] else '<p class="none">Nothing. All of it was in scope.</p>'),
             ('l-calls', 'Open calls for you', f'<ul class="c">{calls}</ul>')]
    lists_html = ''.join(f'<div class="list {c}"><h4>{t}</h4>{body}</div>' for c, t, body in lists)
    return f'''<section class="screen" id="{sid}" aria-labelledby="{sid}-h">
<div class="sh"><span class="code">{s["code"]}</span><div><h3 id="{sid}-h">{esc(s["title"])}</h3><p class="where">{esc(s["device"])}. {esc(s["moment"])}.</p></div><span class="status {s["status"][0]}">{esc(s["status"][1])}</span></div>
<p class="vision">{fmt(s["vision"])}</p>
<div class="compare">
<figure class="shot">{zoom(f"ref-{sid}.jpg", f"Vision Reel reference, screen {s['n']}: {s['title']}")}<figcaption><b>Vision Reel</b><span>Full size</span></figcaption></figure>
<figure class="shot">{zoom(main_now[0], "Today: " + main_now[1])}<figcaption><b class="today">Today</b><span>{esc(main_now[1])}</span></figcaption></figure>
</div>
{states}
<div class="lists">{lists_html}</div>
{mark(sid, label, heading="Your call on " + label)}
</section>'''

def track_row(s):
    sid = f's{s["n"]:02d}'
    ncalls = len(s['calls'])
    return (f'<a class="track" href="#{sid}"><img src="img/t/ref-{sid}.jpg" alt="" width="200" height="125">'
            f'<span class="tx"><span class="tt"><span class="tc">{s["code"]}</span> {esc(s["title"])}</span>'
            f'<span class="tm"><span class="dot {s["status"][0]}"></span>{esc(s["status"][1])}, {ncalls} open call{"s" if ncalls != 1 else ""}</span></span>'
            f'<span class="chip none" data-chip="{sid}">Not marked</span></a>')

def q_row(n, title, body, bullets, screens):
    qid = f'q{n}'
    inner = f'<p>{fmt(body)}</p>' if body else ''
    if bullets:
        inner += ul(bullets, 'qb')
    rel = ''
    if screens:
        rel = '<p class="rel">On ' + ', '.join('<a href="#%s">%s</a>' % (x, CODE_BY_SID[x]) for x in screens) + '</p>'
    return (f'<div class="row" id="{qid}"><div class="rt"><h4><span class="qn">Q{n}</span> {fmt(title)}</h4>{inner}{rel}</div>'
            f'{mark(qid, f"Q{n} {title}", "Your answer or direction", compact=True)}</div>')

# ---------------------------------------------------------------- page
side_a = ''.join(track_row(s) for s in SCREENS[:5])
side_b = ''.join(track_row(s) for s in SCREENS[5:])
screens_a = ''.join(screen_section(s) for s in SCREENS[:5])
screens_b = ''.join(screen_section(s) for s in SCREENS[5:])

qhtml = ''
for g, sub, rows in QGROUPS:
    qhtml += f'<h3 class="grp">{esc(g)}{(" <span>" + esc(sub) + "</span>") if sub else ""}</h3>'
    qhtml += ''.join(q_row(*r) for r in rows)
qhtml += ('<h3 class="grp">Decided later <span>Raised after the report, in the M7 fixes.</span></h3>'
          f'<div class="row" id="silent"><div class="rt"><h4><span class="qn">M7</span> Silent pages</h4><p>{fmt(SILENT)}</p>'
          '<p class="rel">On <a href="#s09">B4</a>, <a href="#s03">A3</a></p></div>'
          f'{mark("silent", "M7 Silent pages", "Your answer or direction", compact=True)}</div>')

moods = ''.join(f'<li><i style="background:{c}"></i><b>{n}</b><span>{c}</span></li>' for n, c in MOODS)
bars = ''.join(
    f'<div class="br"><span class="bl"><b>{esc(a)}</b><code>{esc(r)}</code></span>'
    f'<span class="bt"><span class="bf{" hot" if used / cap > .97 else ""}" style="width:{used / cap * 100:.1f}%"></span></span>'
    f'<span class="bv">{used} of {cap} KB</span></div>' for a, r, used, cap in BUDGETS)
layers = ''.join(f'<li><span class="ln">{i}</span><b>{n}</b><span>{d}</span></li>' for i, (n, d) in enumerate(LAYERS, 1))
decisions = ''.join(f'<div class="row" id="{d}"><div class="rt"><h4>{esc(t)}</h4><p>{fmt(b)}</p></div>{mark(d, "Decision: " + t, compact=True)}</div>' for d, t, b in DECISIONS)
phase3 = ''.join(f'<div class="row" id="{p}"><div class="rt"><h4>{esc(t)}</h4><p>{fmt(b)}</p></div>{mark(p, "Phase 3: " + t, "Keep it in Phase 3, rework it, or pull it forward", compact=True)}</div>' for p, t, b in PHASE3)
ideas = ''.join(f'<li>{fmt(i)}</li>' for i in IDEAS)
claims = ''.join(f'<tr><td data-l="Claim"><b>{c}</b></td><td data-l="What it proves">{esc(t)}</td><td data-l="Status"><span class="cs {CLAIM_STATE[k][0]}">{esc(CLAIM_STATE[k][1])}</span></td></tr>' for c, t, k in CLAIMS)

svg = open(os.path.join(REPO, 'docs/vision/reference/system-map.svg'), encoding='utf-8').read()
svg = svg.replace('<svg viewBox', '<svg class="sysmap" role="img" aria-labelledby="map-t" viewBox', 1)
svg = svg.replace('font-family="Geist, ui-sans-serif', 'font-family="Geist, ui-sans-serif', 1)
svg = svg.replace('>', '><title id="map-t">The StorySync system: the Creator publishes a .storysync file of seven layers, the Reader receives it by link, QR or file, and every story ends with an invitation to make your own.</title>', 1)

calls_total = sum(len(r) for _, _, r in QGROUPS) + 1

page = f'''<title>StorySync Design Review</title>
<meta name="claude:search" content="A design review of the StorySync storybook app: the ten Vision Reel reference screens side by side with screenshots of the app as built today, listing what was built, built differently, left out by design, and the open questions. Each screen, decision and question has Keep, Rework and Add buttons with a note field that saves as you go. A dark navy studio page with cream cassette-label cards, laid out like a cassette J-card track list and a design proof sheet.">
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Geist:wght@400;500;600&family=IBM+Plex+Mono:wght@400;600&display=swap">
<style>
/* VOICE work: a design review the owner reads and marks before the next build
   IDEA a cassette J-card and a studio proof sheet: each screen is a track with a verdict slot
   PICTURE the J-card track list, ten tracks with their thumbnails, build status and the owner's live marks
   COLOUR StorySync's own: navy #0a0e1a room, paper #fffdf6 tape stock, gold leads, tape red marks Rework, violet marks Add
   TYPE Fraunces display + Geist text; IBM Plex Mono only for track codes and file names
   LAYOUT laptop: title with four figures across the top, the J-card full width below in two sides; phone: title, figures 2×2, sides stacked */
:root{{color-scheme:dark;--bg:#0a0e1a;--bg2:#0d1323;--well:#060912;--glass:rgba(255,255,255,.045);--line:rgba(255,255,255,.11);--line2:rgba(255,255,255,.2);--ink:#f5f2ea;--ink2:#cad0dd;--ink3:#959eb4;--gold:#f59e0b;--gold2:#ffc93c;--violet:#7c6bff;--violet2:#b9b0ff;--paper:#fffdf6;--paper2:#f3ecd9;--pk:#1e1a16;--pk2:#5a5148;--red:#e3452f;--keep:#8fd0f5;--rework:#ff9b88;--add:#c9c2ff}}
*{{box-sizing:border-box;min-width:0}}
html{{background:var(--bg)}}
@media (prefers-reduced-motion:no-preference){{html{{scroll-behavior:smooth}}}}
body{{margin:0;background:var(--bg);color:var(--ink2);font:16px/1.55 Geist,ui-sans-serif,system-ui,sans-serif;overflow-x:clip}}
a{{color:inherit}}
code{{font:500 .9em "IBM Plex Mono",ui-monospace,monospace;color:var(--ink);overflow-wrap:anywhere}}
.band{{padding-block:clamp(32px,4.5vw,64px);padding-left:max(5vw,16px,env(safe-area-inset-left,0px));padding-right:max(5vw,16px,env(safe-area-inset-right,0px))}}
.wrap{{max-width:1240px;margin:0 auto}}
h1,h2,h3{{font-family:Fraunces,Georgia,serif;font-weight:600;color:var(--ink);letter-spacing:-.02em;line-height:1.08;margin:0}}
h1{{font-size:clamp(36px,5vw,54px)}}
h2{{font-size:clamp(27px,3.3vw,38px);max-width:24ch}}
h3{{font-size:clamp(22px,2.4vw,27px)}}
h4{{margin:0;font:600 17px/1.35 Geist,ui-sans-serif,sans-serif;color:var(--ink)}}
.hero{{margin-top:calc(-1*env(safe-area-inset-top,0px));padding-top:calc(env(safe-area-inset-top,0px) + clamp(36px,5vw,64px));background:radial-gradient(ellipse 70% 60% at 85% 0%,rgba(245,158,11,.16),transparent 70%),radial-gradient(ellipse 60% 50% at 0% 100%,rgba(124,107,255,.12),transparent 70%),var(--bg)}}
.top{{display:grid;gap:24px 56px;grid-template-columns:minmax(0,1fr)}}
.lede{{font-size:18px;max-width:58ch;margin:16px 0 0;color:var(--ink2)}}
.figs{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-content:end}}
.fig{{border-top:2px solid var(--gold);padding-top:10px}}
.fig b{{display:block;font:600 clamp(30px,3.4vw,40px)/1 Fraunces,Georgia,serif;color:var(--ink);letter-spacing:-.02em}}
.fig span{{font-size:14px;color:var(--ink3)}}
@media (min-width:900px){{.top{{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr)}}}}
.jcard{{margin-top:32px;background:var(--paper);color:var(--pk);border:3px solid var(--pk);border-radius:16px;overflow:hidden}}
.jhead{{display:flex;align-items:center;gap:10px;padding:9px 16px;background:var(--gold2);border-top:10px solid var(--red);border-bottom:3px solid var(--pk);font:600 14px/1.2 "IBM Plex Mono",monospace}}
.jhead i{{width:11px;height:11px;border-radius:50%;background:var(--pk);display:inline-block}}
.jhead span{{margin-left:auto;font-weight:400}}
.jbody{{display:grid;grid-template-columns:minmax(0,1fr)}}
.side{{padding:14px 18px 10px}}
.side+.side{{border-top:3px solid var(--pk)}}
.side h3{{font-size:19px;color:var(--pk);margin-bottom:4px}}
.side h3 span{{font:400 14px Geist,sans-serif;color:var(--pk2);letter-spacing:0}}
@media (min-width:860px){{.jbody{{grid-template-columns:repeat(2,minmax(0,1fr))}}.side+.side{{border-top:0;border-left:3px solid var(--pk)}}}}
.track{{display:grid;grid-template-columns:84px minmax(0,1fr) auto;gap:12px;align-items:center;padding:9px 0;border-top:1px dashed rgba(30,26,22,.3);text-decoration:none}}
.track:hover .tt{{text-decoration:underline}}
.track:focus-visible{{outline:3px solid var(--violet);outline-offset:2px;border-radius:6px}}
.track img{{width:84px;height:52px;object-fit:cover;border-radius:6px;border:2px solid var(--pk);display:block}}
.tx{{display:grid;gap:2px}}
.tt{{font:600 17px/1.2 Fraunces,Georgia,serif;color:var(--pk)}}
.tc{{font:600 14px "IBM Plex Mono",monospace;margin-right:4px}}
.tm{{font-size:13px;color:var(--pk2);display:flex;align-items:center;gap:6px}}
.dot{{width:9px;height:9px;border-radius:50%;flex:none;background:#d98a00}}
.dot.partial{{background:transparent;border:2px solid #d98a00}}
.dot.later{{background:transparent;border:2px dashed var(--violet)}}
@media (max-width:560px){{.jhead span{{display:none}}.track{{grid-template-columns:64px minmax(0,1fr);gap:6px 12px}}.track img{{width:64px;height:40px;grid-row:span 2;align-self:start}}.track .chip{{grid-column:2;justify-self:start}}}}
.chip{{font:600 13px/1 Geist,sans-serif;padding:6px 10px;border-radius:999px;white-space:nowrap}}
.chip.none{{border:1px dashed currentColor;color:var(--pk2)}}
.chip.keep{{background:var(--keep);color:#06223a}}
.chip.rework{{background:var(--rework);color:#3a0d05}}
.chip.add{{background:var(--add);color:#1b1446}}
.mstat{{display:flex;flex-wrap:wrap;gap:8px 20px;align-items:center;margin-top:16px;font-size:15px}}
.mstat p{{margin:0;color:var(--ink2)}}
.toc{{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:20px;font-size:15px}}
.toc a{{color:var(--ink);text-decoration:none;border-bottom:1px solid var(--line2);padding-block:2px}}
.toc a:hover{{border-color:var(--gold)}}
.sec-h{{display:grid;gap:10px;margin-bottom:8px}}
.sec-h p{{margin:0;max-width:68ch}}
.alt{{background:var(--bg2);border-block:1px solid var(--line)}}
.screen{{padding-block:34px;border-top:1px solid var(--line)}}
.sh{{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:6px 14px;align-items:start}}
.sh .code{{font:600 15px/1 "IBM Plex Mono",monospace;color:var(--pk);background:var(--gold2);border-radius:8px;padding:8px 9px;margin-top:2px}}
.where{{margin:4px 0 0;font-size:14px;color:var(--ink3)}}
.status{{font:600 13px/1 Geist,sans-serif;padding:7px 11px;border-radius:999px;white-space:nowrap;margin-top:4px}}
.status.built{{background:var(--gold2);color:var(--pk)}}
.status.partial{{border:1px solid var(--gold2);color:var(--gold2)}}
.status.later{{border:1px dashed var(--violet2);color:var(--violet2)}}
.vision{{max-width:72ch;margin:14px 0 18px}}
.compare{{display:grid;gap:14px;grid-template-columns:minmax(0,1fr)}}
@media (min-width:700px){{.compare{{grid-template-columns:repeat(2,minmax(0,1fr))}}}}
.shot{{margin:0;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--well);display:flex;flex-direction:column}}
.shot .zoom{{display:flex;align-items:center;justify-content:center;aspect-ratio:16/10;cursor:zoom-in;background:var(--well)}}
.shot img{{display:block;width:auto;height:auto;max-width:100%;max-height:100%}}
.shot figcaption{{display:flex;justify-content:space-between;gap:10px;padding:8px 12px;font-size:13px;color:var(--ink3);border-top:1px solid var(--line)}}
.shot figcaption b{{color:var(--ink);font-weight:600}}
.shot figcaption b.today{{color:var(--gold2)}}
.states{{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:12px}}
.states-l{{font-size:14px;color:var(--ink3);margin-right:4px}}
.st-thumb{{display:flex;align-items:center;gap:8px;padding:5px 10px 5px 5px;border:1px solid var(--line);border-radius:10px;background:var(--glass);text-decoration:none;font-size:14px;color:var(--ink);cursor:zoom-in}}
.st-thumb img{{width:64px;height:42px;object-fit:cover;object-position:top;border-radius:6px;display:block}}
.lists{{display:grid;gap:12px;margin-top:18px;grid-template-columns:minmax(0,1fr)}}
@media (min-width:760px){{.lists{{grid-template-columns:repeat(2,minmax(0,1fr))}}}}
.list{{background:var(--glass);border:1px solid var(--line);border-radius:12px;padding:14px 16px}}
.list h4{{font-size:15px;margin-bottom:8px}}
.list ul{{margin:0;padding:0;list-style:none;display:grid;gap:7px}}
.list li{{position:relative;padding-left:22px;font-size:15px;line-height:1.5}}
.list li::before{{position:absolute;left:0;top:0;font-weight:700}}
.list .b li::before{{content:"✓";color:var(--gold)}}
.list .d li::before{{content:"≠";color:var(--gold2)}}
.list .n li::before{{content:"○";color:var(--violet2)}}
.list .c li::before{{content:"?";color:var(--rework)}}
.list .c a{{font:600 14px "IBM Plex Mono",monospace;color:var(--ink);text-decoration:none;border-bottom:1px solid var(--line2);margin-right:4px}}
.none{{margin:0;font-size:15px;color:var(--ink3)}}
.mark{{display:grid;gap:10px;grid-template-columns:minmax(0,1fr);margin-top:16px;padding:14px 16px;border-radius:12px;background:rgba(245,158,11,.06);border:1px solid rgba(245,158,11,.28)}}
.mark.compact{{margin-top:0;background:var(--glass);border-color:var(--line)}}
.mlab{{margin:0;font-weight:600;color:var(--ink);font-size:15px}}
@media (min-width:760px){{.mark:not(.compact){{grid-template-columns:auto minmax(0,1fr)}}.mark:not(.compact) .mlab,.mark:not(.compact) .st{{grid-column:1/-1}}}}
.seg{{display:flex;flex-wrap:wrap;gap:6px}}
.seg button{{min-height:44px;padding:0 16px;border-radius:999px;border:1px solid var(--line2);background:rgba(255,255,255,.04);color:var(--ink);font:500 15px Geist,ui-sans-serif,sans-serif;cursor:pointer}}
.seg button:hover:not(:disabled){{border-color:var(--ink3)}}
.seg button[aria-pressed=true][data-v=keep]{{background:var(--keep);color:#06223a;border-color:var(--keep)}}
.seg button[aria-pressed=true][data-v=rework]{{background:var(--rework);color:#3a0d05;border-color:var(--rework)}}
.seg button[aria-pressed=true][data-v=add]{{background:var(--add);color:#1b1446;border-color:var(--add)}}
.seg button:disabled,.mark textarea:disabled{{opacity:.5;cursor:not-allowed}}
.mark textarea{{width:100%;min-height:44px;resize:vertical;font:16px/1.4 Geist,ui-sans-serif,sans-serif;color:var(--ink);background:#0b1020;border:1px solid var(--line2);border-radius:10px;padding:10px 12px}}
.mark textarea::placeholder{{color:#8790a6}}
.seg button:focus-visible,.mark textarea:focus-visible,.toc a:focus-visible,.zoom:focus-visible,.list a:focus-visible{{outline:2px solid var(--gold2);outline-offset:2px}}
.st{{margin:0;font-size:13px;color:var(--ink3);min-height:1.2em}}
.row{{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;padding:18px 0;border-top:1px solid var(--line);scroll-margin-top:16px}}
@media (min-width:960px){{.row{{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:32px;align-items:start}}}}
.rt p{{margin:6px 0 0;max-width:66ch}}
.qn{{font:600 14px "IBM Plex Mono",monospace;color:var(--pk);background:var(--gold2);border-radius:6px;padding:3px 6px;margin-right:6px;vertical-align:2px}}
.qb{{margin:8px 0 0;padding-left:20px;display:grid;gap:4px}}
.rel{{font-size:14px;color:var(--ink3)}}
.rel a{{font-family:"IBM Plex Mono",monospace;color:var(--ink)}}
.grp{{margin:34px 0 4px;font-size:22px}}
.grp span{{font:400 15px Geist,sans-serif;color:var(--ink3);letter-spacing:0;margin-left:6px}}
.regs{{display:grid;gap:16px;grid-template-columns:minmax(0,1fr);margin-top:22px}}
@media (min-width:760px){{.regs{{grid-template-columns:repeat(2,minmax(0,1fr))}}}}
.reg{{border-radius:16px;padding:20px 22px}}
.reg-a{{background:linear-gradient(160deg,rgba(255,255,255,.07),rgba(255,255,255,.02)),#0c1120;border:1px solid var(--line2)}}
.reg-b{{background:var(--paper);color:var(--pk);border:3px solid var(--pk)}}
.reg h3{{font-size:23px}}
.reg-b h3{{color:var(--pk)}}
.reg p{{margin:6px 0 14px}}
.reg-b p{{color:var(--pk2)}}
.sw{{display:flex;flex-wrap:wrap;gap:12px;margin:0;padding:0;list-style:none}}
.sw li{{display:grid;gap:4px;font-size:13px}}
.sw i{{display:block;width:58px;height:40px;border-radius:8px;border:1px solid rgba(127,127,127,.45)}}
.sw code{{font-size:12.5px}}
.reg-b code{{color:var(--pk)}}
.spec-a{{font:500 21px/1.2 Geist,sans-serif;color:var(--ink);margin:16px 0 0}}
.spec-b{{font:600 24px/1.15 Fraunces,Georgia,serif;margin:16px 0 4px}}
.spec-m{{font:600 13px "IBM Plex Mono",monospace;background:var(--gold2);border:2px solid var(--pk);border-radius:6px;padding:4px 8px;display:inline-block}}
.rule{{margin:18px 0 0;font:500 19px/1.4 Fraunces,Georgia,serif;color:var(--ink)}}
.moods{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:14px 0 0;padding:0;list-style:none}}
@media (min-width:760px){{.moods{{grid-template-columns:repeat(4,minmax(0,1fr))}}}}
.moods li{{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 10px;align-items:center;background:var(--glass);border:1px solid var(--line);border-radius:10px;padding:8px}}
.moods i{{grid-row:span 2;width:40px;height:40px;border-radius:8px}}
.moods b{{color:var(--ink);font-weight:600}}
.moods span{{font:13px "IBM Plex Mono",monospace;color:var(--ink3)}}
.two{{display:grid;gap:22px 40px;grid-template-columns:minmax(0,1fr);margin-top:28px}}
@media (min-width:960px){{.two{{grid-template-columns:repeat(2,minmax(0,1fr))}}}}
.two ul.plain{{margin:10px 0 0;padding-left:20px;display:grid;gap:6px}}
.bars{{display:grid;gap:12px;margin-top:14px}}
.br{{display:grid;grid-template-columns:minmax(0,11em) minmax(0,1fr) auto;gap:6px 12px;align-items:center;font-size:14px}}
.bl{{display:grid}}
.bl b{{color:var(--ink);font-weight:500}}
.bl code{{font-size:12.5px;color:var(--ink3)}}
.bt{{height:14px;border-radius:7px;background:rgba(255,255,255,.08);overflow:hidden}}
.bf{{display:block;height:100%;border-radius:7px;background:var(--gold)}}
.bf.hot{{background:var(--red)}}
.bv{{white-space:nowrap;color:var(--ink);font-variant-numeric:tabular-nums}}
@media (max-width:560px){{.br{{grid-template-columns:minmax(0,1fr) auto}}.bt{{grid-column:1/-1;grid-row:2}}}}
.map{{overflow-x:auto;border-radius:14px;border:1px solid var(--line);margin-top:22px;background:#0c1120}}
.sysmap{{display:block;width:100%;min-width:820px;height:auto}}
.layers{{margin:12px 0 0;padding:0;list-style:none;background:var(--paper);color:var(--pk);border:3px solid var(--pk);border-radius:14px;overflow:hidden}}
.layers li{{display:grid;grid-template-columns:2em 7em minmax(0,1fr);gap:8px;padding:9px 14px;border-top:1px dashed rgba(30,26,22,.3);font:14px/1.4 "IBM Plex Mono",monospace}}
.layers li:first-child{{border-top:0}}
.layers li:nth-child(4){{background:var(--gold2)}}
.layers li:nth-child(7){{background:var(--pk);color:var(--paper)}}
.layers b{{font-weight:600}}
.ln{{font-weight:600}}
.scroll{{overflow-x:auto}}
table{{width:100%;border-collapse:collapse;font-size:15px}}
th,td{{text-align:left;padding:10px 12px;border-top:1px solid var(--line);vertical-align:top}}
th{{font-weight:600;color:var(--ink);font-size:14px}}
td b{{color:var(--ink);font-family:"IBM Plex Mono",monospace}}
.cs{{display:inline-block;font-size:13px;font-weight:600;padding:4px 9px;border-radius:999px;white-space:nowrap}}
.cs.ok{{background:rgba(245,158,11,.15);color:var(--gold2)}}
.cs.wait{{border:1px dashed var(--violet2);color:var(--violet2);white-space:normal}}
@media (max-width:600px){{table{{font-size:14px}}.stack thead{{display:none}}.stack tr{{display:grid;padding-block:10px;border-top:1px solid var(--line)}}.stack td{{display:grid;grid-template-columns:7.5em minmax(0,1fr);gap:10px;border:0;padding:3px 0}}.stack td::before{{content:attr(data-l);color:var(--ink3);font-size:13px}}}}
.ideas{{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 0;padding:0;list-style:none}}
.ideas li{{border:1px dashed var(--violet2);color:var(--ink);border-radius:999px;padding:6px 12px;font-size:14px}}
.tally{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:20px}}
@media (min-width:760px){{.tally{{grid-template-columns:repeat(4,minmax(0,1fr))}}}}
.tally div{{border-radius:12px;padding:14px 16px;background:var(--glass);border:1px solid var(--line)}}
.tally b{{display:block;font:600 38px/1 Fraunces,Georgia,serif;color:var(--ink)}}
.tally .k{{border-color:var(--keep)}}.tally .r{{border-color:var(--rework)}}.tally .a{{border-color:var(--add)}}
.sums{{display:grid;gap:16px;grid-template-columns:minmax(0,1fr);margin-top:20px}}
@media (min-width:960px){{.sums{{grid-template-columns:repeat(3,minmax(0,1fr))}}}}
.sums ul{{margin:8px 0 0;padding:0;list-style:none;display:grid;gap:10px}}
.sums li a{{color:var(--ink);font-weight:500}}
.sums li p{{margin:2px 0 0;font-size:15px;white-space:pre-wrap}}
.sums li.empty{{color:var(--ink3)}}
footer{{font-size:14px;color:var(--ink3)}}
footer p{{margin:0 0 8px;max-width:90ch}}
dialog.lb{{padding:0;border:0;background:transparent;max-width:96vw;max-height:96vh;color:var(--ink2)}}
dialog.lb::backdrop{{background:rgba(4,6,12,.9)}}
dialog.lb img{{display:block;max-width:min(96vw,1500px);max-height:84vh;width:auto;height:auto;border-radius:10px;margin:0 auto}}
.lbbar{{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 2px 0}}
.lbbar button{{min-height:44px;padding:0 18px;border-radius:999px;border:1px solid var(--line2);background:#111829;color:var(--ink);font:500 15px Geist,sans-serif;cursor:pointer}}
</style>

<div class="band hero"><div class="wrap">
<div class="top">
<div>
<h1>StorySync design review</h1>
<p class="lede">The ten Vision Reel screens beside the app as it stands today. Screens 1 to 8 are built, each with small, recorded differences; screen 9 is built as far as the web Studio goes, and screen 10 is Phase 3 by design. Mark each part Keep, Rework or Add, and I'll read your marks before the next build.</p>
</div>
<div class="figs">
<div class="fig"><b>8 of 10</b><span>screens built; one more in part</span></div>
<div class="fig"><b>34</b><span>tickets shipped, T00 to T24b</span></div>
<div class="fig"><b>{calls_total}</b><span>open calls waiting on you</span></div>
<div class="fig"><b>8 of 12</b><span>build claims verified, band 3 of 5</span></div>
</div>
</div>
<div class="jcard" role="navigation" aria-label="The ten screens">
<div class="jhead"><i></i><i></i>StorySync Vision Reel<span>10 tracks · 1 week · 1 family</span></div>
<div class="jbody">
<div class="side"><h3>Side A <span>Receive, make, hand over</span></h3>{side_a}</div>
<div class="side"><h3>Side B <span>Answer, keep, open up, grow</span></h3>{side_b}</div>
</div></div>
<div class="mstat"><p id="dbstatus" role="status">Loading your marks…</p></div>
<nav class="toc" aria-label="Sections"><a href="#side-a">Side A</a><a href="#side-b">Side B</a><a href="#language">Design language</a><a href="#architecture">Architecture</a><a href="#calls">Open calls</a><a href="#phase3">Phase 3</a><a href="#next">Before the next build</a><a href="#marks">Your marks</a></nav>
</div></div>

<div class="band" id="side-a"><div class="wrap">
<div class="sec-h"><h2>Side A: receive, make, hand over. All five screens are built.</h2>
<p>Each screen shows the Vision Reel reference on the left and today's production build on the right, taken at the same size. Click any picture to see it full size.</p></div>
{screens_a}
</div></div>

<div class="band alt" id="side-b"><div class="wrap">
<div class="sec-h"><h2>Side B: answer, keep, open up, grow. Three built, one in part, one in Phase 3.</h2>
<p>Screens 6 and 7 were marked Next in the reel and are built now. Screen 9's desktop app and screen 10's classroom stay drawn, not built.</p></div>
{screens_b}
</div></div>

<div class="band" id="language"><div class="wrap">
<div class="sec-h"><h2>The design language holds, and one weight budget is nearly full.</h2>
<p>Two registers carry every screen: the studio chrome is the room, the tape stock is the object. From <code>docs/design-direction.md</code>.</p></div>
<div class="regs">
<div class="reg reg-a"><h3>Studio chrome</h3><p>The room around the story: deep navy, glass panels, gold leading and violet supporting.</p>
<ul class="sw"><li><i style="background:#0a0e1a"></i><code>#0a0e1a</code></li><li><i style="background:rgba(255,255,255,.08)"></i><code>white 5%</code></li><li><i style="background:#f59e0b"></i><code>#F59E0B</code></li><li><i style="background:#7c6bff"></i><code>#7C6BFF</code></li></ul>
<p class="spec-a">Geist for the interface</p></div>
<div class="reg reg-b"><h3>Tape stock</h3><p>The object you hold: paper, ink, the label yellow, the tape red and the cassette shell.</p>
<ul class="sw"><li><i style="background:#fffdf6"></i><code>#FFFDF6</code></li><li><i style="background:#1e1a16"></i><code>#1E1A16</code></li><li><i style="background:#ffc93c"></i><code>#FFC93C</code></li><li><i style="background:#e3452f"></i><code>#E3452F</code></li><li><i style="background:#3b3733"></i><code>#3B3733</code></li></ul>
<p class="spec-b">Fraunces for the story</p><span class="spec-m">IBM PLEX MONO · SIDE A</span></div>
</div>
<p class="rule">The rule: chrome recedes, the story glows.</p>
{mark("lang-registers", "Design language: the two registers and type", heading="Your call on the two registers and the type")}
<div class="two">
<div><h3>Eight moods</h3><p>One vocabulary for the music bed, the mood lane, the chips and the Read it in… panel.</p><ul class="moods">{moods}</ul>
{mark("lang-moods", "Design language: the eight moods", heading="Your call on the moods")}</div>
<div><h3>Motion and the one spectacle</h3>
<ul class="plain"><li>Exactly one spectacle: the cassette pressed into the deck on the landing.</li><li>Everything else eases out in 300 to 600 ms.</li><li>Reduced motion is honoured everywhere; the tape is then still and already seated.</li><li>Don't lead with the Studio: the first door is Press play, the second is Make your own.</li><li>The ten-minute test: a newcomer hears a story within ten minutes of arriving, with nothing to install.</li></ul>
{mark("lang-motion", "Design language: motion and the one spectacle", heading="Your call on motion")}</div>
</div>
<div class="two">
<div><h3>First-load JavaScript per route</h3><p>Share of each route's frozen budget, measured on the last mission run. The Player a share link opens has 1 KB left, so new Player code needs room made first.</p>
<div class="bars">{bars}</div></div>
<div>{mark("lang-budgets", "Design language: weight budgets", heading="Your call on the budgets")}</div>
</div>
</div></div>

<div class="band alt" id="architecture"><div class="wrap">
<div class="sec-h"><h2>One open file sits between the Creator and the Reader.</h2>
<p>The Creator publishes a <code>.storysync</code> file of seven layers; the Reader opens it from a link, a QR code or the file itself, and every story ends with an invitation to make one back. The map is the reel's own; on a phone, scroll it sideways.</p></div>
<div class="map">{svg}</div>
<div class="two">
<div><h3>The seven layers</h3><ol class="layers">{layers}</ol></div>
<div><h3>The format and the system</h3><p>SSYNC v1 is a bare JSON document; v2 adds the ZIP container and the codec rule; the Signature layer is a v2.1 draft. The spec is <code>docs/format-spec.md</code>, and the schemas are under <code>public/protocol/</code>.</p>
{mark("arch-map", "Architecture: the system and its seven layers", heading="Your call on the system and the layers")}</div>
</div>
<h3 class="grp">Locked decisions <span>From CLAUDE.md, with the reasons in ARCHITECTURE_REVIEW.md.</span></h3>
{decisions}
</div></div>

<div class="band" id="calls"><div class="wrap">
<div class="sec-h"><h2>{calls_total} calls are waiting on you.</h2>
<p>The build stopped short of each of these on purpose. The first four need your hands in production or on GitHub; the rest are product, privacy and format calls. Your note can be the answer.</p></div>
{qhtml}
</div></div>

<div class="band alt" id="phase3"><div class="wrap">
<div class="sec-h"><h2>Phase 3 stays drawn, not built.</h2>
<p>These are in the reel so the road is visible, and labelled so nobody mistakes them for shipped. Mark Add to pull one forward.</p></div>
{phase3}
<div class="row" id="ideas"><div class="rt"><h4>Ideas, never shown as working</h4><ul class="ideas">{ideas}</ul></div>{mark("ideas", "Ideas not built", "Any idea to pull forward or drop?", compact=True)}</div>
</div></div>

<div class="band" id="next"><div class="wrap">
<div class="sec-h"><h2>Before the next build, five steps need your hands.</h2>
<p>You said you'd move this to a local project first, so the Supabase steps can wait until it's connected.</p></div>
<div class="two">
<div><h3>Waiting on you</h3><ul class="plain">
<li>Turn on main's ruleset, then post <code>A2-ATTEST ruleset</code> on a PR.</li>
<li>Apply migrations 002 and 003 to production (<a href="#q1">Q1</a>, <a href="#q2">Q2</a>). Until 003, anyone with the anon key can list stories.</li>
<li>Authorise the cloud run that PR #12's spec judges (C3b, C4).</li>
<li>Run the two Safari checks on a Mac (C2b, C8). Branch <code>fix/webkit-aac-esds</code> holds an unmerged Safari AAC fix.</li>
<li>Check row-level security on the <code>booksynchq</code> project.</li></ul></div>
<div><h3>Branches not merged</h3><ul class="plain">
<li><code>fix/webkit-aac-esds</code>: makes AAC encoded in Safari's engine playable, and pins the CI runner.</li>
<li><code>claude/project-thread-w5dmsa</code>: a cloud-judge variant and a state reconcile.</li>
<li><code>diag/webkit-aac</code>: a diagnostic, not for merging.</li>
<li><code>wip-migration</code>: a snapshot from March.</li>
<li><code>claude/push-probe</code>: leftover; delete it (<a href="#q4">Q4</a>).</li></ul></div>
</div>
<h3 class="grp">The build's claims <span>8 verified, 4 waiting on Safari or production.</span></h3>
<div class="scroll"><table class="stack"><thead><tr><th>Claim</th><th>What it proves</th><th>Status</th></tr></thead><tbody>{claims}</tbody></table></div>
{mark("ops", "Before the next build", "Anything to change in these steps?", heading="Your call on these steps")}
</div></div>

<div class="band alt" id="marks"><div class="wrap">
<div class="sec-h"><h2>Your marks so far</h2><p>This updates as you mark. Anything new that isn't on this page goes in the box at the end.</p></div>
<div class="tally"><div class="k"><b id="c-keep">0</b>Keep</div><div class="r"><b id="c-rework">0</b>Rework</div><div class="a"><b id="c-add">0</b>Add</div><div><b id="c-none">0</b>Not marked</div></div>
<div class="sums">
<div><h3>To rework</h3><ul id="sum-rework"><li class="empty">Nothing yet.</li></ul></div>
<div><h3>To add</h3><ul id="sum-add"><li class="empty">Nothing yet.</li></ul></div>
<div><h3>Notes without a mark</h3><ul id="sum-note"><li class="empty">Nothing yet.</li></ul></div>
</div>
{mark("general", "Something new", "Anything missing from this review, or new you want built", heading="Something that isn't on this page")}
</div></div>

<footer class="band"><div class="wrap">
<p>Sources: <code>docs/vision/HANDOFF.md</code>, <code>docs/vision/evidence/REPORT.md</code>, <code>docs/design-direction.md</code>, <code>CLAUDE.md</code> and <code>agent_docs/decisions.md</code> (M7) in the storysynchq repository, and the mission records under <code>ops/mission/</code>.</p>
<p>Today's screenshots come from a production build of main (6bbf03c), driven into each reference state by <code>tests/vision-fidelity.spec.ts</code>. The family in the reel is invented, and its names never enter the app's code.</p>
<p>The full Vision Reel is its own page: <a href="https://claude.ai/artifact/JQhdTEk23dJnkDDqoR41JS">StorySync Vision Reel</a>.</p>
</div></footer>

<dialog class="lb" id="lb" aria-label="Full-size picture"><img id="lb-img" alt=""><div class="lbbar"><span id="lb-cap"></span><button type="button" data-close>Close</button></div></dialog>

<script>
{{
const marks = Array.from(document.querySelectorAll('.mark[data-id]'));
const byId = {{}};
marks.forEach(m => {{ byId[m.dataset.id] = m; }});
const local = {{}};
const flight = {{}};
const pending = {{}};
const NAMES = {{keep: 'Keep', rework: 'Rework', add: 'Add'}};
const statusEl = document.getElementById('dbstatus');
let col = null, ready = false, readOnly = false, fresh = false;

const say = t => {{ statusEl.textContent = t; }};
const itemSay = (id, t) => {{ const s = byId[id] && byId[id].querySelector('.st'); if (s) s.textContent = t; }};
const blank = () => ({{verdict: null, note: ''}});
const norm = d => ({{verdict: d && ['keep', 'rework', 'add'].includes(d.verdict) ? d.verdict : null, note: d && typeof d.note === 'string' ? d.note : ''}});

function setEnabled(on) {{
  marks.forEach(m => m.querySelectorAll('button, textarea').forEach(el => {{ el.disabled = !on; }}));
}}
function busy(id) {{
  const ta = byId[id].querySelector('textarea');
  return document.activeElement === ta || Boolean(pending[id]) || Boolean(flight[id] && flight[id].busy);
}}
function anchorOf(id) {{
  const host = byId[id].closest('[id]');
  return host ? host.id : 'marks';
}}
function fill(listId, rows) {{
  const ul = document.getElementById(listId);
  if (!ul) return;
  ul.textContent = '';
  if (!rows.length) {{
    const li = document.createElement('li'); li.className = 'empty'; li.textContent = 'Nothing yet.'; ul.append(li); return;
  }}
  rows.forEach(r => {{
    const li = document.createElement('li');
    const a = document.createElement('a'); a.href = '#' + anchorOf(r.id); a.textContent = r.label; li.append(a);
    if (r.note.trim()) {{ const p = document.createElement('p'); p.textContent = r.note; li.append(p); }}
    ul.append(li);
  }});
}}
function paint() {{
  const count = {{keep: 0, rework: 0, add: 0, none: 0}};
  const rows = {{rework: [], add: [], note: []}};
  marks.forEach(m => {{
    const id = m.dataset.id, s = local[id] || blank();
    m.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === s.verdict)));
    const ta = m.querySelector('textarea');
    if (document.activeElement !== ta && ta.value !== s.note) ta.value = s.note;
    if (s.verdict) count[s.verdict] += 1; else if (!s.note.trim()) count.none += 1;
    const row = {{id, label: m.dataset.label, note: s.note}};
    if (s.verdict === 'rework' || s.verdict === 'add') rows[s.verdict].push(row);
    else if (!s.verdict && s.note.trim()) rows.note.push(row);
  }});
  document.querySelectorAll('[data-chip]').forEach(c => {{
    const s = local[c.dataset.chip], v = s && s.verdict;
    c.className = 'chip ' + (v || 'none');
    c.textContent = v ? NAMES[v] : 'Not marked';
  }});
  ['keep', 'rework', 'add', 'none'].forEach(k => {{ document.getElementById('c-' + k).textContent = String(count[k]); }});
  fill('sum-rework', rows.rework); fill('sum-add', rows.add); fill('sum-note', rows.note);
}}

async function save(id) {{
  if (!col || readOnly || !ready) return;
  const f = flight[id] || (flight[id] = {{busy: false, again: false}});
  if (f.busy) {{ f.again = true; return; }}
  f.busy = true;
  itemSay(id, 'Saving…');
  const s = local[id] || blank();
  const empty = !s.verdict && !s.note.trim();
  const ref = col.doc(id);
  const run = () => empty ? ref.delete() : ref.set({{verdict: s.verdict, note: s.note.slice(0, 4000), label: byId[id].dataset.label, at: new Date().toISOString()}});
  try {{
    try {{ await run(); }}
    catch (e) {{
      if (e && e.code === 'unavailable') {{ await new Promise(r => setTimeout(r, 400 + Math.random() * 900)); await run(); }}
      else throw e;
    }}
    itemSay(id, empty ? 'Cleared' : 'Saved');
  }} catch (e) {{
    const code = e && e.code;
    if (['invalid_argument', 'not_granted', 'revoked', 'capability_disabled', 'capability_removed'].includes(code)) {{
      readOnly = true; setEnabled(false);
      say("You can read this page, but marks can't be saved from this view.");
      itemSay(id, 'Not saved');
    }} else if (code === 'quota_exceeded') {{
      itemSay(id, "Not saved: this page's storage is full.");
    }} else {{
      itemSay(id, 'Not saved. Change it again to retry.');
    }}
  }} finally {{
    f.busy = false;
    if (f.again && !readOnly) {{ f.again = false; save(id); }}
  }}
}}

document.addEventListener('click', e => {{
  const b = e.target.closest('.seg button');
  if (!b || b.disabled) return;
  const m = b.closest('.mark'), id = m.dataset.id;
  const s = Object.assign(blank(), local[id]);
  s.verdict = s.verdict === b.dataset.v ? null : b.dataset.v;
  s.note = m.querySelector('textarea').value;
  local[id] = s;
  paint();
  save(id);
}});
document.addEventListener('input', e => {{
  const ta = e.target.closest && e.target.closest('.mark textarea');
  if (!ta) return;
  const id = ta.closest('.mark').dataset.id;
  const s = Object.assign(blank(), local[id]);
  s.note = ta.value;
  local[id] = s;
  clearTimeout(pending[id]);
  itemSay(id, 'Not saved yet…');
  pending[id] = setTimeout(() => {{ pending[id] = null; paint(); save(id); }}, 900);
}});
document.addEventListener('focusout', e => {{
  const ta = e.target.closest && e.target.closest('.mark textarea');
  if (!ta) return;
  const id = ta.closest('.mark').dataset.id;
  if (pending[id]) {{ clearTimeout(pending[id]); pending[id] = null; paint(); save(id); }}
}});

const lb = document.getElementById('lb'), lbImg = document.getElementById('lb-img'), lbCap = document.getElementById('lb-cap');
document.addEventListener('click', e => {{
  const a = e.target.closest('a.zoom');
  if (!a || !lb || typeof lb.showModal !== 'function') return;
  e.preventDefault();
  lbImg.src = a.getAttribute('href');
  lbImg.alt = a.dataset.cap || '';
  lbCap.textContent = a.dataset.cap || '';
  try {{ lb.showModal(); }} catch (err) {{ lb.setAttribute('open', ''); }}
}});
lb.addEventListener('click', e => {{ if (e.target === lb || e.target.closest('[data-close]')) lb.close(); }});

setEnabled(false);
paint();
const loadTimer = setTimeout(() => {{
  if (!fresh && !readOnly) say("Your marks can't be reached yet. Everything else on the page works, and marking turns on when they load.");
}}, 10000);

(async () => {{
  let db = null;
  try {{ db = window.claude && window.claude.use ? await window.claude.use('db') : null; }} catch (err) {{ db = null; }}
  if (!db) {{
    clearTimeout(loadTimer);
    say("Marks are off in this view, so the page is read-only here. Open it on claude.ai, signed in, to mark it.");
    return;
  }}
  col = db.collection('marks');
  col.onSnapshot(snap => {{
    const remote = {{}};
    snap.docs.forEach(d => {{ remote[d.id] = d.data(); }});
    marks.forEach(m => {{ const id = m.dataset.id; if (!busy(id)) local[id] = norm(remote[id]); }});
    if (!snap.metadata.fromCache) {{
      fresh = true;
      clearTimeout(loadTimer);
      if (!ready && !readOnly) {{ ready = true; setEnabled(true); }}
      if (!readOnly) say('Marks save as you go. Anyone you share this page with can see them.');
    }} else if (!fresh) {{
      say('Showing the marks saved earlier while checking for newer ones…');
    }}
    paint();
  }}, err => {{
    clearTimeout(loadTimer);
    readOnly = true;
    setEnabled(false);
    say("Your marks couldn't load, so marking is off for this visit. Everything else still reads.");
  }});
}})();
}}
</script>
'''

# ---------------------------------------------------------------- README.md (GitHub)
def img_width(rel):
    w, h = size(rel)
    return 230 if h > w else 440

def md_link(ref):
    href, text = call_link(ref)
    return f'[{text}]({href})'

def md_screen(s):
    sid = 's%02d' % s['n']
    now_file, now_cap = s['now'][0]
    out = [f'<a id="{sid}"></a>', '', f'#### {s["code"]} · {s["title"]}', '',
           f'*{s["device"]}. {s["moment"]}.* Status: **{s["status"][1]}**', '', '> ' + s['vision'], '',
           '<table><tr><th>Vision Reel</th><th>Today: ' + esc(now_cap) + '</th></tr><tr>'
           f'<td><img src="img/ref-{sid}.jpg" width="{img_width(f"img/ref-{sid}.jpg")}" alt="Vision Reel reference, screen {s["n"]}"></td>'
           f'<td><img src="img/{now_file}" width="{img_width("img/" + now_file)}" alt="{esc("Today: " + now_cap)}"></td></tr></table>', '']
    if len(s['now']) > 1:
        out += ['More of today: ' + ', '.join(f'[{c}](img/{f})' for f, c in s['now'][1:]) + '.', '']
    out += ['**Built**', ''] + [f'- {x}' for x in s['built']] + ['']
    out += ['**Built differently**', ''] + ([f'- {x}' for x in s['diff']] or ['- Nothing differs.']) + ['']
    out += ['**Not built, by design**', ''] + ([f'- {x}' for x in s['notbuilt']] or ['- Nothing. All of it was in scope.']) + ['']
    out += ['**Open calls for you**', ''] + [f'- {md_link(r)} {t}' for r, t in s['calls']] + ['']
    return out

def md_question(n, title, body, bullets, screens):
    on = (' *On ' + ', '.join(f'[{CODE_BY_SID[x]}](#{x})' for x in screens) + '.*') if screens else ''
    out = [f'- <a id="q{n}"></a>**Q{n} · {title}**  ']
    if body:
        out.append(f'  {body}{on}')
    elif on:
        out.append(f'  {on.strip()}')
    out += [f'  - {b}' for b in bullets]
    return out

def readme():
    L = []
    a = L.extend
    a(['# StorySync design review', '',
       "The ten Vision Reel screens beside the app as it stands today: what was built, what was built differently and why, what was left out by design, and the calls still waiting on you.", '',
       f'- **Mark it live:** <{ARTIFACT_URL}> is this review as a page with Keep, Rework and Add buttons and a note on every item, saved as you go. It is private to its owner.',
       '- **The full layout:** `index.html` in this folder is that page. Open it in a browser; away from claude.ai it is read-only.',
       '- **Or mark this file:** fill in [the table at the end](#your-marks) and commit it.',
       '- **The reel itself:** [`docs/vision/reel/index.html`](../reel/index.html); the build plan is [`docs/vision/HANDOFF.md`](../HANDOFF.md) and the build report [`docs/vision/evidence/REPORT.md`](../evidence/REPORT.md).', '',
       '| Screens built | Tickets shipped | Open calls | Build claims verified |', '|---|---|---|---|',
       f'| 8 of 10, and one more in part | 34, T00 to T24b | {calls_total} | 8 of 12, band 3 of 5 |', '',
       "Today's screenshots come from a production build of main (6bbf03c), driven into each reference state by `tests/vision-fidelity.spec.ts`. The family in the reel is invented, and its names never enter `src/` or `public/`.", '',
       '## The ten screens', '',
       'Screens 1 to 8 are built, each with small, recorded differences. Screen 9 is built as far as the web Studio goes, and screen 10 is Phase 3 by design.', '',
       '| Track | Screen | Status | Open calls |', '|---|---|---|---|'])
    for s in SCREENS:
        a([f'| {s["code"]} | [{s["title"]}](#s{s["n"]:02d}) | {s["status"][1]} | ' + ', '.join(md_link(r) for r, _ in s['calls']) + ' |'])
    a(['', '### Side A: receive, make, hand over', ''])
    for s in SCREENS[:5]:
        a(md_screen(s))
    a(['### Side B: answer, keep, open up, grow', '',
       'Screens 6 and 7 were marked Next in the reel and are built now. Screen 9\'s desktop app and screen 10\'s classroom stay drawn, not built.', ''])
    for s in SCREENS[5:]:
        a(md_screen(s))
    a(['## Design language', '',
       'The design language holds, and one weight budget is nearly full. Two registers carry every screen: the studio chrome is the room, the tape stock is the object (`docs/design-direction.md`).', '',
       '| Register | What it is | Colours | Type |', '|---|---|---|---|',
       '| Studio chrome | The room around the story | navy `#0a0e1a`, glass (white 5%), gold `#F59E0B`, violet `#7C6BFF` | Geist |',
       '| Tape stock | The object you hold | paper `#FFFDF6`, ink `#1E1A16`, label yellow `#FFC93C`, tape red `#E3452F`, shell `#3B3733` | Fraunces for the story, IBM Plex Mono for labels |', '',
       'The rule: chrome recedes, the story glows.', '',
       '**Eight moods**, one vocabulary for the music bed, the mood lane, the chips and the Read it in… panel:', '',
       '| ' + ' | '.join(n for n, _ in MOODS) + ' |', '|' + '---|' * len(MOODS), '| ' + ' | '.join(f'`{c}`' for _, c in MOODS) + ' |', '',
       '**Motion and the one spectacle**', '',
       '- Exactly one spectacle: the cassette pressed into the deck on the landing.',
       '- Everything else eases out in 300 to 600 ms.',
       '- Reduced motion is honoured everywhere; the tape is then still and already seated.',
       "- Don't lead with the Studio: the first door is Press play, the second is Make your own.",
       '- The ten-minute test: a newcomer hears a story within ten minutes of arriving, with nothing to install.', '',
       "**First-load JavaScript**, as a share of each route's frozen budget on the last mission run. The Player a share link opens has 1 KB left, so new Player code needs room made first.", '',
       '| Route | Path | Used | Budget |', '|---|---|---|---|'])
    a([f'| {n} | `{r}` | {u} KB | {c} KB |' for n, r, u, c in BUDGETS])
    a(['', '## Architecture', '',
       'One open file sits between the Creator and the Reader. The Creator publishes a `.storysync` file of seven layers, the Reader opens it from a link, a QR code or the file itself, and every story ends with an invitation to make one back.', '',
       '![The StorySync system map: Creator, the .storysync file of seven layers, Reader, and the loop back](../reference/system-map.svg)', '',
       '**The seven layers**', ''])
    a([f'{i}. **{n}**: {d}' for i, (n, d) in enumerate(LAYERS, 1)])
    a(['', 'SSYNC v1 is a bare JSON document; v2 adds the ZIP container and the codec rule; the Signature layer is a v2.1 draft. The spec is `docs/format-spec.md`, and the schemas are under `public/protocol/`.', '',
       '**Locked decisions**, from `CLAUDE.md`, with the reasons in `ARCHITECTURE_REVIEW.md`:', '',
       '| Decision | Resolution |', '|---|---|'])
    a([f'| <a id="{d}"></a>{t} | {b} |' for d, t, b in DECISIONS])
    a(['', f'## Open calls ({calls_total})', '',
       'The build stopped short of each of these on purpose. The first four need hands in production or on GitHub; the rest are product, privacy and format calls.', ''])
    for g, sub, rows in QGROUPS:
        a([f'### {g}', ''] + ([sub, ''] if sub else []))
        for r in rows:
            a(md_question(*r))
        a([''])
    a(['### Decided later', '', 'Raised after the report, in the M7 fixes.', '',
       '- <a id="silent"></a>**M7 · Silent pages**  ', f'  {SILENT} *On [B4](#s09), [A3](#s03).*', '',
       '## Phase 3 and ideas', '',
       "Phase 3 stays drawn, not built. These are in the reel so the road is visible, and labelled so nobody mistakes them for shipped. Mark one Add to pull it forward.", ''])
    a([f'- <a id="{p}"></a>**{t}.** {b}' for p, t, b in PHASE3])
    a(['', '<a id="ideas"></a>**Ideas, never shown as working:** ' + '; '.join(IDEAS) + '.', '',
       '## Before the next build', '',
       'The project is moving to a local setup first, so the Supabase steps can wait until it is connected.', '',
       '**Waiting on the operator**', '',
       "- Turn on main's ruleset, then post `A2-ATTEST ruleset` on a PR.",
       '- Apply migrations 002 and 003 to production ([Q1](#q1), [Q2](#q2)). Until 003, anyone with the anon key can list stories.',
       "- Authorise the cloud run that PR #12's spec judges (C3b, C4).",
       '- Run the two Safari checks on a Mac (C2b, C8). Branch `fix/webkit-aac-esds` holds an unmerged Safari AAC fix.',
       '- Check row-level security on the `booksynchq` project.', '',
       '**Branches not merged**', '',
       "- `fix/webkit-aac-esds`: makes AAC encoded in Safari's engine playable, and pins the CI runner.",
       '- `claude/project-thread-w5dmsa`: a cloud-judge variant and a state reconcile.',
       '- `diag/webkit-aac`: a diagnostic, not for merging.',
       '- `wip-migration`: a snapshot from March.',
       '- `claude/push-probe`: leftover; delete it ([Q4](#q4)).', '',
       "**The build's claims**: 8 verified, 4 waiting on Safari or production.", '',
       '| Claim | What it proves | Status |', '|---|---|---|'])
    a([f'| {c} | {t} | {CLAIM_STATE[k][1]} |' for c, t, k in CLAIMS])
    order = (['s%02d' % s['n'] for s in SCREENS] + ['lang-registers', 'lang-moods', 'lang-motion', 'lang-budgets', 'arch-map']
             + [d for d, _, _ in DECISIONS] + ['q%d' % r[0] for _, _, rows in QGROUPS for r in rows] + ['silent']
             + [p for p, _, _ in PHASE3] + ['ideas', 'ops', 'general'])
    assert sorted(order) == sorted(MARK_LABELS), 'marks table out of step with the page'
    a(['', '## Your marks', '',
       f'Put Keep, Rework or Add in the Mark column and anything else in the Note, then commit. Marks made on [the live page]({ARTIFACT_URL}) stay with that page.', '',
       '| ID | Item | Mark | Note |', '|---|---|---|---|'])
    a([f'| `{i}` | {MARK_LABELS[i]} |  |  |' for i in order])
    a(['', '---', '',
       'Sources: `docs/vision/HANDOFF.md`, `docs/vision/evidence/REPORT.md`, `docs/design-direction.md`, `CLAUDE.md`, `agent_docs/decisions.md` (M7) and the mission records under `ops/mission/`.',
       'This file and `index.html` are generated by `build.py` in this folder from one set of data; edit the data there and rerun it.', ''])
    return '\n'.join(L)

# ---------------------------------------------------------------- write
def standalone(fragment):
    cut = fragment.index('</style>') + len('</style>')
    return ('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
            '<style>body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>\n'
            + fragment[:cut] + '\n</head>\n<body>' + fragment[cut:] + '</body>\n</html>\n')

with open(os.path.join(HERE, 'index.html'), 'w', encoding='utf-8') as fh:
    fh.write(standalone(page))
with open(os.path.join(HERE, 'README.md'), 'w', encoding='utf-8') as fh:
    fh.write(readme())
if '--artifact' in sys.argv:
    with open(sys.argv[sys.argv.index('--artifact') + 1], 'w', encoding='utf-8') as fh:
        fh.write(page)
print('wrote index.html, README.md;', len(MARK_LABELS), 'marks')
