/* House lights: one story, five depths, one dial.
 *
 * There is a single Deck (the player in ../kit). A View shows it at any of five depths, and the page
 * holds three Views: the stage, the tablet and the desk screen. Whatever changes the story calls
 * told(), and every View redraws from the deck, so the three can never disagree.
 */
(() => {
  "use strict";
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const html = (s) => Object.assign(document.createElement("template"), { innerHTML: s }).content.firstElementChild;
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const EASE = "cubic-bezier(.3,.7,.15,1)";
  const LEAD = 0.35; // the deck's breath before a page's voice

  const DEPTHS = [
    ["Listen", "anyone"], ["Tell", "a child with a grown-up"], ["Arrange", "a parent or teacher"],
    ["Direct", "an author or producer"], ["Build", "a developer"],
  ];
  const MOODS = {
    Wonder: "#7a5fb0", Adventure: "#1b7a6d", Calm: "#b25a12", Joy: "#946600",
    Hush: "#4f6c93", Rain: "#2b76ab", Suspense: "#4a2c57", Melancholy: "#a0546c",
  };

  /* ---------------- light ---------------- */

  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  // Level 0 is the house gone dark while the story plays; 1 to 5 are the stops on the dial. The levels
  // between them are chosen too, so the light comes up like a morning and never goes through brown.
  const LEVELS = [0, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5];
  const FIELDS = {
    wall: ["#1b1029", "#2a1b3d", "#512a50", "#74425b", "#c96f68", "#f3c98b", "#fae2ba", "#f5f1ec", "#ffffff"],
    floor: ["#140b1f", "#1f122f", "#3d1d3d", "#583049", "#a8525a", "#e5b06a", "#efcd9c", "#e6dfd8", "#f1eef4"],
    pool: ["#3b2953", "#4b3566", "#6e4368", "#955b6c", "#dd9084", "#f9dda9", "#fdeed4", "#ffffff", "#ffffff"],
    spill: ["#2f1f45", "#45305f", "#613a5c", "#845062", "#a8525a", "#e5b06a", "#efcd9c", "#e6dfd8", "#f1eef4"], // the same light, on the floor
    room: ["#2a1b3b", "#3b2853", "#643a5e", "#8a5468", "#d88a79", "#ecbb76", "#f2d3a4", "#e2d3c3", "#e6e1ec"],
  };
  const LIT = [0.45, 0.6, 0.72, 0.84, 0.9, 1, 1, 1, 1];
  // Buttons and highlights do not fade from one level to the next: they change once, halfway to morning.
  const NIGHT = { ink: rgb("#fbf3e6"), key: "#f6c85f", "key-edge": "#c18f2c", "key-ink": "#2a1b3d", mark: "#f6c85f", "mark-ink": "#2a1b3d" };
  const DAY = { ink: rgb("#2a1b3d"), key: "#2a1b3d", "key-edge": "#120a1c", "key-ink": "#f6c85f", mark: "#a92f4a", "mark-ink": "#ffffff" };

  const linear = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const gamma = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
  /** To and from OKLab, where halfway between two colours looks halfway. */
  const toLab = (c) => {
    const [r, g, b] = c.map(linear);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  };
  const fromLab = ([L, a, b]) => {
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
      .map((v) => gamma(Math.max(0, Math.min(1, v))));
  };
  for (const k in FIELDS) FIELDS[k] = FIELDS[k].map((h) => toLab(rgb(h)));

  const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const lum = (c) => {
    const [r, g, b] = c.map(linear);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  /** The colour itself, or the same colour pushed towards black or white until it can be read. */
  const legible = (c, bg, need = 4.57) => {
    const end = lum(bg) > 0.179 ? [0, 0, 0] : [255, 255, 255];
    let x = c;
    for (let t = 0.1; contrast(x, bg) < need && t < 1.05; t += 0.1) x = blend(c, end, Math.min(1, t));
    return x;
  };
  const css = (c) => `rgb(${c.map(Math.round).join(" ")})`;

  /** Set an element's light, 0 to 5, anywhere in between. */
  const paint = (el, light) => {
    let i = 0;
    while (i < LEVELS.length - 2 && light > LEVELS[i + 1]) i++;
    const t = (light - LEVELS[i]) / (LEVELS[i + 1] - LEVELS[i]);
    const c = {};
    for (const k in FIELDS) c[k] = fromLab(blend(FIELDS[k][i], FIELDS[k][i + 1], t));
    const ink = (bg) => (lum(bg) > 0.179 ? DAY : NIGHT).ink;
    const vars = {
      ink: legible(ink(c.wall), c.wall), soft: legible(blend(ink(c.wall), c.wall, 0.24), c.wall),
      "pool-ink": legible(ink(c.pool), c.pool),
      "floor-ink": legible(ink(c.floor), c.spill), "floor-soft": legible(blend(ink(c.floor), c.floor, 0.24), c.spill),
      mood: legible(rgb(MOODS[deck.moods[deck.page]]), c.wall, 3.2),
      ...c,
    };
    for (const k in vars) el.style.setProperty("--" + k, css(vars[k]));
    const { ink: _, ...accents } = light < 2.5 ? NIGHT : DAY;
    for (const k in accents) el.style.setProperty("--" + k, accents[k]);
    el.style.setProperty("--lit", (LIT[i] + (LIT[i + 1] - LIT[i]) * t).toFixed(3));
  };

  /** Ease a number from a to b. Returns a function that stops it. */
  const glide = (a, b, ms, set) => {
    if (still.matches || a === b) return set(b), () => {};
    const t0 = performance.now();
    let id;
    const step = (now) => {
      const p = Math.min(1, Math.max(0, (now - t0) / ms));
      set(a + (b - a) * (1 - (1 - p) ** 3));
      if (p < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  };

  const DOINGS = ["pointerdown", "touchstart", "keydown", "wheel", "scroll"];
  /** Call fn at the next thing the person does. Returns a function that calls it off. */
  const onceTouched = (fn) => {
    const off = () => DOINGS.forEach((type) => removeEventListener(type, touched, true));
    const touched = () => (off(), fn());
    DOINGS.forEach((type) => addEventListener(type, touched, { capture: true, passive: true }));
    return off;
  };

  /* ---------------- the story ---------------- */

  const HOUSE = window.STORY.pages;
  const deck = new Deck({ ...window.STORY, pages: [...HOUSE] });
  const pages = deck.story.pages;
  const last = pages.length - 1;

  // Fetch and decode the voices before the first press: play starts at once, and Direct can draw them.
  deck._ready = (async () => {
    if (document.readyState !== "complete") await new Promise((ok) => addEventListener("load", ok, { once: true }));
    await Deck.loadScript(Deck.KIT + "voice.js");
    const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
    const open = (b64) => ctx.decodeAudioData(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer);
    deck._buffers = await Promise.all(window.STORY_VOICE.map(open));
    deck._houseBuffers = [...deck._buffers];
    views.forEach((v) => v.drawVoices());
  })().catch(() => (deck._ready = null)); // the deck then loads them itself on play

  const src = (path) => Deck.KIT + path;
  const picture = (p, small) =>
    p.art
      ? `<img class="p${p.id}" src="${src(small ? p.thumb : p.art)}" alt="${small ? "" : esc(p.alt)}" width="${small ? 400 : 1024}" height="${small ? 400 : 1024}" draggable="false">`
      : `<svg${small ? ' aria-hidden="true"' : ' role="img" aria-label="One small star alone in the night, and the words The End"'}><use href="#finis"/></svg>`;
  const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  const secs = (t) => `${t.toFixed(1)}\u00a0s`; // a number never parts from its unit
  const nth = (i) => `Page\u00a0${i + 1}`;

  const current = (el, on) => (on ? el.setAttribute("aria-current", "page") : el.removeAttribute("aria-current"));

  /** Something about the story changed. */
  const told = (what, page, slip) => {
    views.forEach((v) => v.changed(what, page));
    if (slip) pass(slip);
  };
  const setMood = (mood, page) => {
    deck.setMood(mood, page);
    told("mood", page, `${nth(page)} now feels like ${mood}.`);
  };
  const setPause = (s, page) => {
    deck.setPause(Math.round(s * 10) / 10, page);
    told("pause", page, `${nth(page)} now waits ${secs(deck.pauses[page])} before the chime.`);
  };
  /** Move a page to a new place. The page that is playing keeps playing. */
  const move = async (from, to) => {
    if (from === to || to < 0 || to > last) return;
    await endTake(true); // it belongs to a page by its number
    await deck._ready;
    const playing = pages[deck.page];
    for (const list of [pages, deck._house, deck.yours, deck.pauses, deck.moods, deck._buffers, deck._houseBuffers])
      list?.splice(to, 0, ...list.splice(from, 1));
    deck.page = pages.indexOf(playing);
    told("order", to, `${nth(from)} is now page\u00a0${to + 1}.`);
  };
  /** Nothing else happens to the story under an open microphone: whatever was pressed, the take ends first. */
  const endTake = (quiet) => views.find((v) => v.take)?.finish(quiet);
  const press = () => endTake() || deck.toggle();

  /** Which word is spoken t seconds into a page. */
  const wordAt = (page, t) => {
    const { words, voice } = pages[page];
    return t > LEAD + voice + 0.25 ? words.length : t < LEAD ? -1 : words.findLastIndex(([start]) => start <= t - LEAD);
  };

  /** The story as its real manifest: the one in the packed file, word for word, plus whatever has been changed on this page. */
  const manifest = () => {
    const you = deck.yours.some(Boolean);
    const { title, author, narrator } = window.STORY;
    const m = {
      version: "2.0",
      metadata: {
        title, author, narrator: you ? `${narrator}, and you` : narrator, genre: "children", ageRange: "3-8", language: "en",
        description: "A tiny star discovers her purpose by sharing her light with the world.",
      },
      settings: { autoPlay: true, pageTransition: "turn", readAlongHighlight: true, pageTurnSound: true },
      pages: pages.map((p, i) => ({
        id: p.id,
        layout: p.art ? "illustration-top" : "text-only",
        text: { content: p.text, ...(deck.yours[i] && { voice: "you" }), audioUrl: `assets/narration-${p.id}.m4a`, audioCodec: "aac", wordHighlight: true },
        music: deck.moods[i],
        timing: { autoPause: `${deck.pauses[i]}s` },
        ...(p.art && { illustration: { url: `assets/page-${p.id}.jpg`, alt: p.alt } }),
      })),
      signature: { ownership: "© 2026 Island Development Crew", rights: "house demo tape; synthetic voice, no person recorded" },
    };
    if (you) delete m.signature.rights, m.signature.voiceConsent = []; // only the app may fill this in, after it has asked
    return m;
  };
  const jsonLines = (value) => JSON.stringify(value, null, 2).split("\n");
  const houseLines = new Map(manifest().pages.map((p) => [p.id, jsonLines(p)]));

  // the real file, packed once by the app's own code the first time anyone opens Build
  let packed;
  const pack = () => (packed ||= Tape.build().then((bytes) => ({ size: bytes.length, assets: Tape.open(bytes).assets })));

  /* ---------------- the dial ---------------- */

  class Dial {
    /** onTurn(position, held): position runs 1 to 5, in between while it is dragged. */
    constructor(root, depth, onTurn) {
      Object.assign(this, { root, onTurn, at: depth, depth });
      this.knob = $(".knob", root);
      this.stops = $$(".stops button", root);
      this.stops.forEach((b, i) => (b.onclick = () => this.turn(i + 1)));
      this.knob.onkeydown = (e) => {
        const to = { ArrowRight: this.depth + 1, ArrowUp: this.depth + 1, ArrowLeft: this.depth - 1, ArrowDown: this.depth - 1, Home: 1, End: 5 }[e.key];
        if (!to) return;
        e.preventDefault();
        this.turn(to);
      };
      const groove = $(".groove", root);
      const where = (x) => {
        const r = groove.getBoundingClientRect();
        return Math.max(1, Math.min(5, ((x - r.x) / r.width) * 5 + 0.5));
      };
      let grab = null;
      groove.onpointerdown = (e) => {
        if (e.button) return;
        this.stop?.();
        const onKnob = e.target === this.knob;
        grab = { x: e.clientX, off: onKnob ? where(e.clientX) - this.at : 0, slid: false, tap: !onKnob && e.pointerType === "touch" };
        groove.setPointerCapture(e.pointerId);
        if (!onKnob && !grab.tap) this.turn(Math.round(where(e.clientX))); // the knob comes to the press
      };
      groove.onpointermove = (e) => {
        if (!grab || (!grab.slid && Math.abs(e.clientX - grab.x) < 4)) return; // a press that trembles is still a press
        grab.slid = true;
        this.stop?.();
        this.move(Math.max(1, Math.min(5, where(e.clientX) - grab.off)), true);
      };
      groove.onpointerup = groove.onpointercancel = (e) => {
        if (!grab) return;
        const { x, slid, tap } = grab;
        grab = null;
        const swiped = e.type === "pointercancel"; // a thumb on the strip was scrolling the page, not turning the dial
        this.turn(slid ? Math.round(this.at) : tap && !swiped ? Math.round(where(x)) : this.depth);
        if (!swiped) this.knob.focus({ preventScroll: true });
      };
      this.label();
    }
    turn(depth) {
      depth = Math.max(1, Math.min(5, depth));
      this.stop?.();
      this.name(depth);
      this.stop = glide(this.at, depth, 420, (at) => this.move(at, false));
    }
    /** Lean towards the next stop and settle back, once. Anything the person does sends the knob home. */
    nod() {
      if (still.matches || this.depth > 1) return;
      this.stop?.();
      const rest = glide(0, 1, 1700, (t) => this.move(1 + 0.42 * Math.sin(Math.PI * t), false));
      const off = onceTouched(() => this.turn(1));
      this.stop = () => (rest(), off());
    }
    move(at, held) {
      this.at = at;
      $(".run", this.root).style.setProperty("--at", at - 1);
      if (held) this.name(Math.round(at));
      this.onTurn(at, held);
    }
    name(depth) {
      if (depth === this.depth) return;
      this.depth = depth;
      this.label();
    }
    label() {
      const [name, who] = DEPTHS[this.depth - 1];
      this.knob.setAttribute("aria-valuenow", this.depth);
      this.knob.setAttribute("aria-valuetext", `${name}, for ${who}`);
      this.stops.forEach((b, i) => b.setAttribute("aria-pressed", i + 1 === this.depth));
      $(".run", this.root).style.setProperty("--at", this.at - 1);
    }
  }

  /* ---------------- one view of the story ---------------- */

  class View {
    /** lit: [[element, a light of its own, or 0 to follow the dial], …] */
    constructor(root, dial, depth, lit) {
      Object.assign(this, { root, lit, depth: 1, dark: 0, hush: 0 });
      this.set = root.closest("[data-depth]");
      this.rooms = $$("[data-room]", root);
      this.page = $(".page", root);
      this.play = $(".play", root);
      this.s = 10; // timeline scale, pixels per second
      this.fill();
      this.wire();
      this.dial = new Dial(dial, depth, (at) => {
        this.show(this.dial.depth);
        this.shine();
      });
      this.show(depth, false);
      this.shine();
      new ResizeObserver(() => this.fit()).observe($(".reel", root));
    }

    /* ---- light ---- */
    /** The light follows the dial, except that at Listen the house goes dark while the story plays,
        and at Tell the room dims round whoever is reading. */
    shine() {
      const { at } = this.dial;
      const night = this.dark * Math.max(0, 2 - at);
      for (const [el, own] of this.lit) paint(el, own ? own - night : at - night - this.hush * 0.7);
    }
    dim() {
      this.undim?.();
      this.undim = glide(this.dark, +deck.playing, 700, (dark) => {
        this.dark = dark;
        if (this.dial.at < 2) this.shine();
      });
    }

    /* ---- depth ---- */
    room(depth = this.depth) {
      return this.rooms[depth - 1];
    }
    pageSlot() {
      return $(".cur [data-slot=page]", this.room()) || $("[data-slot=page]", this.room());
    }
    show(depth, travel = true) {
      if (depth === this.depth && travel) return;
      if (this.take) this.finish();
      const from = [this.page, this.play].map((el) => el.getBoundingClientRect());
      this.depth = depth;
      this.rooms.forEach((r, i) => r.classList.toggle("on", i + 1 === depth));
      this.set.dataset.depth = depth;
      this.mood();
      if (depth === 4) this.fit(), this.follow(true);
      if (depth === 5) this.json(), this.tree();
      this.place(this.page, this.pageSlot(), travel && from[0]);
      this.place(this.play, $("[data-slot=play]", this.room()), travel && from[1]);
      if (depth === 3 && travel && !still.matches) {
        // the card is an empty one until the page lands on it, so its paper comes in with the rest of the wall
        const late = { duration: 340, delay: 140, fill: "backwards" };
        const li = $(".wall .cur", this.root);
        $(".card", li).animate([{ backgroundColor: "transparent", outlineColor: "transparent", boxShadow: "none" }, {}], late);
        for (const el of $$(".cap, .pin", li)) el.animate([{ opacity: 0 }, {}], late);
      }
    }
    /** Put an element in a new slot and let it travel there from where it was on screen. */
    place(el, slot, from) {
      const focused = document.activeElement === el;
      if (el.parentNode !== slot) slot.append(el);
      if (focused) el.focus({ preventScroll: true });
      el.getAnimations().forEach((a) => a.cancel());
      if (!from || !from.width || still.matches) return;
      const to = el.getBoundingClientRect();
      if (!to.width) return;
      const mid = (r) => [r.x + r.width / 2, r.y + r.height / 2];
      const [[x0, y0], [x1, y1]] = [mid(from), mid(to)];
      el.animate([{ transform: `translate(${x0 - x1}px, ${y0 - y1}px) scale(${from.width / to.width})` }, { transform: "none" }], { duration: 640, easing: EASE });
    }

    /* ---- drawing from the deck ---- */
    fill() {
      $(".wall", this.root).replaceChildren(
        ...pages.map((p) => {
          const li = html(`<li class="part"><span class="pin"></span><button class="card" type="button"><span class="thumb">${picture(p, true)}</span><span class="slot" data-slot="page"></span><span class="cap"><b></b><span></span><svg aria-hidden="true"><use/></svg></span></button></li>`);
          li.page = p;
          return li;
        }),
      );
      $(".moods", this.root).replaceChildren(
        ...Object.entries(MOODS).map(([name, colour]) => {
          const b = html(`<button type="button" data-mood="${name}"><svg style="color:${colour}" aria-hidden="true"><use href="#m-${name}"/></svg>${name}</button>`);
          b.onclick = () => setMood(name, deck.page);
          return b;
        }),
      );
      $(".dots", this.root).replaceChildren(
        ...pages.map((p, i) => {
          const b = html(`<button type="button" aria-label="Page ${i + 1}"><i></i></button>`);
          b.onclick = () => deck.go(i);
          return b;
        }),
      );
      const names = Object.keys(MOODS).map((m) => `<option>${m}</option>`).join("");
      const tape = $(".tape", this.root);
      this.clips = new Map(
        pages.map((p) => {
          const clip = html(`<div class="clip">
            <div class="t-pic"${p.art ? ` style="background-image: url(${src(p.thumb)})${p.id === 7 ? "; background-size: auto 115%" : ""}"` : ""}>${picture(p, true)}</div>
            <div class="t-words" aria-hidden="true"></div>
            <div class="t-voice"><svg preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor"/></svg><i class="gap"></i><b class="grip" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="6"></b></div>
            <div class="t-mel"><svg preserveAspectRatio="none" aria-hidden="true"><path/></svg><select>${names}</select><svg class="feel" aria-hidden="true"><use/></svg></div>
            <div class="t-chime"><span></span><svg aria-hidden="true"><use href="#i-bell"/></svg></div>
          </div>`);
          clip.page = p;
          this.wireClip(clip);
          return [p, clip];
        }),
      );
      tape.prepend(...this.clips.values());
      this.changed("all");
    }

    /** Redraw what a change touches: mood, pause, mix, take, order or all. */
    changed(what, page) {
      const whole = what === "order" || what === "all";
      if (what === "mix" || whole) this.mix();
      if (what === "mix") return;
      if (whole) this.order();
      $$(".dots button", this.root).forEach((b, i) => b.classList.toggle("yours", deck.yours[i]));
      this.fit();
      pages.forEach((_, i) => (whole || i === page) && this.clip(i));
      if (this.depth === 5) this.json(), this.tree();
      if (what === "pause") this.tick();
      else this.turned();
    }

    order() {
      const wall = $(".wall", this.root);
      const cards = new Map([...wall.children].map((li) => [li.page, li]));
      const was = new Map([...cards.values()].map((li) => [li, li.getBoundingClientRect()]));
      const focused = document.activeElement;
      pages.forEach((p) => wall.append(cards.get(p)));
      pages.forEach((p) => $(".needle", this.root).before(this.clips.get(p)));
      if (wall.contains(focused)) focused.focus({ preventScroll: true });
      if (this.depth === 3 && !still.matches)
        for (const [li, a] of was) {
          if (li.classList.contains("held")) continue;
          const b = li.getBoundingClientRect();
          if (a.x !== b.x || a.y !== b.y)
            li.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px)` }, { transform: "none" }], { duration: 340, easing: EASE });
        }
    }

    /** Everything that depends on which page is up. */
    turned(prev) {
      const p = pages[deck.page];
      const long = p.text.length;
      for (const el of $$("[data-words]", this.root)) {
        el.innerHTML = Deck.words(p);
        el.scrollTop = 0;
        el.style.setProperty("--k", Math.max(0.72, Math.min(1.5, Math.sqrt(118 / long))).toFixed(2));
      }
      [...$(".wall", this.root).children].forEach((li, i) => {
        const name = deck.moods[i];
        li.classList.toggle("cur", i === deck.page);
        $("b", li).textContent = i + 1;
        $(".cap span", li).textContent = name;
        $("use:last-of-type", $(".cap", li)).setAttribute("href", "#m-" + name);
        $(".cap svg", li).style.color = MOODS[name];
        const card = $(".card", li);
        card.setAttribute("aria-label", `Page ${i + 1}, ${name}. ${li.page.text}`);
        current(card, i === deck.page);
      });
      for (const [q, clip] of this.clips) clip.classList.toggle("cur", q === p);
      $$(".dots button", this.root).forEach((b, i) => current(b, i === deck.page));
      $(".tray-title", this.root).textContent = `${nth(deck.page)} feels like`;
      $("[data-shift='-1']", this.root).disabled = deck.page === 0;
      $("[data-shift='1']", this.root).disabled = deck.page === last;
      this.leaf(p, prev);
      if (this.depth === 3) this.place(this.page, this.pageSlot());
      this.mood();
      this.takes();
      this.say(deck.word);
      this.tick();
      if (this.depth === 4 && !this.pulling && !this.scrubbing) this.follow();
      if (this.depth === 5) this.mark();
    }

    /** Show a page's picture; when the story moves on by one, turn the leaf. */
    leaf(p, prev) {
      if (this.leafed === p) return;
      this.leafed = p;
      const old = $(".leaf:last-child", this.page);
      const next = html(`<span class="leaf">${picture(p)}</span>`);
      $$(".leaf", this.page).forEach((l) => l !== old && l.remove());
      const step = prev === undefined ? 0 : deck.page - prev;
      if (Math.abs(step) !== 1 || this.depth === 3 || still.matches) return void old.replaceWith(next);
      const shut = "rotateY(-105deg)";
      if (step > 0) {
        old.before(next);
        old.animate([{ transform: "none" }, { transform: shut }], { duration: 560, easing: "cubic-bezier(.5,.05,.4,1)", fill: "forwards" }).onfinish = () => old.remove();
      } else {
        old.after(next);
        next.animate([{ transform: shut }, { transform: "none" }], { duration: 560, easing: EASE }).onfinish = () => old.remove();
      }
    }

    mood() {
      const name = deck.moods[deck.page];
      $$(".moods button", this.root).forEach((b) => b.setAttribute("aria-pressed", b.dataset.mood === name));
      if (this.dial) this.shine();
    }

    /** Words light up; the same words are blocks on the timeline. */
    say(word) {
      for (const el of $$("[data-words]", this.root)) {
        Deck.light(el, word);
        const now = el.scrollHeight > el.clientHeight + 6 && $(".now", el);
        if (now) el.scrollTo({ top: now.offsetTop - (el.clientHeight - now.offsetHeight) / 2, behavior: still.matches ? "auto" : "smooth" });
      }
      this.spoken?.classList.remove("now");
      this.spoken = word < 0 ? null : $(".t-words", this.clips.get(pages[deck.page])).children[word];
      this.spoken?.classList.add("now");
    }

    tick() {
      const [t, len, i] = [deck.pos, deck.length(), deck.page];
      const spoken = LEAD + pages[i].voice;
      const ring = $(".ring", this.play);
      $(".done", ring).style.strokeDasharray = `${(Math.min(1, t / len) * 100).toFixed(2)} 100`;
      $(".rest", ring).style.strokeDasharray = `0 ${((spoken / len) * 100).toFixed(2)} ${((deck.pauses[i] / len) * 100).toFixed(2)} 100`;
      if (this.depth !== 4) return;
      $("[data-time]", this.root).textContent = clock(deck.time);
      $("[data-total]", this.root).textContent = `of ${clock(deck.total)}, page\u00a0${i + 1}`;
      $(".needle", this.root).style.transform = `translateX(${(deck.time * this.s).toFixed(1)}px)`;
      if (deck.playing) this.follow();
    }

    state() {
      const on = deck.playing || deck.loading;
      this.play.classList.toggle("playing", on);
      this.play.setAttribute("aria-label", on ? "Pause the story" : "Play the story");
      this.dim();
    }

    /* ---- Tell ---- */
    takes(message) {
      const mine = deck.yours[deck.page];
      $(".undo", this.root).hidden = !mine;
      const line = message || (mine ? "That is your voice, with the melody under it." : "Read this page aloud. Your voice takes the computer's place.");
      const told = $(".told", this.root);
      if (told.textContent !== line) told.innerHTML = line; // a live region: say each thing once
    }
    async record() {
      if (this.take) return this.finish();
      if (asking) return;
      await endTake(true);
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return this.deaf();
      const [playing, time, page] = [deck.playing, deck.time, deck.page];
      asking = true;
      let take;
      try {
        take = await deck.record(page);
      } catch (e) {
        if (playing) deck.seek(time), deck.play(); // no microphone: the story goes on where it was
        return this.deaf(e);
      } finally {
        asking = false;
      }
      if (this.depth !== 2) return void take.stop(); // the dial was turned while the browser was asking
      this.take = Object.assign(take, { page });
      deck.go(page); // from the top of the page, with no word lit
      this.mic(true);
      this.takes("Listening. Press again when you are done.");
      const [swell, timer, t0] = [$(".swell", this.root), $(".secs", this.root), performance.now()];
      let size = 0;
      const breathe = () => {
        if (!this.take) return;
        size = Math.max(this.take.level(), size * 0.88); // up with the voice, down more slowly
        if (!still.matches) swell.style.setProperty("--size", size.toFixed(3));
        timer.textContent = clock((performance.now() - t0) / 1000);
        requestAnimationFrame(breathe);
      };
      breathe();
    }
    /** End the take and, unless it ends for something else, play it back at once. After that page's chime the story waits on the next one. */
    async finish(quiet) {
      const { take } = this;
      this.take = null;
      this.mic(false);
      if (!(await take.stop())) return this.takes("That came through silent, so the first voice stayed. Try once more, a little closer.");
      told("take", take.page, `${nth(take.page)} has a new voice.`);
      if (quiet || this.depth !== 2) return;
      deck.go(take.page);
      echo = { page: take.page, view: this, heard: false };
      deck.play();
    }
    deaf(e) {
      const why = e?.name === "NotAllowedError" ? "The microphone is switched off for this page." : "This page cannot reach a microphone.";
      this.takes(`${why} You can record in the <a href="https://storysynchq.vercel.app/studio" target="_blank" rel="noopener">Creator</a>.`);
    }
    mic(on) {
      this.set.classList.toggle("taping", on);
      $(".rec use", this.root).setAttribute("href", on ? "#i-stop" : "#i-mic");
      $(".rec .sr", this.root).textContent = on ? "Stop, I am done reading" : "Read this page aloud";
      $(".secs", this.root).textContent = "";
      $(".swell", this.root).style.setProperty("--size", 0);
      glide(this.hush, +on, 400, (hush) => {
        this.hush = hush;
        this.shine();
      });
    }

    /* ---- Direct ---- */
    /** One page of the timeline. */
    clip(i) {
      const p = pages[i];
      const clip = this.clips.get(p);
      const [len, rest, mood] = [deck.length(i), deck.pauses[i], deck.moods[i]];
      const set = (k, v) => clip.style.setProperty("--" + k, v);
      set("len", len);
      set("voice", p.voice);
      set("rest", rest);
      clip.classList.toggle("yours", deck.yours[i]);
      if (clip.words !== p.words) {
        clip.words = p.words;
        const text = p.tokens.filter(([, w]) => w >= 0);
        $(".t-words", clip).innerHTML = p.words.map(([a, b], w) => `<i style="--a:${a};--d:${Math.max(0.1, (p.words[w + 1]?.[0] ?? b) - a).toFixed(2)}">${esc(text[w][0])}</i>`).join("");
        this.voice(i);
      }
      const grip = $(".grip", clip);
      grip.setAttribute("aria-valuenow", rest);
      grip.setAttribute("aria-valuetext", secs(rest));
      grip.setAttribute("aria-label", `Pause after page ${i + 1}`);
      $(".t-chime svg", clip).style.display = i === last ? "none" : "";
      $(".feel use", clip).setAttribute("href", "#m-" + mood);
      const select = $("select", clip);
      select.value = mood;
      select.setAttribute("aria-label", `Feeling of page ${i + 1}`);
      // the melody: full before and after the voice, a quarter as strong under it
      const H = 100, low = 24, a = LEAD - 0.15, b = LEAD + p.voice;
      const top = (t) => {
        const under = Math.min(1, Math.max(0, (t - a) / 0.7)) * (1 - Math.min(1, Math.max(0, (t - b) / 0.7)));
        const ease = under * under * (3 - 2 * under);
        return H - (H - 4 - (H - low - 4) * ease) * (0.93 + 0.07 * Math.sin(t * 5.2 + p.id));
      };
      const d = [`M0 ${H}`];
      for (let k = 0, n = Math.ceil(len * 6); k <= n; k++) d.push(`L${((k / n) * len).toFixed(2)} ${top((k / n) * len).toFixed(1)}`);
      const svg = $(".t-mel svg", clip);
      svg.setAttribute("viewBox", `0 0 ${len.toFixed(2)} ${H}`);
      $("path", svg).setAttribute("d", d.join("") + `L${len.toFixed(2)} ${H}z`);
      set("tint", MOODS[mood]);
      this.label(i);
    }
    /** A short page has less room for its labels: the pause stands under the bell, the feeling becomes its picture. */
    label(i) {
      const clip = this.clips.get(pages[i]);
      const [wide, rest, mood] = [deck.length(i) * this.s, deck.pauses[i], deck.moods[i]];
      clip.classList.toggle("tight", wide < 50);
      clip.classList.toggle("tiny", wide < 23); // only the page that is up says its pause; the rest show theirs in Close up
      clip.classList.toggle("wordless", wide < 14 + mood.length * 7.6);
      $(".t-chime span", clip).textContent = wide < 34 ? rest.toFixed(1) : secs(rest);
    }
    /** The voice on a page, drawn from its sound once that has been decoded. */
    voice(i) {
      const n = Math.max(20, Math.round(pages[i].voice * 14));
      const peaks = deck.peaks(i, n);
      if (!peaks) return;
      const svg = $(".t-voice svg", this.clips.get(pages[i]));
      svg.setAttribute("viewBox", `0 0 ${n} 100`);
      $("path", svg).setAttribute("d", peaks.map((v, k) => `M${k + 0.12} ${(50 - v * 48 - 1).toFixed(1)}h.76v${(v * 96 + 2).toFixed(1)}h-.76z`).join(""));
    }
    drawVoices() {
      pages.forEach((_, i) => this.voice(i));
    }
    mix() {
      const { voice, music } = deck.levels;
      for (const input of $$("[data-mix]", this.root)) input.value = deck.levels[input.dataset.mix] * 100;
      $$(".t-voice path", this.root).forEach((el) => (el.style.transform = `scaleY(${Math.max(0.03, voice)})`));
      $$(".t-mel path", this.root).forEach((el) => (el.style.transform = `scaleY(${Math.max(0.05, music)})`));
    }
    /** The scale: the whole tape across the track, or close enough to read the words. */
    fit() {
      if (this.pulling) return;
      const reel = $(".reel", this.root);
      const all = reel.clientWidth / Math.max(deck.total + 0.5, 119);
      this.s = this.close ? 150 : all < 4.4 ? 10 : all; // a phone keeps it wide enough to touch and scrolls
      $(".tape", this.root).style.setProperty("--s", this.s + "px");
      $(".tracks", this.root).classList.toggle("close", !!this.close);
      pages.forEach((_, i) => this.label(i));
      if (this.depth === 4) this.tick();
    }
    /** Keep the playhead in sight without touching anything outside the track. */
    follow(now) {
      const reel = $(".reel", this.root);
      // someone is looking elsewhere on the tape, by hand or by keyboard
      if (!now && (performance.now() - (this.looked ?? -1e4) < 4000 || $(":focus-visible", reel))) return;
      const x = deck.time * this.s - reel.scrollLeft;
      if (now || x < 0 || x > reel.clientWidth * 0.8) reel.scrollLeft = deck.time * this.s - reel.clientWidth * 0.2;
    }

    /* ---- Build ---- */
    json() {
      const m = manifest();
      const line = (s, house, more = 0) => {
        const depth = s.length - s.trimStart().length + more;
        const text = esc(s.trim()).replace(/^&quot;(\w+)&quot;:/, "<em>&quot;$1&quot;:</em>");
        return `<span style="--in:${depth}"${house && !house.includes(s) ? ' class="edited"' : ""}>${text}</span>`;
      };
      const body = m.pages.map((p, i) => {
        const lines = jsonLines(p);
        const house = houseLines.get(p.id);
        return `<div data-page="${i}">${lines.map((s) => line(s, house, 4)).join("").replace(/<\/span>$/, i < last ? ",</span>" : "</span>")}</div>`;
      });
      const [head, tail] = JSON.stringify({ ...m, pages: ["@"] }, null, 2).split(/\s*"@"\n/);
      const draw = (s) => s.split("\n").map((l) => line(l)).join("");
      $(".json", this.root).innerHTML = draw(head) + body.join("") + draw(tail);
      const [fails, notes] = ["FAIL", "WARN"].map((level) => Tape.report(m).filter((r) => r.level === level).length);
      const you = deck.yours.some(Boolean);
      const why = you
        ? "The app asks whose voice this is, and for a grown-up, before you share it."
        : "That is fair. A computer read this one, so nobody was there to say yes.";
      $(".check", this.root).textContent = fails
        ? `The app's own checker found ${fails} faults.`
        : `This ${you ? "story" : "file"} passes the app's own check${notes ? ` with one note: it holds a recorded voice, and nobody is down as saying yes to it. ${why}` : "."}`;
      $(".when", this.root).textContent = you ? "as it will be once you publish, with your yes added" : "";
      this.mark();
    }
    /** Highlight the page that is up, and bring it into view inside the panel only. */
    mark() {
      const box = $(".json", this.root);
      let now;
      for (const div of $$("[data-page]", box)) {
        const on = +div.dataset.page === deck.page;
        div.classList.toggle("leafed", on);
        if (on) now = div;
      }
      this.files();
      if (now) box.scrollTo({ top: now.offsetTop - 44, behavior: still.matches ? "auto" : "smooth" });
    }
    /** The two files of the page that is up. */
    files() {
      const list = $(".files", this.root);
      for (const li of $$("[data-id]", list)) li.classList.toggle("cur", +li.dataset.id === pages[deck.page].id);
      const now = $$(".cur", list).at(-1);
      if (now) list.scrollTo({ top: now.offsetTop + now.offsetHeight + 2 - list.clientHeight, behavior: still.matches ? "auto" : "smooth" });
    }
    async tree() {
      const kb = (n) => (n > 1e6 ? (n / 1e6).toFixed(1) + "\u00a0MB" : Math.max(1, Math.round(n / 1e3)) + "\u00a0KB");
      const file = await pack().catch(() => null);
      const row = (name, size, cls = "", id = "") => `<li class="${cls}"${id && ` data-id="${id}"`}><span>${name}</span><span>${size}</span></li>`;
      const size = (path) => (file?.assets.get(path) ? kb(file.assets.get(path).length) : "");
      const m = manifest();
      $(".files", this.root).innerHTML =
        row('<span class="one">the-brave-little-star</span><wbr>.storysync', ...(deck.yours.some(Boolean) ? ["not packed yet", "loose"] : [file ? kb(file.size) : ""])) +
        row("manifest.json", kb(new TextEncoder().encode(JSON.stringify(m, null, 2)).length), "in") +
        row("assets/", "", "in") +
        m.pages.map((p, i) =>
          (p.illustration ? row(p.illustration.url.slice(7), size(p.illustration.url), "in2", p.id) : "") +
          (deck.yours[i]
            ? row(p.text.audioUrl.slice(7), "yours", "in2 take", p.id).replace("</li>", "<span>AAC once you publish</span></li>")
            : row(p.text.audioUrl.slice(7), size(p.text.audioUrl), "in2", p.id))).join("");
      this.files();
    }
    async copy(button) {
      const text = JSON.stringify(manifest(), null, 2);
      let ok = true;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const area = document.body.appendChild(Object.assign(document.createElement("textarea"), { value: text }));
        area.select();
        ok = document.execCommand("copy");
        area.remove();
        button.focus({ preventScroll: true });
      }
      button.textContent = ok ? "Copied" : "Copy blocked here";
      setTimeout(() => (button.textContent = "Copy"), 1800);
    }

    /* ---- hands ---- */
    wire() {
      const { root } = this;
      this.play.onclick = press;
      this.play.onkeydown = (e) => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (step) e.preventDefault(), deck.go(deck.page + step);
      };
      $(".rec", root).onclick = () => this.record();
      $(".undo", root).onclick = () => {
        deck.resetVoice(deck.page);
        if (deck.playing) deck.go(deck.page); // or the take is heard to its end under the first voice's words
        told("take", deck.page, `${nth(deck.page)} has its first voice back.`);
      };
      $$("[data-shift]", root).forEach((b) => (b.onclick = () => move(deck.page, deck.page + +b.dataset.shift)));
      $$("[data-mix]", root).forEach((r) => (r.oninput = () => (deck.mix({ [r.dataset.mix]: r.value / 100 }), told("mix"))));
      $$("[data-zoom]", root).forEach((b, _, all) => (b.onclick = () => {
        this.close = b.dataset.zoom === "close";
        all.forEach((x) => x.setAttribute("aria-pressed", x === b));
        this.fit();
        this.follow(true);
      }));
      $(".copy", root).onclick = (e) => this.copy(e.currentTarget);
      this.wireWall($(".wall", root));
      this.wireReel($(".reel", root));
    }

    /** Pick a card up and put it somewhere else. A plain press goes to that page. */
    wireWall(wall) {
      let drag = null;
      const lift = () => {
        drag.on = true;
        drag.li.classList.remove("touched");
        drag.li.classList.add("held");
      };
      const swallow = (e) => (e.stopPropagation(), e.preventDefault());
      const end = () => {
        if (!drag) return;
        clearTimeout(drag.timer);
        const { li, on } = drag;
        li.classList.remove("touched");
        if (on) {
          const from = li.style.transform;
          li.style.transform = "";
          li.classList.remove("held");
          if (!still.matches) li.animate([{ transform: from, zIndex: 9 }, { transform: "none", zIndex: 9 }], { duration: 260, easing: EASE });
          addEventListener("click", swallow, true); // letting go of a card is not a press on it
          setTimeout(() => removeEventListener("click", swallow, true));
        }
        drag = null;
      };
      wall.onclick = (e) => {
        const li = e.target.closest("li");
        if (li) deck.go(pages.indexOf(li.page));
      };
      wall.onpointerdown = (e) => {
        const li = e.target.closest("li");
        if (!li || e.button) return;
        const spots = [...wall.children].map((c) => c.getBoundingClientRect());
        drag = { li, spots, x: e.clientX, y: e.clientY, touch: e.pointerType === "touch" };
        if (drag.touch) {
          li.classList.add("touched");
          drag.timer = setTimeout(lift, 220); // a quick swipe still scrolls the page
        }
      };
      addEventListener("pointermove", (e) => {
        if (!drag) return;
        const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y];
        if (!drag.on) {
          if (Math.hypot(dx, dy) < 7) return;
          if (drag.touch) return void end();
          lift();
        }
        const { li, spots } = drag;
        const was = (drag.home ??= pages.indexOf(li.page));
        const x = spots[was].x + dx + spots[was].width / 2;
        const y = spots[was].y + dy + spots[was].height / 2;
        const near = spots.map((s) => Math.hypot(s.x + s.width / 2 - x, s.y + s.height / 2 - y));
        const to = near.indexOf(Math.min(...near));
        const now = pages.indexOf(li.page);
        if (to !== now) move(now, to);
        const here = spots[[...wall.children].indexOf(li)];
        li.style.transform = `translate(${spots[was].x + dx - here.x}px, ${spots[was].y + dy - here.y}px)`;
      });
      addEventListener("pointerup", end);
      addEventListener("pointercancel", end);
      wall.addEventListener("touchmove", (e) => drag?.on && e.preventDefault(), { passive: false });
      wall.oncontextmenu = (e) => drag?.touch && e.preventDefault();
    }

    /** Scrub: press anywhere on the tape and slide. */
    wireReel(reel) {
      const at = (e) => (e.clientX - $(".tape", reel).getBoundingClientRect().x) / this.s;
      let scrub = null;
      reel.ontouchmove = reel.onwheel = () => (this.looked = performance.now());
      reel.addEventListener("focusin", ({ target }) => {
        if (target === reel || !target.matches(":focus-visible")) return;
        const [a, b] = [target.getBoundingClientRect(), reel.getBoundingClientRect()];
        reel.scrollLeft += a.right > b.right - 24 ? a.right - b.right + 24 : Math.min(0, a.left - b.left); // a sliver is not in sight
      });
      reel.onpointerdown = (e) => {
        if (e.button || e.target.closest(".grip, select") || e.offsetY > reel.clientHeight) return;
        scrub = { was: deck.playing, touch: e.pointerType === "touch" };
        this.scrubbing = !scrub.touch; // the tape holds still under a mouse
        if (!scrub.touch) reel.setPointerCapture(e.pointerId), deck.pause(), deck.seek(at(e));
      };
      reel.onpointermove = (e) => scrub && !scrub.touch && deck.seek(at(e));
      reel.onpointerup = (e) => {
        if (!scrub) return;
        const { was, touch } = scrub;
        scrub = null;
        this.scrubbing = false;
        if (touch) deck.seek(at(e)); // on a phone a swipe scrolls the tape and a tap moves the playhead
        else if (was) deck.play();
      };
      reel.onpointercancel = () => ((scrub = null), (this.scrubbing = false));
      reel.onkeydown = (e) => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (!step || e.target !== reel) return;
        e.preventDefault();
        deck.seek(Math.max(0, Math.min(deck.total - 0.1, deck.time + step)));
        this.follow();
      };
    }

    /** The grip after a page's voice sets how long the page waits. */
    wireClip(clip) {
      const grip = $(".grip", clip);
      const here = () => pages.indexOf(clip.page);
      const visit = () => !deck.playing && here() !== deck.page && deck.go(here());
      grip.onpointerdown = (e) => {
        if (e.button) return;
        e.stopPropagation();
        this.pulling = { x: e.clientX, from: deck.pauses[here()] };
        visit();
        grip.setPointerCapture(e.pointerId);
      };
      grip.onpointermove = (e) => this.pulling && setPause(this.pulling.from + (e.clientX - this.pulling.x) / this.s, here());
      grip.onpointerup = grip.onpointercancel = () => ((this.pulling = null), this.fit());
      grip.onkeydown = (e) => {
        const step = { ArrowLeft: -0.1, ArrowDown: -0.1, ArrowRight: 0.1, ArrowUp: 0.1, PageUp: 1, PageDown: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        e.stopPropagation();
        visit();
        setPause(deck.pauses[here()] + step, here());
      };
      $("select", clip).onchange = (e) => {
        visit();
        setMood(e.target.value, here());
      };
    }
  }

  /* ---------------- the page ---------------- */

  const views = [];
  let echo = null; // a take being played back for the first time
  let asking = false; // the browser is asking for the microphone
  const stage = $(".stage");
  const main = $(".main", stage);
  const rooms = main.innerHTML; // copied before anything has touched it
  const houses = $$("[data-house]").map((el) => [el, +el.dataset.house]);

  views.push(new View(main, $(".apron .dial"), 1, [[document.documentElement, 0], ...houses]));
  for (const flat of $$(".flat")) {
    const screen = $(".view", flat);
    screen.innerHTML = rooms;
    $(".opening", screen).remove();
    $(".note", screen).remove();
    const dial = $(".apron .dial").cloneNode(true);
    dial.setAttribute("aria-label", $("h3", flat).textContent + ", the lights");
    $(".dial-here", flat).append(dial);
    views.push(new View(screen, dial, +flat.dataset.depth, [[flat, 0]]));
  }

  /** A paper slip lands on the bed with the news, and the tablet shows the pause it is talking about. */
  const slip = $(".slip");
  const bed = $(".bed");
  let resting, fading;
  const pass = (text) => {
    const wait = resting;
    slip.textContent = text;
    bed.classList.add("news");
    clearTimeout(fading);
    fading = setTimeout(() => bed.classList.remove("news"), 2600);
    clearTimeout(resting);
    resting = setTimeout(() => (resting = 0), 900);
    if (!wait && !still.matches) slip.animate([{ transform: "translateX(50%) rotate(4deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 520, easing: EASE });
  };

  const small = $("[data-now-pic]");
  const inline = $(".in-play");
  inline.onclick = press;

  /** The library book further down is open at the same page as everything else. */
  const book = $(".book");
  const openBook = (p) => {
    const plate = $(".plate", book);
    plate.setAttribute("viewBox", p.id === 7 ? "82 0 890 890" : "0 0 1024 1024"); // without the lettering
    plate.innerHTML = p.art ? `<image href="${src(p.art)}" width="1024" height="1024"/>` : '<use href="#finis"/>';
    const lines = p.text.split(" ").reduce((all, w) => {
      const line = all.at(-1) + (all.at(-1) && " ") + w;
      return line.length > 35 ? [...all, w] : [...all.slice(0, -1), line];
    }, [""]);
    const step = Math.min(26, 138 / (lines.length - 1)); // the longest page sits a little closer
    $(".plate-words", book).innerHTML = lines.map((l, i) => `<text x="399" y="${384 + i * step}">${esc(l)}</text>`).join("");
  };

  deck.on("state", () => {
    const on = deck.playing || deck.loading;
    if (on) stage.classList.add("begun"), document.body.classList.remove("ended");
    stage.classList.toggle("sounding", on);
    views.forEach((v) => v.state());
    inline.classList.toggle("playing", on);
    inline.setAttribute("aria-label", on ? "Pause the story" : "Play the story");
  });
  deck.on("page", ({ prev }) => {
    const busy = views.find((v) => v.take);
    if (busy && busy.take.page !== deck.page) busy.finish(true);
    stage.classList.add("begun");
    document.body.classList.remove("ended");
    views.forEach((v) => v.turned(prev));
    small.innerHTML = picture(pages[deck.page], true);
    openBook(pages[deck.page]);
    if (echo?.heard && echo.view.depth === 2) deck.pause();
    echo = null;
  });
  deck.on("word", ({ word }) => views.forEach((v) => v.say(word)));
  deck.on("tick", () => {
    if (!deck.playing) views.forEach((v) => v.say(wordAt(deck.page, deck.pos)));
    views.forEach((v) => v.tick());
  });

  deck.on("end", () => {
    document.body.classList.add("ended");
    views[0].dial.nod();
  });

  // A coloured strip does not say that it turns. If nothing has been touched a little after the page opens, the knob shows it, once.
  const hint = () => {
    if (document.hidden) return document.addEventListener("visibilitychange", hint, { once: true });
    const timer = setTimeout(() => {
      off();
      if (scrollY < innerHeight / 2) views[0].dial.nod();
    }, 2200);
    const off = onceTouched(() => clearTimeout(timer));
  };
  if (document.readyState === "complete") hint();
  else addEventListener("load", hint, { once: true });

  // the chime means turn the page, so the corner of the book lifts
  deck.on("chime", ({ page }) => {
    if (echo?.page === page) echo.heard = true;
    if (still.matches) return;
    $(".curl", book).animate([{ transform: "scale(.42)" }, { transform: "scale(1.5)", offset: 0.4, easing: "ease-in-out" }, { transform: "scale(.42)" }], { duration: 1300, easing: EASE });
  });
  book.onclick = async () => {
    await endTake(true); // or the bell is on the recording
    await deck._open(); // the first sound needs a press; this is one
    await deck.ctx?.resume();
    deck.ring();
  };
})();
