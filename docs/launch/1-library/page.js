/* The hang-up bag: one deck, seen from three places on this page.
   the table    the whole story, once the bag is off the rail
   the sheet    page one, big enough to read from
   the crayons  page five, under a feeling you pick
   Every place draws itself from the deck, so no two of them can disagree about what is playing. */
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const still = matchMedia("(prefers-reduced-motion: reduce)");
const upright = matchMedia("(max-width: 640px)"); // a phone: the book is bound along its top edge
const pages = STORY.pages;
const LAST = pages.length - 1;
const FEEL = 4; // the page the crayons play
const deck = new Deck();
let out = false; // is the bag off the rail?
let alone = null; // a page read on its own, from the sheet or a crayon; it stops where the page ends

/* ---------- bags that hang ---------- */
const bags = $$(".bag > *, .hang").map((el) => ({ el, a: 0, v: 0 }));
let swinging = 0;
function swing(now) {
  const dt = Math.max(0, Math.min(0.032, (now - swinging) / 1000)); // the frame clock can start behind
  let moving = false;
  for (const b of bags) {
    if (!b.a && !b.v) continue;
    b.v += (-42 * b.a - 2.6 * b.v) * dt;
    b.a += b.v * dt;
    if (Math.abs(b.a) < 0.03 && Math.abs(b.v) < 0.3) b.a = b.v = 0;
    else moving = true;
    b.el.style.setProperty("--a", b.a.toFixed(3));
  }
  swinging = moving ? now : 0;
  if (moving) requestAnimationFrame(swing);
}
function push(b, v) {
  if (still.matches || !b) return;
  b.v = Math.max(-46, Math.min(46, b.v + v));
  if (swinging) return;
  swinging = performance.now();
  requestAnimationFrame(swing);
}
const bagOf = (el) => bags.find((b) => b.el === el);
for (const b of bags) {
  b.el.addEventListener("pointermove", (e) => push(b, -(e.movementX || 0) * 0.55));
  b.el.addEventListener("focus", () => push(b, 14));
}

/* ---------- the book ---------- */
const wall = $(".wall");
wall.addEventListener("mousedown", (e) => e.detail > 1 && !e.target.closest("input") && e.preventDefault()); // the second half of a double press selects nothing
const set = $(".set");
const book = $(".book");
const leaf = $(".leaf");
const [leftPage, rightPage] = $$(":scope > .page", book);
const [leafFront, leafBack] = leaf.children;
const starBag = bagOf($(".bag--star > *"));
let shown = 0; // the page the book is open at
let turning = null;
let lit = -1; // the word being read
let leftOff = -1; // the word reached on the page before a turn

// longer sentences are set smaller: first number for a square page, second for a shallow one
const size = ({ length }) => (length < 120 ? "7.4cqw, 11cqh" : length < 125 ? "7.4cqw, 10.2cqh" : length < 130 ? "6.7cqw, 10cqh" : length < 160 ? "6.7cqw, 9.6cqh" : "5.9cqw, 8.9cqh");
const picture = (i) =>
  pages[i].art
    ? `<img src="${Deck.KIT}${pages[i].art}" alt="${pages[i].alt}">`
    : `<div class="pocket">
         <div class="pocket__card">
           <h2>Now you read it.</h2>
           <p>Page one, in your own voice.</p>
           <div class="pocket__do">
             <a class="key" href="#yours">Read page one</a>
             <button class="plain" type="button" data-again>Play it again</button>
           </div>
         </div>
         <div class="pocket__front"></div>
       </div>`;
const words = (i) =>
  `<p class="words" style="--size: min(${size(pages[i].text)})"><span>${Deck.words(pages[i])}</span></p>
   <p class="folio">Page ${i + 1} of ${pages.length}</p>`;

function put(face, html, i) {
  face.innerHTML = html;
  face.classList.toggle("page--end", i !== undefined && !pages[i].art);
}
function show(i) {
  shown = i;
  put(leftPage, picture(i));
  put(rightPage, words(i), i);
  Deck.light(rightPage, deck.word);
  book.style.setProperty("--read", i / LAST); // the read pages pile up on the left
}
/** Put a turning leaf down at once. */
function land() {
  if (!turning) return;
  turning.cancel();
  turning = null;
  leaf.hidden = true;
  book.classList.remove("shut");
  leafFront.classList.remove("page--cover");
}
/** Swing the leaf over the gutter. `over` is true when it goes from the words side to the picture side. */
function swingLeaf(over, options) {
  const axis = upright.matches ? "1, 0, 0" : "0, 1, 0";
  const start = `rotate3d(${axis}, 0deg)`;
  const gone = `rotate3d(${axis}, ${upright.matches ? 180 : -180}deg)`;
  leaf.hidden = false;
  const turn = (turning = leaf.animate({ transform: over ? [start, gone] : [gone, start] }, { fill: "both", ...options }));
  turn.onfinish = async () => {
    if (turning !== turn) return;
    book.classList.remove("shut");
    show(shown);
    // keep the leaf until the picture under it can be painted
    await $("img", leftPage)?.decode().catch(() => {});
    if (turning === turn) land();
  };
}
function turnTo(to) {
  const old = shown;
  if (to === old) return;
  land();
  if (!out || still.matches || !onScreen.has(wall)) return show(to);
  const on = to > old;
  shown = to;
  put(leafFront, words(on ? old : to), on ? old : to);
  if (on) Deck.light(leafFront, leftOff); // what was read stays lit on the leaf that carries it over
  put(leafBack, picture(on ? to : old));
  put(leftPage, picture(on ? old : to));
  put(rightPage, words(on ? to : old), on ? to : old);
  swingLeaf(on, { duration: 640, easing: "cubic-bezier(.45,.05,.3,1)" });
}

/* ---------- off the rail and onto the table ---------- */
function takeDown() {
  if (out) return;
  settle();
  const startOver = alone !== null || deck.page === LAST;
  alone = null;
  if (startOver) byHand(() => deck.go(0));
  read();
  out = true;
  scrollTo({ top: 0 });
  const cover = $("#star-cover").getBoundingClientRect();
  const tape = $("#star-tape").getBoundingClientRect();
  land();
  show(deck.page);
  wall.classList.add("is-out");
  wall.classList.remove("is-done");
  set.inert = false;
  $(".say").inert = $(".bags").inert = true;
  onScreen.add(go); // it is on its way up
  sync();
  go.focus({ preventScroll: true });
  $("#star-set").style.visibility = "hidden";
  if (still.matches) return void (starBag.el.style.visibility = "hidden");

  // the bag hops off its hook and drops behind the table
  starBag.el.animate(
    { transform: ["none", "translateY(-7%) rotate(-3deg)", "translateY(90%) rotate(4deg)"], offset: [0, 0.25, 1] },
    { duration: 620, easing: "ease-in" },
  ).onfinish = () => (starBag.el.style.visibility = "hidden");
  // the book leaves it, lands closed, opens
  const half = rightPage.getBoundingClientRect();
  const whole = book.getBoundingClientRect();
  const s = cover.width / half.width;
  const x = cover.left - whole.left - (half.left - whole.left) * s;
  const y = cover.top - whole.top - (half.top - whole.top) * s;
  leafFront.innerHTML = `<svg class="cover" viewBox="0 0 288 288" preserveAspectRatio="xMidYMin slice"><use href="#cover-star"/></svg>`;
  leafFront.classList.add("page--cover");
  put(leafBack, picture(deck.page));
  book.classList.add("shut");
  book.animate({ transform: [`translate(${x}px, ${y}px) scale(${s})`, "none"] }, { duration: 560, easing: "cubic-bezier(.3,.1,.2,1)" });
  swingLeaf(true, { duration: 620, delay: 330, easing: "cubic-bezier(.4,.05,.3,1)" });
  // the cassette goes into the player
  const well = $(".player__tape");
  const player = $(".player");
  player.style.transition = "none";
  player.style.transform = "none";
  const slot = well.getBoundingClientRect();
  player.style.transform = "";
  player.offsetWidth;
  player.style.transition = "";
  const fly = document.createElement("div");
  fly.className = "fly";
  fly.innerHTML = `<svg viewBox="0 0 300 191"><use href="#cassette-star"/></svg>`;
  Object.assign(fly.style, { left: `${slot.left}px`, top: `${slot.top + scrollY}px`, width: `${slot.width}px` });
  document.body.append(fly);
  player.classList.add("is-flying");
  const start = `translate(${tape.left - slot.left}px, ${tape.top - slot.top}px) scale(${tape.width / slot.width})`;
  fly.animate({ transform: [start, "none"] }, { duration: 640, easing: "cubic-bezier(.4,0,.2,1)" }).onfinish = () => {
    fly.remove();
    player.classList.remove("is-flying");
  };
}

function hangUp() {
  if (!out) return;
  settle();
  deck.pause(); // the tape stays where you stopped it
  out = false;
  wall.classList.remove("is-out");
  set.inert = true;
  $(".say").inert = $(".bags").inert = false;
  for (const drop of starBag.el.getAnimations()) drop.cancel(); // hung up again before it had landed
  starBag.el.style.visibility = $("#star-set").style.visibility = "";
  push(starBag, 40);
  $(".say [data-take]").focus({ preventScroll: true });
  scrollTo({ top: 0 });
  sync();
}

/** Start reading, here or at a page. While the voice is still loading, a second press only moves the tape. */
function read(page) {
  byHand(() => deck.play(page));
}
/* The page turns by itself after the chime. A Turn pressed at that moment means the turn that is already
   happening, so the first press within its length is taken as that one. A second press is a second turn,
   two quick presses at any other time are two turns, and Back always goes back. */
const A_TURN = 750;
let hands = false;
let turnedAt = -A_TURN;
function byHand(move) {
  hands = true;
  move();
  hands = false;
}
/** The table's own controls read the whole story, from wherever the tape is. */
function readOn(page) {
  alone = null;
  read(page);
}
function turnBy(n) {
  const to = deck.page + n;
  if (to < 0 || to > LAST) return;
  const late = n > 0 && performance.now() - turnedAt < A_TURN;
  turnedAt = -A_TURN;
  if (late) return;
  alone = null;
  byHand(() => deck.go(to));
}
/** Read one page out loud and stop there. */
function readAlone(page) {
  alone = page;
  read(page);
}

/* Taking the bag down, hanging it up and the Stop along the bottom put something else under the finger.
   The second half of a double press must not press that too. */
let settled = 0;
let pressed = null; // the last press
const settle = () => (settled = performance.now() + 500);
document.addEventListener("click", (e) => {
  const same = pressed && Math.hypot(e.clientX - pressed.clientX, e.clientY - pressed.clientY) < 30;
  pressed = e;
  if (!same || performance.now() > settled) return;
  e.preventDefault();
  e.stopPropagation();
}, true);

const go = $("#go");
const [back, turn] = $$("[data-turn]");
for (const b of $$("[data-take]")) b.addEventListener("click", takeDown);
$("#hangup").addEventListener("click", hangUp);
go.addEventListener("click", () => {
  if (deck.playing || deck.loading) deck.pause();
  else readOn(deck.page === LAST ? 0 : undefined); // the back cover plays from the front
});
back.addEventListener("click", () => turnBy(-1));
turn.addEventListener("click", () => turnBy(1));
for (const r of $$("[data-mix]")) r.addEventListener("input", () => deck.mix({ [r.dataset.mix]: Number(r.value) }));
book.addEventListener("click", (e) => {
  if (!e.target.closest("[data-again]")) return;
  go.focus({ preventScroll: true });
  readOn(0);
});
// the keys work while the table is in view, also when a click on the book has left nothing in focus
document.addEventListener("keydown", (e) => {
  if (e.repeat && e.key === "Enter" && e.target.closest("button, a")) return e.preventDefault(); // a key held down is one press
  if (!out || !onScreen.has(wall) || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target !== document.body && !set.contains(e.target)) return;
  if (e.target.matches("input") && e.key !== "Escape") return;
  if (e.key === "ArrowRight") e.repeat || turnBy(1);
  else if (e.key === "ArrowLeft") e.repeat || turnBy(-1);
  else if (e.key === "Escape") hangUp();
  else return;
  e.preventDefault();
});

/* ---------- what the deck says, the page shows ---------- */
const sheet = $("#sheet-words");
const feel = $("#feel-words");
sheet.innerHTML = Deck.words(pages[0]);
feel.innerHTML = Deck.words(pages[FEEL]);

const chip = $("#ministop");
const hear = $("#hear");
const undo = $("#undo");
const crayons = $(".crayons");
// the keys that stop what is being read, each in its own place
const stopHere = () =>
  (out && onScreen.has(go)) ||
  (deck.page === 0 && onScreen.has(hear)) ||
  (deck.page === FEEL && onScreen.has($(".crayon.is-mine")));
const onScreen = new Set([wall]);
const watch = new IntersectionObserver((seen) => {
  for (const e of seen) onScreen[e.isIntersecting ? "add" : "delete"](e.target);
  sync();
}, { threshold: 0.25 });
for (const el of [wall, go, hear, $("#record")]) watch.observe(el);
chip.addEventListener("click", () => {
  settle();
  if (take) endTake(false);
  else deck.pause();
});

function sync() {
  const on = deck.playing || deck.loading;
  if (!on) meter.style.setProperty("--loud", 0);
  document.body.classList.toggle("is-playing", on);
  $("span", go).textContent = on ? "Stop" : deck.page === LAST ? "Again" : "Play";
  back.setAttribute("aria-disabled", deck.page === 0);
  turn.setAttribute("aria-disabled", deck.page === LAST);
  hear.textContent = on && deck.page === 0 ? "Stop" : deck.yours[0] ? "Hear it back" : "Hear the computer";
  for (const c of $$(".crayon")) {
    const mine = c.dataset.mood === deck.moods[FEEL];
    c.classList.toggle("is-mine", mine);
    c.setAttribute("aria-pressed", mine && on && deck.page === FEEL);
  }
  // a story you can hear, or an open microphone, always shows a way to stop it
  chip.hidden = take ? onScreen.has(record) : !on || stopHere();
  chip.lastChild.textContent = take ? "Stop recording" : "Stop the story";
}
deck.on("state", () => {
  sync();
  if (take && deck.playing) {
    deck.pause();
    endTake(true);
  }
});
deck.on("page", ({ page }) => {
  if (!hands && deck.playing) turnedAt = performance.now();
  wall.classList.remove("is-done");
  if (alone !== null && page !== alone) {
    // that page is over; if you are watching at the table by now, the story simply goes on
    if (!out || !onScreen.has(wall)) {
      deck.pause();
      return byHand(() => deck.go(alone));
    }
    alone = null;
  }
  turnTo(page);
  sync();
});
deck.on("word", ({ page, word }) => {
  if (word < 0) leftOff = lit;
  lit = word;
  Deck.light(rightPage, word);
  Deck.light(sheet, page === 0 ? word : -1);
  Deck.light(feel, page === FEEL ? word : -1);
});
// the reels turn, the tape winds from left to right, the needle follows the voice
const reels = [$(".player__tape"), $(".yours__tape"), $("svg", chip)];
const meter = $(".player__meter");
deck.on("tick", () => {
  const f = deck.time / deck.total;
  for (const { style } of reels) {
    if (!still.matches) style.setProperty("--spin", (-deck.time * 140) % 360);
    style.setProperty("--left", (0.72 - 0.4 * f).toFixed(4));
    style.setProperty("--right", (0.32 + 0.4 * f).toFixed(4));
  }
  if (!still.matches) meter.style.setProperty("--loud", deck.level().toFixed(3));
});
deck.on("end", () => wall.classList.add("is-done"));

/* ---------- page one in your voice ---------- */
const record = $("#record");
const says = $("#take-says");
const bars = $(".bars");
bars.innerHTML = "<i></i>".repeat(48);
let take = null;
let asking = false;
let startedAt = 0;

const drawBars = (levels) => [...bars.children].forEach((bar, i) => bar.style.setProperty("--h", Math.max(0.05, levels?.[i] ?? 0).toFixed(3)));
/** Draw what the microphone hears, measured from the hum of the room up to the loudest moment of this take, so a quiet voice moves the line too. */
function listen() {
  let bars = Array(48).fill(0);
  let hum = take.level();
  let loudest = 0.1;
  let peak = 0; // the most since the last bar
  let last = 0;
  const step = (now) => {
    if (!take) return;
    const level = take.level();
    hum += (level - hum) * (level < hum ? 0.3 : 0.006);
    peak = Math.max(peak, level - hum * 1.6 - 0.006);
    loudest = Math.max(loudest, peak);
    if (now - last > 90) {
      drawBars((bars = [...bars.slice(1), (peak / loudest) ** 0.6]));
      peak = 0;
      last = now;
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function taping(on) {
  document.body.classList.toggle("is-taping", on);
  $("span", record).textContent = on ? "I have read it" : deck.yours[0] ? "Read it again" : "Record page one";
  undo.hidden = on || !deck.yours[0];
  sync();
}
async function startTake() {
  if (asking) return; // the browser is still showing its microphone question, or the last take is being kept
  asking = true;
  try {
    take = await deck.record(0);
  } catch {
    says.innerHTML = `No microphone here. Allow one and press again, or <a href="https://storysynchq.vercel.app/studio" target="_blank" rel="noopener">read it in the Creator</a>.`;
    return;
  } finally {
    asking = false;
  }
  startedAt = performance.now();
  byHand(() => deck.go(0)); // no word stays lit from the last time
  says.textContent = "Listening. Press the red key after the last word, and it plays back.";
  taping(true);
  listen();
}
/** Close the microphone, keep what was read, then play: the take itself, or whatever was pressed instead. */
async function endTake(movedOn) {
  const done = take;
  take = null;
  asking = true;
  const heard = await done.stop();
  asking = false;
  taping(false);
  says.textContent = heard
    ? "That is you. The book on the table has your page one in it now."
    : "That came out silent. Move a little closer and read it again.";
  if (!heard) drawBars();
  if (movedOn) deck.play();
  else if (heard) readAlone(0);
}
record.addEventListener("click", () => {
  if (!take) startTake();
  else if (performance.now() - startedAt > 500) endTake(false); // the second half of a double click is not an ending
});
hear.addEventListener("click", () => ((deck.playing || deck.loading) && deck.page === 0 ? deck.pause() : readAlone(0)));
undo.addEventListener("click", () => {
  if (deck.page === 0) deck.pause();
  deck.resetVoice(0);
  says.textContent = "The computer is back on page one.";
  taping(false);
  sync();
  record.focus();
});
deck.on("take", ({ yours }) => {
  drawBars(yours ? deck.peaks(0, 48) : null);
  $("#tape-name").textContent = yours ? "Page one, read by you" : "Your voice here";
  $(".scrap").firstChild.textContent = yours ? "Page one is in your voice now. " : "This one is read by a computer. ";
  $(".scrap a").textContent = yours ? "Read it again." : "Yours goes here.";
});

/* ---------- crayons: eight feelings ---------- */
const WAX = { Wonder: "#8f7ad6", Adventure: "#e8742c", Calm: "#4aa3c4", Joy: "#f8c63a", Hush: "#8dbb8a", Rain: "#4470b8", Suspense: "#8c3140", Melancholy: "#7d8f99" };
const heard = $(".heard");
const scribble = $(".heard__wax");
crayons.innerHTML = Object.keys(WAX)
  .map(
    (mood, i) => `<button class="crayon" type="button" data-mood="${mood}" style="--wax:${WAX[mood]};--r:${[-1.5, 1, -0.6, 1.8, -1.2, 0.8, -1.8, 1.2][i]}deg;--x:${[6, 0, 14, 4, 18, 2, 12, 0][i]}px">
      <svg viewBox="0 0 280 48" aria-hidden="true"><use href="#crayon"/></svg><span>${mood}<i>Stop</i></span></button>`,
  )
  .join("");
for (const c of crayons.children) watch.observe(c);
crayons.addEventListener("click", (e) => {
  const mood = e.target.closest(".crayon")?.dataset.mood;
  if (!mood) return;
  const here = (deck.playing || deck.loading) && deck.page === FEEL;
  if (here && deck.moods[FEEL] === mood) return deck.pause();
  if (deck.moods[FEEL] !== mood) scribbleIn(mood);
  deck.setMood(mood, FEEL);
  if (here) sync();
  else readAlone(FEEL);
});
function scribbleIn(mood) {
  heard.style.setProperty("--wax", WAX[mood]);
  $("#feel-name").textContent = mood;
  if (!still.matches) scribble.animate({ transform: ["scaleX(0)", "none"] }, { duration: 620, easing: "cubic-bezier(.3,.1,.3,1)" });
}

/* ---------- the real file ---------- */
const weight = (n) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
$("#unpack").addEventListener("click", async (e) => {
  const key = e.currentTarget;
  const says = $("#contents");
  if (key.disabled) return;
  key.disabled = true;
  says.textContent = "Packing the story and opening it again.";
  try {
    const bytes = await Tape.build();
    const { manifest, assets } = Tape.open(bytes);
    const report = Tape.report(manifest, assets);
    const wrong = report.filter((line) => line.level === "FAIL").length;
    const notes = report.filter((line) => line.level === "WARN").map((line) => line.text);
    const nobody = notes.every((text) => text.includes("voiceConsent is empty")); // true for the demo, which a computer reads
    const weigh = (ending) => [...assets].filter(([path]) => path.endsWith(ending)).reduce((n, [, data]) => n + data.length, 0);
    const parts = { slip: new Blob([JSON.stringify(manifest, null, 2)]).size, book: weigh(".jpg"), tape: weigh(".m4a"), bag: bytes.length };
    for (const cell of $$("[data-weight]")) cell.textContent = weight(parts[cell.dataset.weight]);
    const checked = "Packed, opened and checked just now, in this browser, by the same code the app uses.";
    if (wrong) says.textContent = `The app's checker found ${wrong} ${wrong > 1 ? "problems" : "problem"}.`;
    else if (!notes.length) says.textContent = `${checked} Everything is there.`;
    else if (nobody) says.textContent = `${checked} Everything is there. The checker left one note: no person has said yes to their voice being used. That is right for this story, because a computer read it.`;
    else says.textContent = `${checked} Everything is there. The checker left a note: ${notes.join("; ")}.`;
  } catch {
    says.textContent = "This browser could not unpack it here. The format page shows the same thing drawn out.";
  }
  key.disabled = false;
});

/* ---------- your name on the empty bag ---------- */
const who = $("#who");
const hang = $(".hang");
const mine = $("#mine");
/** Longer names are written smaller, then over two lines, and over three where the bag is narrow. */
function fitName() {
  who.style.height = who.style.minHeight = "0";
  who.style.setProperty("--fit", 1);
  const full = parseFloat(getComputedStyle(who).fontSize);
  const fits = (size, lines) => {
    who.style.setProperty("--fit", size / full);
    return who.scrollWidth <= who.clientWidth && who.scrollHeight <= size * 1.15 * lines + 14; // 12 of it is padding
  };
  // lines, and the smallest letters allowed before the next line is; one very long word is broken last of all
  const tries = [[1, full * 0.72], [2, 16], [3, 11], [3, 11, "anywhere"]];
  fitting: for (const [lines, least, wrap = ""] of tries) {
    who.style.overflowWrap = wrap;
    for (let size = lines < 3 ? full : full * 0.72; size >= least; size--) if (fits(size, lines)) break fitting;
  }
  who.style.minHeight = "";
  who.style.height = `${who.scrollHeight + 3}px`; // and the line it stands on
}
/** Break a name near its middle, at a space. */
function halves(name) {
  const gaps = [...name.matchAll(/ /g)].map((m) => m.index);
  if (name.length < 22 || !gaps.length) return [name];
  const at = gaps.reduce((a, b) => (Math.abs(b - name.length / 2) < Math.abs(a - name.length / 2) ? b : a));
  return [name.slice(0, at), name.slice(at + 1)];
}
who.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  e.preventDefault(); // a name is not a letter: Enter puts the pen down
  who.blur();
});
who.addEventListener("input", () => {
  if (/\s*\n\s*/.test(who.value)) who.value = who.value.replace(/\s*\n\s*/g, " ");
  const name = who.value.trim().replace(/\s+/g, " ");
  const bag = bagOf(hang);
  push(bag, bag.v > 0 ? 5 : -5);
  fitName();
  hang.classList.toggle("is-named", !!name);
  if (!name) return; // keep the old label while the tape leaves
  const lines = halves(name);
  mine.replaceChildren(...lines.map((line, i) => {
    const span = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
    span.setAttribute("x", 149);
    span.setAttribute("y", lines.length > 1 ? 36 + 14 * i : 46);
    span.textContent = line;
    return span;
  }));
  const most = lines.length > 1 ? 15 : 26;
  mine.style.fontSize = `${most}px`;
  const wide = Math.max(...[...mine.children].map((span) => span.getComputedTextLength()));
  mine.style.fontSize = `${Math.min(most, (most * 196) / wide)}px`;
});
addEventListener("resize", () => who.value && fitName());

/* ---------- ways out of this page, and further into it ---------- */
// a bag nobody has made yet shows how that very story gets made
const making = $("#make-for");
$(".bags").addEventListener("click", (e) => {
  const bag = e.target.closest("[data-story]");
  if (!bag) return;
  const title = document.createElement("b");
  title.textContent = bag.dataset.story;
  making.replaceChildren("Here is how to make ", title);
  making.hidden = false;
  $("#gift-cover").setAttribute("href", bag.dataset.cover);
});
// inside the hub's frame the hub has the menu, so its other pages are asked for instead of loaded here
if (parent !== window)
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="../"]');
    if (!link || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    parent.postMessage({ open: link.getAttribute("href").slice(3) }, "*");
    setTimeout(() => (location.href = link.href), 1200); // some other frame, where nobody answers
  });

sync();
