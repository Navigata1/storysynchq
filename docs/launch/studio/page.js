/* The studio: one tape, five depths, one dial.
 *
 * The story is a .storysync manifest (`story`) and a shelf of pictures and voices it points to. Every
 * change, made at any depth, is one call to commit(); undo hands back the manifest from before. The
 * deck (../kit/deck.js) plays whatever the manifest says, and each View draws it at its own depth, so
 * two Views side by side can never disagree.
 */
(() => {
  "use strict";
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const html = (s) => Object.assign(document.createElement("template"), { innerHTML: s }).content.firstElementChild;
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  const secs = (t) => `${t.toFixed(1)} s`;
  const kb = (n) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
  const and = (list) => list.join(", ").replace(/, ([^,]*)$/, " and $1");
  /** [1, 2, 3, 5] as "pages 1 to 3 and 5". */
  const pagesOf = (list) => {
    const runs = [];
    for (const n of list) n === runs.at(-1)?.[1] + 1 ? (runs.at(-1)[1] = n) : runs.push([n, n]);
    return `page${list.length > 1 ? "s" : ""} ${and(runs.flatMap(([a, b]) => (b - a > 1 ? `${a} to ${b}` : a === b ? a : [a, b])))}`;
  };
  /** The part of x that differs from y, as [from, to]. For lines and for letters. */
  const changed = (x, y) => {
    let [a, z] = [0, 0];
    const least = Math.min(x.length, y.length);
    while (a < least && x[a] === y[a]) a++;
    while (z < least - a && x.at(-1 - z) === y.at(-1 - z)) z++;
    return [a, x.length - z];
  };
  /** Give a field other words. Somebody who is typing in it keeps the cursor, next to what changed. */
  const retype = (el, text) => {
    const old = el.value;
    if (old === text) return;
    el.value = text;
    const end = changed(text, old)[1];
    if (document.activeElement === el) el.setSelectionRange(end, end);
  };
  const put = (el, text) => el.textContent !== text && (el.textContent = text);
  const use = (el, id) => el.setAttribute("href", id);
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const EASE = "cubic-bezier(.3,.7,.15,1)";
  const LEAD = 0.35; // the deck's breath before a page's voice
  const SHUT = "rotateY(-105deg)"; // a leaf turned right over

  const DEPTHS = [
    ["Listen", "anyone"], ["Tell", "a child with a grown-up"], ["Arrange", "a parent or teacher"],
    ["Direct", "an author or producer"], ["Build", "a developer"],
  ];
  const MOODS = {
    Wonder: "#7a5fb0", Adventure: "#1b7a6d", Calm: "#b25a12", Joy: "#946600",
    Hush: "#4f6c93", Rain: "#2b76ab", Suspense: "#4a2c57", Melancholy: "#a0546c",
  };
  const QUIET = "#6d6073"; // the colour of a page without music

  /* ---------------- light ---------------- */

  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  // 0 is the house gone dark while the story plays; 1 to 5 are the stops on the dial; 2.5 is the rose
  // the light climbs through, because dusk mixed straight into lamplight is mud
  const LIGHTS = [
    [0, { wall: "#1b1029", floor: "#140b1f", room: "#2a1b3b", pool: "#3b2953", ink: "#fbf3e6", soft: "#c9b9d6", key: "#f6c85f", edge: "#c18f2c", keyInk: "#2a1b3d", mark: "#f6c85f", markInk: "#2a1b3d" }],
    [1, { wall: "#2a1b3d", floor: "#1f122f", room: "#3b2853", pool: "#4b3566", ink: "#fbf3e6", soft: "#d3c4df", key: "#f6c85f", edge: "#c18f2c", keyInk: "#2a1b3d", mark: "#f6c85f", markInk: "#2a1b3d" }],
    [2, { wall: "#71465c", floor: "#573347", room: "#8a5a69", pool: "#8d5c6a", ink: "#fff6e8", soft: "#f3dedb", key: "#f6c85f", edge: "#c18f2c", keyInk: "#2a1b3d", mark: "#ffd681", markInk: "#2a1b3d" }],
    [2.5, { wall: "#cf8579", floor: "#b26a62", room: "#dc9a8a", pool: "#e2a294", ink: "#2a1b3d", soft: "#43293f" }],
    [3, { wall: "#f3c98b", floor: "#e3ae66", room: "#ecbb76", pool: "#f8dba6", ink: "#2e1b34", soft: "#5f3d3a", key: "#2a1b3d", edge: "#120a1c", keyInk: "#f6c85f", mark: "#2a1b3d", markInk: "#ffffff" }],
    [4, { wall: "#f5f1ec", floor: "#e6dfd8", room: "#e2d3c3", pool: "#ffffff", ink: "#261a33", soft: "#5e5266", key: "#2a1b3d", edge: "#120a1c", keyInk: "#f6c85f", mark: "#2a1b3d", markInk: "#ffffff" }],
    [5, { wall: "#ffffff", floor: "#f1eef4", room: "#e6e1ec", pool: "#ffffff", ink: "#1c1526", soft: "#5a5166", key: "#1c1526", edge: "#000000", keyInk: "#ffffff", mark: "#1c1526", markInk: "#ffffff" }],
  ].map(([at, l]) => [at, Object.fromEntries(Object.entries(l).map(([k, v]) => [k, rgb(v)]))]);
  const LAMP = rgb("#f0b98a"); // what the cone of the lamp warms to while somebody reads

  const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const lum = (c) => {
    const [r, g, b] = c.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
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
  /** Set an element's light, 0 to 5, anywhere in between. Surfaces blend; the keys change colour once, half-way. */
  const paint = (el, light, mood, warmth) => {
    const k = Math.min(LIGHTS.findLastIndex(([at]) => at <= light), LIGHTS.length - 2);
    const [[from, a], [to, b]] = [LIGHTS[k], LIGHTS[k + 1]];
    const c = { ...LIGHTS.find(([at]) => at === Math.round(light))[1] };
    for (const n of ["wall", "floor", "room", "pool", "ink", "soft"]) c[n] = blend(a[n], b[n], (light - from) / (to - from));
    const pool = blend(c.pool, LAMP, warmth * 0.62);
    const vars = {
      wall: c.wall, floor: c.floor, room: c.room, pool, "pool-ink": legible(c.ink, pool),
      ink: legible(c.ink, c.wall), soft: legible(c.soft, c.wall), "room-ink": legible(c.ink, c.room),
      "floor-ink": legible(c.ink, c.floor), "floor-soft": legible(c.soft, c.floor),
      key: c.key, "key-edge": c.edge, "key-ink": legible(c.keyInk, c.key),
      mark: c.mark, "mark-ink": legible(c.markInk, c.mark), mood: legible(rgb(MOODS[mood]), c.wall, 3.2),
    };
    for (const n in vars) el.style.setProperty("--" + n, `rgb(${vars[n].map(Math.round).join(" ")})`);
  };

  /** Ease a number from a to b. Returns a function that stops it. */
  const glide = (a, b, ms, set) => {
    if (still.matches || a === b) return set(b), () => {};
    const t0 = performance.now();
    let id;
    const step = (now) => {
      const p = clamp((now - t0) / ms, 0, 1);
      set(a + (b - a) * (1 - (1 - p) ** 3));
      if (p < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  };

  /* ---------------- the shelf: every picture and voice, by its path in the file ---------------- */

  const HOUSE = window.STORY;
  const TINTS = ["#586489", "#657078", "#989077", "#9c9190", "#938775", "#e6c48d", "#7f8b98"]; // each house picture, mixed to one colour
  const shelf = new Map();
  HOUSE.pages.forEach((p, i) => {
    if (p.art) shelf.set(`assets/page-${p.id}.jpg`, { src: Deck.KIT + p.art, thumb: Deck.KIT + p.thumb, tint: TINTS[i], house: true });
    shelf.set(`assets/narration-${p.id}.m4a`, { who: "computer", seconds: p.voice, words: p.words, says: p.text });
  });
  const houseGoods = new Set(shelf.keys());

  /** A path nobody has used yet. Nothing leaves the shelf, so undo always finds what it needs. */
  const free = (stem, ext) => {
    let path = `assets/${stem}.${ext}`;
    for (let n = 2; shelf.has(path); n++) path = `assets/${stem}-${n}.${ext}`;
    return path;
  };

  /** Shrink a chosen picture and put it on the shelf. Null when the browser cannot open it. */
  const develop = async (file, id) => {
    try {
      const raw = await createImageBitmap(file);
      const k = Math.min(1, 1600 / Math.max(raw.width, raw.height));
      const draw = (width, height) => {
        const canvas = Object.assign(document.createElement("canvas"), { width, height });
        const pen = canvas.getContext("2d");
        pen.fillStyle = "#fff";
        pen.fillRect(0, 0, width, height);
        pen.drawImage(raw, 0, 0, width, height);
        return canvas;
      };
      const [r, g, b] = draw(1, 1).getContext("2d").getImageData(0, 0, 1, 1).data;
      const blob = await new Promise((ok) => draw(Math.round(raw.width * k), Math.round(raw.height * k)).toBlob(ok, "image/jpeg", 0.86));
      const src = URL.createObjectURL(blob);
      const path = free(`page-${id}`, "jpg");
      const mounted = Math.abs(raw.width / raw.height - 1) > 0.03; // not square: show all of it, on paper
      shelf.set(path, { src, thumb: src, mounted, tint: `rgb(${r} ${g} ${b})`, bytes: new Uint8Array(await blob.arrayBuffer()) });
      return path;
    } catch {
      return null;
    }
  };

  /** A recorded voice as a WAV file: the format's fallback where a browser cannot make AAC. */
  const wav = (buffer) => {
    const d = buffer.getChannelData(0);
    const v = new DataView(new ArrayBuffer(44 + d.length * 2));
    const text = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
    text(0, "RIFF"), v.setUint32(4, 36 + d.length * 2, true), text(8, "WAVEfmt ");
    v.setUint32(16, 16, true), v.setUint16(20, 1, true), v.setUint16(22, 1, true);
    v.setUint32(24, buffer.sampleRate, true), v.setUint32(28, buffer.sampleRate * 2, true);
    v.setUint16(32, 2, true), v.setUint16(34, 16, true), text(36, "data"), v.setUint32(40, d.length * 2, true);
    d.forEach((s, i) => v.setInt16(44 + i * 2, clamp(s, -1, 1) * 32767, true));
    return new Uint8Array(v.buffer);
  };

  /* ---------------- the story ---------------- */

  const SETTINGS = { autoPlay: true, pageTransition: "turn", readAlongHighlight: true, pageTurnSound: true };
  const UNNAMED = "A new story";
  /** The example, as the manifest inside its real tape. */
  const star = () => ({
    version: "2.0",
    metadata: {
      title: HOUSE.title, author: HOUSE.author, narrator: HOUSE.narrator, genre: "children", ageRange: "3-8", language: "en",
      description: "A tiny star discovers her purpose by sharing her light with the world.",
    },
    settings: SETTINGS,
    pages: HOUSE.pages.map((p) => ({
      id: p.id,
      layout: p.art ? "illustration-top" : "text-only",
      ...(p.art && { illustration: { url: `assets/page-${p.id}.jpg`, alt: p.alt } }),
      text: { content: p.text, audioUrl: `assets/narration-${p.id}.m4a`, audioCodec: "aac", wordHighlight: true },
      music: p.mood,
      timing: { autoPause: "0.9s" },
    })),
    signature: { ownership: "© 2026 Island Development Crew", rights: "house demo tape; synthetic voice, no person recorded" },
  });
  const blank = () => ({ version: "2.0", metadata: { title: UNNAMED, language: "en" }, settings: SETTINGS, pages: [] });

  let story = star();
  let at = 1; // the id of the page that is up, for every depth
  const past = [];
  const future = [];

  /** Spread words over seconds, by their length. place(f) turns a fraction of the text into a time. */
  const spread = (tokens, place) => {
    const sizes = tokens.filter(([, w]) => w >= 0).map(([t]) => t.length + 1.5);
    const all = sizes.reduce((a, b) => a + b, 0);
    let sum = 0;
    return sizes.map((n) => [place(sum / all), place((sum += n) / all)]);
  };
  /** Where a voice is, a fraction of the way through its sound and not its silences. */
  const along = (words) => (f) => {
    let left = f * words.reduce((t, [a, b]) => t + b - a, 0);
    for (const [a, b] of words) {
      if (left <= b - a) return a + left;
      left -= b - a;
    }
    return words.at(-1)[1];
  };

  /** Seconds in a time such as "0.9s", "900ms" or 0.9. NaN when it is not one. */
  const seconds = (v) => {
    const [, n, unit] = String(v).match(/^\s*(\d*\.?\d+)\s*(ms|s)?\s*$/) ?? [];
    return unit === "ms" ? n / 1000 : +(n ?? NaN);
  };
  const PAUSE = 0.9; // what a new page waits
  const UNSAID = 3; // what a page waits when it does not say, in the app too
  const agreed = new Set(); // voices somebody said are right, although the words have changed

  /** What a manifest page means to the deck and to the eye. Pages never change in place, so read once. */
  let known = new WeakMap();
  const read = (page) => {
    if (known.has(page)) return known.get(page);
    const text = page.text?.content ?? "";
    let n = 0;
    const tokens = text.split(/\s+/).filter(Boolean).map((t) => [t, /[\p{L}\p{N}]/u.test(t) ? n++ : -1]);
    const sound = shelf.get(page.text?.audioUrl);
    const voice = sound ? sound.seconds : n ? 1 + n * 0.42 : 2.5; // no voice: time enough to read it yourself
    const moved = !!sound && sound.says !== text;
    const url = page.illustration?.url;
    const pause = seconds(page.timing?.autoPause ?? UNSAID);
    const p = {
      id: page.id, text, tokens, sound, voice, scene: page.scene,
      yours: sound?.who === "you",
      // a page told before it had any words was told right, whatever is written down later
      stale: moved && sound.says !== "" && !agreed.has(page.text.audioUrl + text),
      words: !sound ? spread(tokens, (f) => 0.2 + f * (voice - 0.5)) : !moved ? sound.words : sound.words.length ? spread(tokens, along(sound.words)) : spread(tokens, (f) => f * voice),
      pic: shelf.get(url) ?? (/^data:image\//.test(url) ? { src: url, thumb: url, mounted: true, tint: "#e6dccd" } : null),
      alt: page.illustration?.alt || "A picture with no description yet",
      plain: page.layout === "text-only",
      mood: SSYNC.resolveMood(page.music?.crossfade ?? page.music), // null is a page without music
      pause: Number.isNaN(pause) ? UNSAID : clamp(pause, 0, 6),
    };
    known.set(page, p);
    return p;
  };
  /** The three levels, 0 to 1 whatever the file says: these go to somebody's ears. */
  const levels = () => Object.fromEntries(["voice", "melody", "chime"].map((n) => [n, clamp(Number(story.settings?.mix?.[n] ?? 1) || 0, 0, 1)]));
  const belled = () => story.settings?.pageTurnSound !== false; // the format has its own switch for the bell
  /** The levels as they sound. */
  const mixed = () => ({ ...levels(), ...(!belled() && { chime: 0 }) });
  const spot = (id) => story.pages.findIndex((p) => p.id === id);
  const num = (id) => spot(id) + 1;
  /** Nothing on it at all. */
  const bare = (p) => !p.pic && !p.text && !p.sound;

  /** Everything a page is still missing, in plain words. */
  const needs = (p) => {
    const list = [!p.pic && !p.plain && "a picture", !p.text && !p.sound && "words", !p.sound && "a voice"].filter(Boolean);
    return list.length ? `Needs ${and(list)}` : p.stale ? "The words have changed since it was read" : "";
  };

  /** How story b differs from story a, the largest thing first. Each says what an undo key would do about
   *  it, and what to tell the other side: say("now") after a change, say("again") after an undo. */
  const differ = (a, b) => {
    const list = [];
    const note = (back, say) => list.push({ back, say });
    const [was, now] = [a, b].map((s) => new Map(s.pages.map((p, i) => [p.id, { ...read(p), n: i + 1, url: p.illustration?.url, heard: p.text?.audioUrl }])));
    const [gone, fresh] = [[was, now], [now, was]].map(([x, y]) => [...x.values()].filter((p) => !y.has(p.id)));
    if (gone.length) note(gone.length > 1 ? "Put the pages back" : `Put page ${gone[0].n} back`, () => (now.size ? `${gone.length > 1 ? `${gone.length} pages are` : `Page ${gone[0].n} is`} out` : "The tape is blank"));
    if (fresh.length) note(fresh.length > 1 ? "Take the new pages out again" : `Take page ${fresh[0].n} out again`, (w) => `${fresh.length > 1 ? `${fresh.length} pages are` : `Page ${fresh[0].n} is`} ${w === "again" ? "back" : "new"}`);
    const order = (x, y) => [...x.keys()].filter((id) => y.has(id)).join();
    if (order(was, now) !== order(now, was)) note("Put the pages back in order", (w) => (w === "again" ? "The pages are back in order" : "The pages are in a new order"));
    for (const p of now.values()) {
      const o = was.get(p.id);
      if (!o) continue;
      const one = `page ${p.n}`;
      const One = `Page ${p.n}`;
      const has = (what) => (w) => (w === "again" ? `${One} has its old ${what} again` : `${One} has ${what === "words" ? "" : "a "}new ${what}`);
      if (o.text !== p.text) note(`Put the old words back on ${one}`, has("words"));
      if (o.heard !== p.heard) note(!o.sound ? `Take the voice off ${one} again` : o.yours ? `Put your earlier reading back on ${one}` : `Put the computer’s voice back on ${one}`, p.sound ? has("voice") : () => `${One} has no voice`);
      if (o.url !== p.url) note(o.pic ? `Put the old picture back on ${one}` : `Take the picture off ${one} again`, p.pic ? has("picture") : () => `${One} has no picture`);
      if (o.mood !== p.mood) note(o.mood ? `Put ${o.mood} back on ${one}` : `Take the music off ${one} again`, (w) => (p.mood ? `${One} feels like ${p.mood} ${w}` : `${One} has no music ${w}`));
      if (o.pause !== p.pause) note(`Put the old wait back on ${one}`, (w) => `${One} waits ${secs(p.pause)} ${w}`);
      if (o.scene !== p.scene) note(p.scene === undefined ? "Put the scene divider back" : o.scene === undefined ? "Take the scene divider out again" : "Put the old scene name back", () => (p.scene === undefined ? `No scene starts at ${one} any more` : `A scene starts at ${one}`));
    }
    if (a.metadata.title !== b.metadata.title) note("Put the old title back", (w) => `The story is called ${b.metadata.title} ${w}`);
    for (const n of ["voice", "melody", "chime"])
      if ((a.settings?.mix?.[n] ?? 1) !== (b.settings?.mix?.[n] ?? 1)) note(`Put the ${n} level back`, (w) => `The ${n} is at ${Math.round((b.settings?.mix?.[n] ?? 1) * 100)}% ${w}`);
    note("Put the file back as it was", (w) => (w === "again" ? "The file is as it was" : "The file has changed"));
    return list;
  };

  /** Change the story. Calls that share a tag, such as the letters of one edit, undo as one.
   *  id is the page the change is about, and the one that is up afterwards unless stay is set.
   *  label replaces what the undo key would say by itself. */
  const commit = (next, { id = at, label, tag, stay, then } = {}) => {
    if (same(story, next)) return;
    const [news] = differ(story, next);
    const top = past.at(-1);
    if (tag && top?.tag === tag) same(top.was, next) ? past.pop() : label || (top.label = differ(top.was, next)[0].back);
    else past.push({ was: story, at: spot(id) < 0 ? at : id, label: label ?? news.back, tag, then });
    future.length = 0;
    story = next;
    settle(stay ? at : id);
    tell(`${news.say("now")}.`, tag);
  };
  /** The next change starts its own step, whatever its tag. */
  const seal = () => {
    if (past.length) past.at(-1).tag = null;
    sides.forEach((v) => (v.hopped = null));
  };
  /** News goes to the side nobody is touching. */
  const tell = (news, tag) => sides.forEach((v) => v !== hand && (v.hear(news), v.hop(tag)));

  const step = (from, to, w) => {
    if (take) return drop(); // the reading goes back first, and nothing else with it
    const e = from.pop();
    if (!e) return;
    const was = story;
    to.push({ was, at, label: e.label });
    if (e.then?.length) future.splice(0, Infinity, ...e.then); // what could be put forward before the tape was blanked
    story = e.was;
    settle(e.at);
    sides.forEach((v) => (v.title.value = story.metadata.title));
    tell(`${differ(was, story)[0].say(w)}.`);
  };
  const undo = () => step(past, future, "again");
  const redo = () => step(future, past, "now");

  /** Hand the story to the deck and draw it at every depth. The page that is playing, or being read, stays up. */
  const settle = (id) => {
    const reading = take && !take.keep;
    if ((deck.playing || reading) && spot(at) >= 0) id = at;
    const i = spot(id) >= 0 ? spot(id) : Math.min(deck.page, story.pages.length - 1);
    at = story.pages[i]?.id;
    if (reading && at !== deck.reading) return drop(); // the page somebody was reading is gone
    deck.lay(story.pages.map(read), i);
    sides.forEach((v) => v.draw());
  };

  const change = (id, how, more) => commit({ ...story, pages: story.pages.map((p) => (p.id === id ? how(p) : p)) }, { id, ...more });

  const setWords = (id, content) => change(id, (p) => ({ ...p, text: { ...p.text, content } }), { tag: `words-${id}` });
  const setMood = (id, music) => change(id, (p) => ({ ...p, music }));
  const setPause = (id, s) => change(id, (p) => ({ ...p, timing: { ...p.timing, autoPause: `${Math.round(clamp(s, 0, 6) * 10) / 10}s` } }), { tag: `pause-${id}` });
  const setPicture = (id, url) => change(id, (p) => ({ ...p, layout: "illustration-top", illustration: { url } }));
  const setMix = (name, v) => commit({ ...story, settings: { ...story.settings, ...(name === "chime" && v && !belled() && { pageTurnSound: true }), mix: { ...levels(), [name]: v } } }, { tag: `mix-${name}` });
  const setTitle = (title) => commit({ ...story, metadata: { ...story.metadata, title } }, { tag: "title" });
  const setScene = (id, scene) =>
    change(id, ({ id, scene: _, ...p }) => ({ id, ...(scene !== undefined && { scene }), ...p }), { tag: scene && `scene-${id}` });
  const NOBODY = /no (person|voice) recorded/; // a rights line that is only true while no person reads
  /** A page read aloud by a person. The file stops saying that nobody was recorded. */
  const setVoice = (id, audioUrl) => {
    const pages = story.pages.map((p) => (p.id === id ? { ...p, text: { content: "", ...p.text, audioUrl, audioCodec: "wav", wordHighlight: true } } : p));
    const { rights, voiceConsent, ...signature } = story.signature ?? {}; // nobody has agreed to this voice yet
    const { narrator, ...metadata } = story.metadata;
    const computer = pages.some((p) => read(p).sound?.who === "computer");
    commit(
      { ...story, pages, metadata: { ...metadata, ...(narrator && (computer || narrator !== HOUSE.narrator) && { narrator }) }, signature: { ...signature, ...(rights && !NOBODY.test(rights) && { rights }) } },
      { id, stay: true },
    );
  };
  /** The words changed and the voice is still right. */
  const agree = (id) => {
    const { text } = story.pages[spot(id)];
    agreed.add(text.audioUrl + text.content);
    known = new WeakMap();
    settle(at);
  };

  /** New pages after page `after`, or at the end: one for each picture, or a page of words for null. */
  const addPages = (pictures, after) => {
    let id = Math.max(0, ...story.pages.map((p) => p.id)) + 1;
    const i = after === undefined ? story.pages.length : num(after);
    const music = i ? read(story.pages[i - 1]).mood : "Wonder";
    const fresh = pictures.map((url) => ({
      id: id++, layout: url ? "illustration-top" : "text-only",
      ...(url && { illustration: { url } }),
      text: { content: "", wordHighlight: true }, ...(music && { music }), timing: { autoPause: `${PAUSE}s` },
    }));
    // the new page comes up, so the old one stops playing, and a reading of it is kept
    if (take) record(true);
    deck.pause();
    commit({ ...story, pages: story.pages.toSpliced(i, 0, ...fresh) }, { id: fresh[0].id });
  };
  const takeOut = (id) => {
    const i = spot(id);
    const { scene } = story.pages[i];
    const pages = story.pages.filter((p) => p.id !== id);
    // the divider belongs to the place, so the next page inherits it
    if (scene !== undefined && pages[i] && pages[i].scene === undefined) {
      const { id: next, ...rest } = pages[i];
      pages[i] = { id: next, scene, ...rest };
    }
    if (deck.reading === id) drop();
    commit({ ...story, pages }, { id, stay: true });
  };
  /** Move a page to another place. Scene dividers stay where they are. */
  const movePage = (id, to) => {
    const from = spot(id);
    if (from === to || to < 0 || to >= story.pages.length) return;
    const rows = story.pages.flatMap(({ scene, ...p }) => (scene === undefined ? [p] : [{ divider: scene }, p]));
    const target = rows.findIndex((r) => r.id === story.pages[to].id) + (to > from);
    const old = rows.findIndex((r) => r.id === id);
    rows.splice(target - (old < target), 0, ...rows.splice(old, 1));
    const pages = [];
    let divider;
    for (const r of rows) {
      if ("divider" in r) divider = r.divider;
      else {
        const { id, ...rest } = r;
        pages.push(divider === undefined ? r : { id, scene: divider, ...rest });
        divider = undefined;
      }
    }
    commit({ ...story, pages }, { id, tag: `move-${id}`, label: `Put page ${from + 1} back where it was` });
  };
  const hasStar = () => story.pages.some((p) => houseGoods.has(p.illustration?.url) || houseGoods.has(p.text?.audioUrl));
  /** Start blank, or bring the example back. Either can be undone. */
  const startOver = async () => {
    if (take) await record(true);
    seal();
    const then = [...future];
    hasStar() ? commit(blank(), { label: "Put my story back", then }) : commit(star(), { id: 1, label: story.pages.length ? "Put my story back" : "Go back to the blank tape", then });
  };

  /* ---------------- the deck ---------------- */

  class Player extends Deck {
    /** Play these pages from now on, with page i up. */
    lay(pages, i) {
      const was = this.story.pages[this.page];
      this.story.pages = pages;
      this.moods = pages.map((p) => p.mood);
      this.pauses = pages.map((p) => p.pause);
      this.yours = pages.map((p) => p.yours);
      this._buffers = pages.map((p) => p.sound?.buffer);
      this.page = Math.max(0, i);
      this.tune();
      const now = pages[i];
      if (!now) return this.pause(), (this.pos = 0);
      if (was?.id !== now.id || was.sound !== now.sound) this._set(i, 0);
      else if (now.mood && was.mood !== now.mood) this.setMood(now.mood, i);
    }
    /** Set the levels for the page that is up. A page without music is quiet, as it is in the app. */
    tune() {
      const { voice, melody, chime } = mixed();
      this.mix({ voice, music: this.moods[this.page] ? melody : 0, chime });
    }
    _set(i, pos) {
      super._set(i, pos);
      this.tune();
    }
    go(i) {
      if (this.story.pages.length) super.go(i);
    }
    /** The voices come from the shelf, decoded before the first press so play starts at once. */
    _load() {
      return (this._ready ||= (async () => {
        await Deck.loadScript(Deck.KIT + "voice.js");
        const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
        const open = (b64) => ctx.decodeAudioData(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer);
        await Promise.all(HOUSE.pages.map(async (p, i) => (shelf.get(`assets/narration-${p.id}.m4a`).buffer = await open(window.STORY_VOICE[i]))));
        this._buffers = this.story.pages.map((p) => p.sound?.buffer);
        sides.forEach((v) => v.draw());
      })().catch(() => (this._ready = null)));
    }
    /** At Tell a page is heard on its own and stays up. */
    _step() {
      if (!this.solo || this._now() - this._zero < this.length()) return super._step();
      this.pause();
      this._set(this.page, 0);
    }
    /** The melody only makes way for a voice that is there. */
    _speak(on) {
      super._speak(on && !!this.story.pages[this.page]?.sound);
    }
    /** The page may have moved, or gone, while somebody was reading it. */
    _takeVoice(_, buffer) {
      const i = spot(this.reading);
      if (i < 0 || !take?.keep) return false;
      const p = (this.story.pages[i] = { ...read(story.pages[i]) });
      if (!super._takeVoice(i, buffer)) return false;
      const path = free(`your-voice-${p.id}`, "wav");
      shelf.set(path, { who: "you", seconds: p.voice, words: p.words, says: p.text, buffer: this._buffers[i] });
      seal();
      setVoice(p.id, path);
      return true;
    }
  }
  const deck = new Player({ ...HOUSE, pages: [] });

  let sides = []; // the Views on screen
  let hand; // the one somebody touched last
  const loud = {}; // where each level was before it was muted

  let pressed = -Infinity;
  /** Whether a press is a press of its own, and not the second half of a double click. */
  const once = (e) => {
    const own = e.timeStamp - pressed > 600;
    if (own) pressed = e.timeStamp;
    return own;
  };

  const press = () => {
    if (take || twice()) return record();
    if (!story.pages.length) return;
    deck.solo = hand.depth === 2;
    deck.toggle();
  };

  /** Which word is spoken t seconds into the page that is up. */
  const wordAt = (t) => {
    const { words, voice } = deck.story.pages[deck.page];
    return t < LEAD || t > LEAD + voice + 0.25 ? -1 : words.findLastIndex(([start]) => start <= t - LEAD);
  };

  /* ---------------- reading a page aloud ---------------- */

  let take = null; // {stop, level, keep, from, page, heard} while somebody is reading
  let asking = false; // while the browser is asked for the microphone, which can take as long as a question
  let turned = -Infinity; // when the microphone last went on or off
  const twice = () => performance.now() - turned < 600; // the second half of a double press
  let said = ""; // one line under the microphone, until the page changes

  /** Start reading the page that is up, or stop, keep it and play it back. quiet: keep it and say nothing. */
  const record = async (quiet) => {
    if (asking || take?.keep || (twice() && quiet !== true)) return;
    if (take) {
      const mine = take;
      take.keep = true;
      const ok = await take.stop();
      if (take !== mine) return; // put back in the meantime
      take = null;
      turned = performance.now();
      said = ok ? "" : "That came through silent, so nothing changed. Try once more, a little closer.";
      settle(at);
      sides.forEach((v) => v.state());
      if (!ok || quiet === true) return;
      deck.solo = true;
      return deck.play();
    }
    asking = true;
    const slow = setTimeout(() => sides.forEach((v) => v.draw()), 300);
    try {
      deck.go(deck.page); // from the top of the page, with no word lit
      // a preview that keeps the microphone shut says so here, before the browser complains about it
      if (document.featurePolicy?.allowsFeature("microphone") === false) throw new Error("no microphone");
      await deck._load(); // first, so that listening starts with the first word
      const mine = await deck.record();
      // the page that is up now is the one that is read, whatever was up when the browser started to ask
      if (!story.pages.length || finish.box.open) return void mine.stop();
      const page = { ...deck.story.pages[deck.page], sound: null, stale: false, words: [], voice: 0.2 };
      deck.reading = at;
      take = Object.assign(mine, { from: performance.now(), page, heard: [] });
      said = "";
      pulse();
    } catch (e) {
      take = null;
      said = e.name === "NotAllowedError" ? "The microphone is switched off here, so the page keeps the voice it has." : "There is no microphone here, so the page keeps the voice it has.";
      if (hand.depth !== 2) hand.hear(said);
    } finally {
      clearTimeout(slow);
      asking = false;
      turned = performance.now();
      sides.forEach((v) => (v.draw(), v.state()));
    }
  };
  /** While somebody reads, the page is as long as the reading so far, at every depth. */
  const pulse = () => {
    if (!take || take.keep) return;
    const t = (performance.now() - take.from) / 1000;
    take.heard.push([t, Math.min(1, Math.sqrt(take.level()) * 1.15)]);
    deck.story.pages[deck.page] = { ...take.page, voice: Math.max(t, 0.2) };
    deck.pos = LEAD + t;
    sides.forEach((v) => v.live());
    requestAnimationFrame(pulse);
  };
  /** Stop reading and keep nothing. */
  const drop = () => {
    if (!take) return;
    take.stop();
    take = null;
    turned = performance.now();
    settle(at);
    sides.forEach((v) => v.state());
  };

  /* ---------------- pictures from this device ---------------- */

  const picker = $(".picker");
  const pick = ({ many, camera }) =>
    new Promise((ok) => {
      picker.multiple = !!many;
      picker.toggleAttribute("capture", !!camera);
      if (camera) picker.setAttribute("capture", "environment");
      picker.value = "";
      picker.onchange = () => ok([...picker.files]);
      picker.oncancel = () => ok([]);
      picker.click();
    });
  /** Put pictures on the tape: on page `id` when there is one, and otherwise on new pages after page `after`. */
  const mount = async (files, { id, after } = {}) => {
    const first = id ?? Math.max(0, ...story.pages.map((p) => p.id)) + 1;
    const paths = await Promise.all([...files].map((f, i) => develop(f, first + i)));
    const good = paths.filter(Boolean);
    if (paths.length > good.length) hand.hear("This browser could not open that picture. A JPEG or a PNG will work.");
    if (!good.length) return;
    seal();
    id ? setPicture(id, good[0]) : addPages(good, after);
  };

  /* ---------------- the file ---------------- */

  /** Every picture and voice a story uses, once each. */
  const goods = (what) => [...new Set([what.metadata.coverImage, ...what.pages.flatMap((p) => [p.illustration?.url, p.text?.audioUrl])])].filter((path) => shelf.has(path));
  let unpacked;
  /** A story as a real .storysync file, made by the app's own packer. */
  const pack = async (what) => {
    const paths = goods(what);
    if (paths.some((path) => houseGoods.has(path)))
      await (unpacked ||= Tape.build().then((tape) => {
        for (const [path, bytes] of Tape.open(tape).assets) shelf.get(path).bytes = bytes;
      }));
    const assets = new Map(paths.map((path) => [path, (shelf.get(path).bytes ||= wav(shelf.get(path).buffer))]));
    return { assets, bytes: SSYNC.packStorysync(what, assets) };
  };
  const print = (what) => JSON.stringify(what, null, 2);

  /** Walk through JSON and note the lines everything is on. Throws {line, text} at the first mistake. */
  const survey = (text) => {
    let i = 0;
    const lines = new Map();
    const ends = [...text.matchAll(/\n/g)].map((m) => m.index);
    /** The line a letter is on: the first one that ends at it or after it. */
    const lineAt = (k) => {
      let [a, b] = [0, ends.length];
      while (a < b) {
        const m = (a + b) >> 1;
        ends[m] < k ? (a = m + 1) : (b = m);
      }
      return a + 1;
    };
    const fail = (say, k = i) => {
      throw { line: lineAt(Math.min(k, text.trimEnd().length)), text: say };
    };
    const skip = () => {
      while (i < text.length && " \t\r\n".includes(text[i])) i++;
    };
    const match = (re) => {
      re.lastIndex = i;
      const hit = re.exec(text)?.[0];
      if (hit !== undefined) i += hit.length;
      return hit;
    };
    const string = () => {
      const start = i;
      const hit = match(/"(?:[^"\\\u0000-\u001f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"/y);
      if (hit === undefined) fail(/^"[^"\n]*(\n|$)/.test(text.slice(start)) ? "The closing quote is missing." : "There is a backslash here that JSON cannot read.", start);
      return JSON.parse(hit);
    };
    /** After an item: true to go on, false when the bracket closes. */
    const more = (close) => {
      const end = i;
      skip();
      if (text[i] === close) return i++, false;
      if (text[i] !== ",") fail(i >= text.length ? `The file ends before its closing ${close}` : "A comma is missing at the end of this line.", end);
      const comma = i++;
      skip();
      if (text[i] === close) fail("There is a comma here with nothing after it.", comma);
      return true;
    };
    const value = (path, start = i) => {
      skip();
      const c = text[i];
      if (c === "{") {
        i++, skip();
        const seen = new Set();
        if (text[i] === "}") i++;
        else
          do {
            skip();
            if (text[i] !== '"') fail("A name in double quotes belongs here.");
            const start = i;
            const name = string();
            if (seen.has(name)) fail(`"${name}" is here twice.`, start);
            seen.add(name), skip();
            if (text[i] !== ":") fail(`A colon is missing after "${name}".`, start);
            i++, value(path ? `${path}.${name}` : name, start);
          } while (more("}"));
      } else if (c === "[") {
        i++, skip();
        let n = 0;
        if (text[i] === "]") i++;
        else do skip(), value(`${path}[${n++}]`); while (more("]"));
      } else if (c === '"') string();
      else if (match(/-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?(?![\w.])|(?:true|false|null)(?!\w)/y) === undefined)
        fail(i >= text.length ? "The file stops too soon." : "Something is missing or misspelled here. Text needs double quotes.");
      lines.set(path, [lineAt(start), lineAt(i)]);
    };
    value("");
    skip();
    if (i < text.length) fail("There is something after the end of the file.");
    return lines;
  };
  /** The first line of a path, or of the nearest thing around it. */
  const lineOf = (path, lines) => {
    while (path && !lines.has(path)) path = path.replace(/\.?[^.]*$/, "");
    return lines.get(path)[0];
  };

  // what the format knows, from public/protocol/v2.schema.json; scene and mix are this studio's proposals
  const NAMES = {
    "": "version metadata signature settings pages",
    metadata: "title author narrator genre ageRange language created description coverImage",
    signature: "shareUrl ownership remixOf replyTo voiceConsent rights",
    "signature.voiceConsent[]": "voice grantedBy date",
    settings: "autoPlay pageTransition pageTurnSound readAlongHighlight orientation accessibility mix",
    "settings.accessibility": "timingMultiplier highContrast dyslexiaFont pauseBetweenPages",
    "settings.mix": "voice melody chime",
    "pages[]": "id layout illustration text music timing scene",
    "pages[].illustration": "url alt animation animationDuration",
    "pages[].text": "content voice audioUrl audioCodec wordHighlight animation fontSize",
    "pages[].music": "crossfade duration",
    "pages[].timing": "minDuration autoPause readingSpeed",
  };
  const CHOICES = {
    "settings.pageTransition": "turn fade slide none", "settings.orientation": "auto portrait landscape",
    "pages[].layout": "illustration-top illustration-full full text-only",
    "pages[].illustration.animation": "none fade-in slide-up zoom-in",
    "pages[].text.animation": "none fade-in typewriter words-fade-in slide-up",
    "pages[].text.fontSize": "small medium large xl", "pages[].timing.readingSpeed": "slow medium fast",
  };
  /** How many letters apart two words are. */
  const apart = (a, b) => {
    let row = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) row = row.reduce((next, _, j) => [...next, j ? Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])) : i], []);
    return row[b.length];
  };

  /** What this studio has to refuse before the app's checker is asked: a mistake that would lose something. */
  const refuse = (m) => {
    const isMap = (v) => !!v && typeof v === "object" && !Array.isArray(v);
    const seen = new Set();
    for (const [i, p] of (Array.isArray(m?.pages) ? m.pages : []).entries()) {
      const at = `pages[${i}]`;
      if (!isMap(p)) return [at, "A page needs braces, with its number, its words and its picture inside them."];
      for (const [name, inside] of [["illustration", "url"], ["text", "content"], ["timing", "autoPause"]])
        if (p[name] !== undefined && !isMap(p[name])) return [`${at}.${name}`, `"${name}" needs braces, with "${inside}" inside them.`];
      for (const [path, v] of [["illustration.url", p.illustration?.url], ["illustration.alt", p.illustration?.alt], ["text.content", p.text?.content], ["text.audioUrl", p.text?.audioUrl], ["scene", p.scene]])
        if (v !== undefined && typeof v !== "string") return [`${at}.${path}`, `"${path.split(".").pop()}" has to be text in double quotes.`];
      if (seen.has(p.id)) return [`${at}.id`, `Another page already has the number ${p.id}.`];
      seen.add(p.id);
      const [pic, voice] = [p.illustration?.url, p.text?.audioUrl];
      if (pic && !/^(assets\/|data:image\/)/.test(pic)) return [`${at}.illustration.url`, "This picture is outside the file, and this prototype only shows pictures that are in it."];
      if (shelf.has(pic) && !shelf.get(pic).src) return [`${at}.illustration.url`, "This is a voice, and a picture belongs here."];
      if (voice && !voice.startsWith("assets/")) return [`${at}.text.audioUrl`, "This voice is outside the file, and this prototype only plays voices that are in it."];
      if (shelf.has(voice) && !shelf.get(voice).words) return [`${at}.text.audioUrl`, "This is a picture, and a voice belongs here."];
      if (![undefined, "aac", "wav"].includes(p.text?.audioCodec)) return [`${at}.text.audioCodec`, "The format allows aac or wav here, so that every browser can play it."];
    }
    const cover = m?.metadata?.coverImage;
    if (!["undefined", "string"].includes(typeof cover)) return ["metadata.coverImage", '"coverImage" has to be text in double quotes.'];
    if (shelf.has(cover) && !shelf.get(cover).src) return ["metadata.coverImage", "This is a voice, and a picture belongs here."];
    const mix = m?.settings?.mix;
    if (mix !== undefined && !isMap(mix)) return ["settings.mix", '"mix" needs braces, with voice, melody and chime inside them.'];
    for (const n of ["voice", "melody", "chime"])
      if (mix?.[n] !== undefined && !(typeof mix[n] === "number" && mix[n] >= 0 && mix[n] <= 1)) return [`settings.mix.${n}`, "A level goes from 0 to 1, so 40% is written 0.4."];
  };

  /** What the app's checker lets through and somebody should still know: the studio's own notes. */
  const notes = (m, lines) => {
    const list = [];
    const note = (path, text) => list.push({ line: lineOf(path, lines), text });
    const plain = (path) => path.replace(/\[\d+\]/g, "[]");
    const typed = (v) => (typeof v === "string" ? `"${v}"` : JSON.stringify(v));
    for (const path of lines.keys()) {
      const [, inside, name] = path.match(/^(?:(.*)\.)?([^.]+)$/) ?? [];
      const where = plain(inside ?? "");
      const known = Object.hasOwn(NAMES, where) && NAMES[where].split(" ");
      if (!name || !known || known.includes(name) || /\]$/.test(name) || name === "$schema") continue;
      const close = known.find((k) => apart(k.toLowerCase(), name.toLowerCase()) <= 2);
      note(path, `The format has no "${name}"${close ? `, only "${close}"` : ""}, so nothing reads it.`);
    }
    const choice = (path, v) => {
      const list = CHOICES[plain(path)].split(" ");
      if (v !== undefined && !list.includes(v)) note(path, `The format has no ${typed(v)} here. It knows ${and(list)}.`);
    };
    choice("settings.pageTransition", m.settings?.pageTransition);
    choice("settings.orientation", m.settings?.orientation);
    for (const [name, plainly, text] of [
      ["autoPlay", true, "This prototype turns the pages by itself all the same. The app waits for the reader."],
      ["pageTransition", "turn", "This prototype does not act on this. Its pages turn like leaves."],
      ["orientation", "auto", "This prototype does not act on this."],
      ["accessibility", undefined, "This prototype does not act on this. The app does."],
    ])
      if (!same(m.settings?.[name] ?? plainly, plainly)) note(`settings.${name}`, text);
    m.pages.forEach((page, i) => {
      const [p, here, one] = [read(page), `pages[${i}]`, `page ${i + 1}`];
      for (const path of ["layout", "illustration.animation", "text.animation", "text.fontSize", "timing.readingSpeed"])
        choice(`${here}.${path}`, path.split(".").reduce((o, k) => o?.[k], page));
      const mood = page.music?.crossfade ?? page.music;
      if (p.mood && !SSYNC.explainMood(mood).matched) note(`${here}.music`, `No feeling is called ${typed(mood)}, so ${one} plays ${p.mood}.`);
      const wait = page.timing?.autoPause;
      if (wait !== undefined && seconds(wait) !== p.pause) note(`${here}.timing.autoPause`, Number.isNaN(seconds(wait)) ? `${typed(wait)} is not a time, so ${one} waits ${secs(p.pause)}.` : `This studio waits 6 seconds at most, so ${one} waits ${secs(p.pause)}.`);
      if (p.stale) note(`${here}.text.content`, `The words on ${one} have changed since it was read.`);
    });
    if (m.settings?.mix) note("settings.mix", 'The levels in "mix" are this studio’s proposal. Other readers skip them today.');
    const scene = m.pages.findIndex((p) => p.scene !== undefined);
    if (scene >= 0) note(`pages[${scene}].scene`, 'A "scene" is this studio’s proposal. Other readers skip it today.');
    return list;
  };

  /** The app's checker, and the studio's own answer to its question about a voice that no person recorded. */
  const report = (m, assets) =>
    Tape.report(m, assets).map((a) =>
      a.level === "WARN" && /voiceConsent is empty/.test(a.text) && !m.pages.some((p) => read(p).yours)
        ? { level: "WARN", ours: true, text: "The app’s checker warns that nobody has agreed to the voice on this tape. A computer reads it, so there is nobody to ask" } : a);

  /** Lay the lines somebody edited in `base` over a file that has moved on. Null when both changed the same lines. */
  const graft = (base, mine, now) => {
    const [b, m, n] = [base, mine, now].map((s) => s.split("\n"));
    const [from, to] = changed(b, m);
    const [first, last] = changed(b, n);
    const shift = from >= last ? n.length - b.length : to <= first ? 0 : null;
    if (shift === null) return null;
    n.splice(from + shift, to - from, ...m.slice(from, m.length - (b.length - to)));
    return n.join("\n");
  };

  const picture = (p, small) =>
    p.pic
      ? `<img src="${esc(small ? p.pic.thumb : p.pic.src)}" alt="${small ? "" : esc(p.alt)}"${p.pic.mounted ? ' class="mounted"' : ""} draggable="false">`
      : `<svg viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice"${small ? ' aria-hidden="true"' : ` role="img" aria-label="${p.plain ? "A page of words, on the endpaper of the book" : "An empty album page"}"`}><use href="#${p.plain ? "endpaper" : "album"}" width="120" height="120"/></svg>`;
  /** One leaf of the book, with a page's picture on it, and what tells one leaf from another. */
  const printed = (p) => (p.pic?.src ?? (p.plain ? "endpaper" : "album")) + p.id;
  const sheet = (p) => Object.assign(html(`<span class="leaf">${picture(p)}</span>`), { what: printed(p) });
  const YOURS = '<svg class="yours" aria-hidden="true"><use href="#i-yours"/></svg>';
  const EMPTY = { id: 0, pic: null, plain: false, text: "" };

  /* ---------------- the dial ---------------- */

  class Dial {
    constructor(root, view) {
      Object.assign(this, { root, view, at: view.depth });
      this.knob = $(".knob", root);
      this.stops = $$(".stops button", root);
      this.stops.forEach((b, i) => (b.onclick = () => this.turn(i + 1)));
      this.knob.onkeydown = (e) => {
        const to = { ArrowRight: view.depth + 1, ArrowUp: view.depth + 1, ArrowLeft: view.depth - 1, ArrowDown: view.depth - 1, Home: 1, End: 5 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        this.turn(to);
      };
      const groove = $(".groove", root);
      const where = (x) => {
        const r = groove.getBoundingClientRect();
        return clamp(((x - r.x) / r.width) * 5 + 0.5, 1, 5);
      };
      let grab = null;
      groove.onpointerdown = (e) => {
        if (e.button) return;
        const onKnob = e.target === this.knob;
        this.stop?.();
        grab = onKnob ? where(e.clientX) - this.at : 0;
        groove.setPointerCapture(e.pointerId);
        if (!onKnob) this.turn(Math.round(where(e.clientX)));
      };
      groove.onpointermove = (e) => {
        if (grab === null) return;
        this.stop?.();
        this.move(clamp(where(e.clientX) - grab, 1, 5));
        view.show(Math.round(this.at));
      };
      groove.onpointerup = groove.onpointercancel = () => {
        if (grab === null) return;
        grab = null;
        this.turn(Math.round(this.at));
        this.knob.focus({ preventScroll: true });
      };
    }
    turn(depth, from) {
      depth = clamp(depth, 1, 5);
      this.stop?.();
      this.view.show(depth, from);
      this.stop = glide(this.at, depth, 420, (at) => this.move(at));
    }
    move(at) {
      this.at = at;
      $(".run", this.root).style.setProperty("--at", at - 1);
      this.view.shine();
    }
    label(depth) {
      const [name, who] = DEPTHS[depth - 1];
      this.knob.setAttribute("aria-valuenow", depth);
      this.knob.setAttribute("aria-valuetext", `${name}, for ${who}`);
      this.stops.forEach((b, i) => b.setAttribute("aria-pressed", i + 1 === depth));
    }
  }

  /* ---------------- one view of the story ---------------- */

  class View {
    constructor(root, depth) {
      Object.assign(this, { root, depth, dark: 0, hush: 0, s: 10, cards: new Map(), clips: new Map(), scenes: new Map(), folded: new Set(), drafts: [] });
      this.rooms = $$("[data-room]", root);
      this.bar = $(".bar", root);
      this.title = $(".title", root);
      this.page = $(".page", root);
      this.play = $(".play", root);
      this.wall = $(".wall", root);
      this.lanes = $(".tracks", root);
      this.reel = $(".reel", root);
      this.type = $(".type", root);
      this.stand();
      this.dial = new Dial($(".lights", root), this);
      this.dial.move(depth); // the knob starts where the studio opens
      this.wire();
      new ResizeObserver(() => (this.fit(), this.aim(0))).observe($(".view", root));
    }
    /** Put the furniture of one depth in place. */
    stand() {
      this.rooms.forEach((r, i) => r.classList.toggle("on", i + 1 === this.depth));
      this.root.dataset.depth = this.depth;
    }

    /* ---- light and depth ---- */
    /** The light follows the dial, except that at Listen the house goes dark while the story plays, and at
     *  Tell it goes down around the lamp while somebody reads. */
    shine() {
      const { at } = this.dial;
      const low = this.dark * Math.max(0, 2 - at) + this.hush * 0.9 * Math.max(0, 1 - Math.abs(at - 2));
      paint(this.root, at - low, deck.moods[deck.page] ?? "Wonder", this.hush);
    }
    dim() {
      this.undim?.();
      const [dark, hush] = [this.dark, this.hush];
      const [a, b] = [+deck.playing, +!!take];
      if (a === dark && b === hush) return;
      this.undim = glide(0, 1, 600, (k) => {
        this.dark = dark + (a - dark) * k;
        this.hush = hush + (b - hush) * k;
        this.shine();
      });
    }
    room() {
      return this.rooms[this.depth - 1];
    }
    /** Where the picture and the play key are on screen now, moving or not. */
    marks() {
      return [this.ghost ?? this.page, this.play].map((el) => el.getBoundingClientRect());
    }
    show(depth, from) {
      if (depth === this.depth && !from) return;
      from ??= this.marks();
      this.ghost = this.ghost?.remove();
      this.depth = depth;
      if (this === hand) deck.solo = depth === 2;
      this.stand();
      this.dial.label(depth);
      this.hold = false;
      this.draw();
      if (depth === 3) this.cards.get(at)?.scrollIntoView({ block: "nearest" });
      depth === 3 ? this.fly(from[0]) : this.travel(this.page, from[0]);
      this.travel(this.play, from[1]);
      if (depth === 4) this.aim(0);
      this.state();
    }
    /** Put an element in a slot; travel() then lets it glide there from where it was. */
    place(el, slot) {
      if (!slot || el.parentNode === slot) return;
      const focused = document.activeElement === el;
      el.getAnimations().forEach((a) => a.cancel());
      slot.prepend(el);
      if (focused) el.focus({ preventScroll: true });
    }
    travel(el, from, more) {
      el.getAnimations().forEach((a) => a.cancel());
      const to = el.getBoundingClientRect();
      if (!from.width || !to.width || still.matches) return;
      return el.animate(
        [{ transformOrigin: "0 0", transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.width / to.width})` }, { transformOrigin: "0 0", transform: "none" }],
        { duration: 430, easing: EASE, ...more },
      );
    }
    /** The board scrolls and would cut the picture off, so a copy flies over it and lands on the card. */
    fly(from) {
      const to = this.page.getBoundingClientRect();
      const view = $(".view", this.root).getBoundingClientRect();
      if (!from.width || !to.width || still.matches) return;
      this.flat();
      const ghost = (this.ghost = this.page.cloneNode(true));
      ghost.setAttribute("aria-hidden", "true");
      ghost.classList.add("ghost");
      Object.assign(ghost.style, { left: to.x - view.x + "px", top: to.y - view.y + "px", width: to.width + "px" });
      $(".view", this.root).append(ghost);
      this.travel(ghost, from, { endDelay: 90 }).onfinish = () => {
        ghost.remove();
        if (this.ghost === ghost) this.ghost = undefined;
      };
    }

    /* ---- drawing: everything on screen, from the story ---- */
    /** prev is the page that was up, when the story moved on by itself or by a key. */
    draw(prev) {
      const { root, depth } = this;
      const list = deck.story.pages;
      const p = list[deck.page];
      root.classList.toggle("blank", !p);
      if (this.title !== document.activeElement) this.title.value = story.metadata.title;
      put($(".book", root), story.metadata.title);
      put($(".live", root), take ? `Recording page ${num(deck.reading)}` : "");
      const [back, on] = [$(".undo", root), $(".redo", root)];
      put($("span", back), take ? "Stop, and keep nothing" : past.at(-1)?.label ?? "");
      back.hidden = !past.length && !take;
      on.hidden = !future.length || !!take;
      put($(".blanker", root), hasStar() ? "Start with a blank tape" : "Bring the star back");
      // a child is not asked to finish before there is something to finish
      $(".finish", root).hidden = !p || (depth === 2 && !deck.yours.some(Boolean) && deck.page < list.length - 1);
      const words = $("[data-words]", this.room());
      if (words && words.from !== p) {
        words.from = p;
        words.innerHTML = p?.text ? Deck.words(p) : "";
      }
      [null, null, this.tell, this.arrange, this.direct, this.build][depth]?.call(this, p ?? EMPTY);
      this.place(this.page, depth === 3 ? $("[data-slot=page]", this.cards.get(p?.id) ?? this.root) : $("[data-slot=page]", this.room()));
      this.place(this.play, $("[data-slot=play]", depth > 2 ? this.bar : this.room()));
      this.leaf(p ?? EMPTY, prev);
      $(".yours", this.page).toggleAttribute("hidden", !p?.yours);
      this.play.disabled = !p;
      this.shine();
      this.say(deck.playing || !p ? deck.word : wordAt(deck.pos));
      this.fit();
      this.tick();
    }

    /** Set the words as large as their space allows. When the smallest size is still too tall, the picture
     *  makes room, and only then do the words scroll. The sizes are in the style sheet. */
    fit() {
      const box = $(".fit", this.room());
      if (!box) return;
      const words = $(".words", box);
      const css = getComputedStyle(box);
      const [lo, hi, spare] = ["--lo", "--hi", "--spare"].map((n) => +css.getPropertyValue(n));
      const was = this.page.getBoundingClientRect();
      const room = this.room().style;
      room.setProperty("--give", "0px");
      const pads = [box, words.parentNode].slice(0, words.parentNode === box ? 1 : 2).map((el) => getComputedStyle(el));
      const edge = pads.reduce((sum, c) => sum + parseFloat(c.paddingTop) + parseFloat(c.paddingBottom), 0);
      const over = (size) => {
        box.style.setProperty("--fs", size + "px");
        return words.offsetHeight + 4 + edge - box.clientHeight; // 4 for the tail of a g on the last line
      };
      let [a, b] = [lo, hi];
      if (over(hi) <= 0) a = hi;
      else while (b - a > 0.5) over((a + b) / 2) <= 0 ? (a = (a + b) / 2) : (b = (a + b) / 2);
      const short = over(a);
      if (short > 0 && spare) room.setProperty("--give", `${Math.min(spare, Math.ceil(short))}px`);
      if (this.fitted === this.depth && !this.page.getAnimations().length && Math.abs(was.width - this.page.offsetWidth) > 1) this.travel(this.page, was, { duration: 300 });
      this.fitted = this.depth;
    }

    /** Show a page's picture. When the story moves by one the leaf turns, from wherever a finger, or a turn
     *  that was still under way, left it. Quick presses keep several leaves in the air, as in a real book. */
    leaf(p, prev) {
      if (this.leafed === printed(p)) return;
      this.leafed = printed(p);
      const by = prev === undefined ? 0 : deck.page - prev;
      const held = this.lifted?.by === by && this.lifted;
      if (this.lifted && !held) this.lay();
      this.lifted = null;
      const old = this.top();
      const above = by < 0 && old.nextElementSibling; // the page we go back to may still be on its way out
      const next = (this.up = held ? held.other : above?.what === this.leafed ? above : sheet(p));
      if (Math.abs(by) !== 1 || this.depth === 3 || still.matches) return void $(".leaves", this.page).replaceChildren(next);
      const leaf = by > 0 ? old : next;
      const from = getComputedStyle(leaf).transform || SHUT;
      leaf.getAnimations().forEach((a) => a.cancel());
      next.style.transform = "";
      if (!next.isConnected) by > 0 ? old.before(next) : old.after(next);
      const clear = () => {
        while (next.previousSibling) next.previousSibling.remove(); // covered
      };
      const more = { duration: held ? 340 : 560, easing: held ? EASE : "cubic-bezier(.5,.05,.4,1)" };
      if (by > 0) clear(), (old.animate([{ transform: from }, { transform: SHUT }], { ...more, fill: "forwards" }).onfinish = () => old.remove());
      else next.animate([{ transform: from }, { transform: "none" }], more).onfinish = clear;
    }
    /** The leaf of the page that is up. */
    top() {
      return (this.up ??= $(".leaf", this.page));
    }
    /** The same, lying flat and alone: turns that were under way are over. */
    flat() {
      const up = this.top();
      if (up.parentNode.children.length > 1) up.parentNode.replaceChildren(up);
      up.getAnimations().forEach((a) => a.cancel());
      up.style.transform = "";
      return up;
    }
    /** Lift a leaf with a finger: f is how far across, -1 to 1. Forward it uncovers the next page, back it comes down on this one. */
    lift(f) {
      const by = -Math.sign(f);
      if (this.lifted && this.lifted.by !== by) this.lay();
      const p = deck.story.pages[deck.page + by];
      if (!by || !p || still.matches) return;
      if (!this.lifted) {
        const under = this.flat();
        const other = sheet(p);
        by > 0 ? under.before(other) : under.after(other);
        this.lifted = { by, under, other, moving: by > 0 ? under : other };
      }
      const open = Math.min(1, Math.abs(f) * 1.25);
      this.lifted.moving.style.transform = `rotateY(${-105 * (by > 0 ? open : 1 - open)}deg)`;
    }
    /** Let a lifted leaf fall back. */
    lay() {
      const { by, moving, other } = this.lifted ?? {};
      this.lifted = null;
      if (!moving) return;
      const from = moving.style.transform;
      moving.style.transform = "";
      moving.animate([{ transform: from }, { transform: by > 0 ? "none" : SHUT }], { duration: 240, easing: EASE, fill: "forwards" }).onfinish = (e) => (other.remove(), e.target.cancel());
    }

    /** Words light up; the same words are blocks on the timeline. */
    say(word) {
      if (story.settings?.readAlongHighlight === false) word = Infinity; // the file asks for words that stay still
      const words = $("[data-words]", this.room());
      if (words) Deck.light(words, word);
      const lit = words && $(".now", words);
      const box = lit?.closest(".read, .listen .fit");
      if (box && box.scrollHeight > box.clientHeight) box.scrollTop += lit.getBoundingClientRect().y - box.getBoundingClientRect().y - box.clientHeight * 0.4;
      this.spoken?.classList.remove("now");
      this.spoken = this.depth === 4 ? this.clips.get(at)?.children[1].children[word] : null;
      this.spoken?.classList.add("now");
    }

    tick() {
      const p = deck.story.pages[deck.page];
      const len = p ? deck.length() : 1;
      const ring = $(".ring", this.play);
      const part = (t) => ((t / len) * 100).toFixed(2);
      $(".done", ring).style.strokeDasharray = `${part(Math.min(len, p && !take ? deck.pos : 0))} 100`;
      $(".rest", ring).style.strokeDasharray = p ? `0 ${part(LEAD + p.voice)} ${part(p.pause)} 100` : "0 100";
      if (this.depth !== 4) return;
      const now = p ? deck.time : 0;
      put($("[data-time]", this.root), `${clock(now)}.${Math.floor((now * 10) % 10)}`);
      put($("[data-total]", this.root), p ? `of ${clock(deck.total)}, page ${deck.page + 1}` : "");
      $(".needle", this.root).style.transform = `translateX(${(now * this.s).toFixed(1)}px)`;
      const head = $(".needle b", this.root);
      head.setAttribute("aria-valuemax", deck.total.toFixed(1));
      head.setAttribute("aria-valuenow", now.toFixed(1));
      head.setAttribute("aria-valuetext", p ? `${clock(now)}, page ${deck.page + 1}` : "The tape is blank");
      $(".here", this.root).style.left = `${(now / (deck.total || 1)) * 100}%`;
      $(".meter", this.root).style.transform = `scaleX(${Math.min(1, deck.level() * mixed().voice).toFixed(2)})`;
      if (deck.playing || take) this.follow();
    }

    /** What the keys look like while something is playing or somebody is reading. */
    state() {
      const on = !take && (deck.playing || deck.loading);
      const { play, root, depth } = this;
      play.classList.toggle("playing", on);
      play.classList.toggle("stopping", !!take && depth !== 2);
      play.setAttribute("aria-label", take ? "Stop, I am done" : on ? "Pause" : depth === 2 ? "Hear this page" : "Play the story");
      root.classList.toggle("sounding", on);
      root.classList.toggle("taking", !!take);
      this.dim();
    }
    /** While somebody reads: the ring follows the voice, and the lanes draw it as it comes. */
    live() {
      if (this.depth === 2 && !still.matches) $(".swell", this.root).style.transform = `scale(${1.1 + take.heard.at(-1)[1] * 0.34})`;
      if (this.depth !== 4) return;
      const p = deck.story.pages[deck.page];
      const clip = this.clips.get(p.id);
      const peaks = Array(Math.ceil(p.voice * 14)).fill(0);
      for (const [t, v] of take.heard) peaks[Math.min(peaks.length - 1, Math.floor(t * 14))] = Math.max(v, peaks[Math.min(peaks.length - 1, Math.floor(t * 14))]);
      this.size(clip, p);
      this.trace(clip, peaks);
      this.rule();
      this.tick();
    }

    /** News from the other side arrives on a paper slip. */
    hear(text) {
      const slip = $(".slip", this.root);
      const fresh = !slip.classList.contains("up");
      put(slip, text);
      slip.classList.add("up");
      clearTimeout(this.resting);
      this.resting = setTimeout(() => slip.classList.remove("up"), 3600);
      if (fresh && !still.matches) slip.animate([{ transform: "translateY(16px) rotate(1.5deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 360, easing: EASE });
    }

    /** What changed gives a small hop, so the eye finds it. Once per edit, not once per letter. */
    hop(tag) {
      if (still.matches || (tag && tag === this.hopped)) return;
      this.hopped = tag;
      const what = tag === "title" && this.depth > 2 ? this.title : [null, $(".listen .words", this.root), $(".read", this.root), this.cards.get(at), this.clips.get(at), null][this.depth];
      what?.animate([{ transform: "none" }, { transform: `translateY(${this.depth === 4 ? -6 : -10}px)`, easing: "ease-in" }, { transform: "none" }], { duration: 420, easing: "ease-out" });
    }

    /* ---- Tell ---- */
    tell(p) {
      const list = deck.story.pages;
      const empty = !p.id;
      $(".snap", this.root).hidden = !!p.pic || p.plain;
      put($(".shoot b", this.root), empty ? "Take the first picture" : "Take the picture");
      put($(".choose", this.root), empty ? "Choose pictures" : "Choose a picture");
      $(".read", this.root).classList.toggle("mute", !p.text);
      if (!empty && !p.text) $(".read .words", this.root).textContent = `No words yet. ${p.pic ? "Look at the picture and tell it your way." : "Tell it your way."}`;
      use($(".rec use", this.root), take ? "#i-stop" : "#i-mic");
      put($(".rec .sr", this.root), take ? "Stop, I am done" : "Record this page");
      const matters = !!(take || asking || said || p.stale);
      this.root.classList.toggle("speaking", matters);
      put(
        $(".told span", this.root),
        take ? "Listening. Press again when you are done."
          : asking ? "Getting the microphone ready."
          : said ||
            (p.stale ? "The words have changed since this was read. Read it again, or keep it."
              : p.yours ? "This page has your voice."
                : p.sound ? "A computer reads this page for now. Press, and read it in your own voice."
                  : "Nobody has read this page yet. Press the red key, and tell it."),
      );
      $(".agree", this.root).hidden = !!take || asking || !!said || !p.stale;

      // the strip under the picture: one edge for each page, the one that is up standing proud
      const edges = $(".edges", this.root);
      edges.hidden = list.length < 2;
      edges.innerHTML = list.map((x, i) => `<i class="${i === deck.page ? "up" : ""}">${x.yours ? YOURS : ""}</i>`).join("");
      edges.setAttribute("aria-valuemax", list.length);
      edges.setAttribute("aria-valuenow", deck.page + 1);
      edges.setAttribute("aria-valuetext", `Page ${deck.page + 1} of ${list.length}${p.yours ? ", in your voice" : ""}`);

      // after the last page: another picture for a tape somebody is making, or the first one again
      const next = list[deck.page + 1];
      const again = !next && list.length > 1 && (!p.pic || p.pic.house);
      this.onward = next ? deck.page + 1 : again ? 0 : null;
      const shown = list[this.onward];
      const what = shown ? picture(shown, true) : '<svg viewBox="0 0 120 120" aria-hidden="true"><use href="#album"/></svg><svg class="more" aria-hidden="true"><use href="#i-camera"/></svg>';
      if (this.peeked !== what) $(".peek", this.root).innerHTML = this.peeked = what;
      put($(".next b", this.root), next ? "Next picture" : again ? "First picture" : "Take the next picture");
      $(".also", this.root).hidden = !again;
    }

    /* ---- Arrange ---- */
    arrange() {
      const { wall, cards, folded } = this;
      const list = deck.story.pages;
      const rows = [];
      let scene; // the id of the page that opened the scene we are in
      const here = `${at} ${deck.page}`; // the page that is up opens its scene, also when it moves into another one
      if (this.upped !== here) for (const p of list) (p.scene !== undefined && (scene = p.id)), p.id === at && folded.delete(scene);
      this.upped = here;
      scene = undefined;
      for (const [i, p] of list.entries()) {
        if (p.scene !== undefined) rows.push(this.scene(p, list, i)), (scene = p.id);
        if (!cards.has(p.id)) cards.set(p.id, this.card(p.id));
        this.fillCard(cards.get(p.id), p, i);
        if (!folded.has(scene)) rows.push(cards.get(p.id));
      }
      this.adder ||= this.wireAdder();
      put($("b", this.adder), list.length ? "Add pictures" : "Add the first pictures");
      this.tip ||= html(`<li class="tip"><p></p></li>`);
      const finger = matchMedia("(pointer: coarse)").matches;
      put($("p", this.tip), list.length ? (finger ? "Press and hold a picture, then drag it to move the page." : "Drag a picture to move its page. On a keyboard, hold Shift and press an arrow.") : finger ? "Choose as many as you like. Each one becomes a page." : "Or drop your pictures here, as many as you like.");
      rows.push(this.adder, this.tip);
      $(".mini", this.root).hidden = !list.length;
      if (rows.length === wall.children.length && rows.every((r, i) => wall.children[i] === r)) return;
      const was = this.seats();
      const focused = wall.contains(document.activeElement) && document.activeElement;
      $$(":scope > li", wall).forEach((li) => rows.includes(li) || li.remove());
      rows.forEach((li, i) => wall.children[i] !== li && wall.insertBefore(li, wall.children[i] ?? null));
      if (focused && focused !== document.activeElement) focused.focus({ preventScroll: true });
      this.reseat(was);
    }
    /** Where every card is now, so that reseat() can let each one glide to where it ends up. */
    seats() {
      return new Map([...this.wall.children].map((li) => [li, li.getBoundingClientRect()]));
    }
    reseat(was) {
      if (still.matches || !was.size) return;
      for (const li of this.wall.children) {
        if (li.classList.contains("held")) continue;
        const a = was.get(li);
        const b = li.getBoundingClientRect();
        if (!a) li.animate([{ transform: "scale(.9)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 300, easing: EASE });
        else if (a.width && (a.x !== b.x || a.y !== b.y || a.width !== b.width))
          li.animate([{ transformOrigin: "0 0", transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) scale(${a.width / b.width})` }, { transformOrigin: "0 0", transform: "none" }], { duration: 340, easing: EASE });
      }
    }
    /** Bring a page's card into sight, inside the board only. */
    find(id) {
      this.cards.get(id)?.scrollIntoView({ block: "nearest", behavior: still.matches ? "auto" : "smooth" });
    }
    wireAdder() {
      const li = html(`<li class="add"><button class="many" type="button"><svg aria-hidden="true"><use href="#i-plus"/></svg><b></b></button><button class="wordy" type="button">Add a page of words</button></li>`);
      $(".many", li).onclick = async () => (await mount(await pick({ many: true })), this.find(at));
      $(".wordy", li).onclick = () => (seal(), addPages([null]), this.write(at));
      return li;
    }
    /** Take a page out. Somebody on the keyboard goes on from the card that has its place now. */
    out(id) {
      const i = spot(id);
      seal();
      takeOut(id);
      if (!keyed) return;
      const next = story.pages[Math.min(i, story.pages.length - 1)];
      (next ? $(".pic", this.cards.get(next.id)) : $(".many", this.adder)).focus();
    }
    /** Put the cursor in the words of a page. */
    write(id) {
      this.find(id);
      $("textarea", this.cards.get(id)).focus({ preventScroll: true });
    }
    /** The heading of a scene. Folded, it holds its pages in a small fan. */
    scene(p, list, i) {
      let li = this.scenes.get(p.id);
      if (!li) {
        li = html(`<li class="scene"><button class="fold" type="button"><svg aria-hidden="true"><use href="#i-fold"/></svg></button><input type="text" aria-label="Name of the scene" placeholder="Name this scene" autocomplete="off"><span class="fan" aria-hidden="true"></span><span class="count"></span><button class="cut" type="button">Take the divider out</button></li>`);
        const input = $("input", li);
        input.oninput = () => setScene(p.id, input.value);
        input.onblur = seal;
        input.onkeydown = (e) => void (e.key === "Enter" && input.blur());
        $(".cut", li).onclick = () => (seal(), setScene(p.id, undefined));
        $(".fold", li).onclick = () => this.fold(p.id);
        this.scenes.set(p.id, li);
      }
      const end = list.findIndex((x, k) => k > i && x.scene !== undefined);
      const inside = list.slice(i, end < 0 ? undefined : end);
      const shut = this.folded.has(p.id);
      li.classList.toggle("shut", shut);
      $(".fold", li).setAttribute("aria-expanded", !shut);
      $(".fold", li).setAttribute("aria-label", `${shut ? "Open" : "Fold"} the scene ${p.scene || "without a name"}`);
      put($(".count", li), `${inside.length} ${inside.length > 1 ? "pages" : "page"}`);
      const fan = shut ? inside.slice(0, 8).map((x) => `<i>${picture(x, true)}</i>`).join("") : "";
      if (li.fan !== fan) $(".fan", li).innerHTML = li.fan = fan;
      if ($("input", li).value !== p.scene) $("input", li).value = p.scene;
      return li;
    }
    fold(id) {
      if (this.folded.delete(id)) return this.draw();
      this.folded.add(id);
      const list = story.pages;
      const from = spot(id);
      const end = list.findIndex((x, k) => k > from && x.scene !== undefined);
      const to = end < 0 ? list.length : end;
      // the page that is up stays in sight, so it moves out of a scene that folds
      if (deck.page >= from && deck.page < to && (from || end > 0)) deck.go(from ? from - 1 : to);
      this.draw();
    }
    card(id) {
      const li = html(`<li class="card">
        <div class="mount">
          <button class="pic" type="button" aria-keyshortcuts="Shift+ArrowLeft Shift+ArrowRight"><span class="thumb"></span><span class="slot" data-slot="page"></span><span class="lack"><svg aria-hidden="true"><use href="#i-camera"/></svg>Needs a picture</span></button>
          <svg class="yours" aria-hidden="true"><use href="#i-yours"/></svg>
          <button class="more" type="button" aria-haspopup="true"><svg aria-hidden="true"><use href="#i-more"/></svg></button>
          <button class="take" type="button"><svg aria-hidden="true"><use href="#i-out"/></svg></button>
        </div>
        <div class="foot"><b class="num"></b><button class="feel" type="button" aria-haspopup="true"><svg aria-hidden="true"><use/></svg><span></span></button></div>
        <div class="lines"><p aria-hidden="true"></p><textarea rows="3" spellcheck="true"></textarea></div>
        <button class="need" type="button"><svg aria-hidden="true"><use href="#i-mic"/></svg><span></span></button>
      </li>`);
      li.id_ = id;
      const pic = $(".pic", li);
      pic.onclick = async () => {
        deck.go(spot(id));
        const p = deck.story.pages[deck.page];
        if (!p.pic && !p.plain) mount(await pick({}), { id });
      };
      pic.onkeydown = (e) => {
        const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
        if (!by) return;
        e.preventDefault();
        e.stopPropagation();
        if (e.shiftKey) return movePage(id, spot(id) + by), seal(), this.find(id);
        const next = story.pages[spot(id) + by];
        if (next) deck.go(spot(next.id)), $(".pic", this.cards.get(next.id)).focus(), this.find(next.id);
      };
      $(".take", li).onclick = (e) => once(e) && this.out(id); // the next card slides under the pointer
      $(".more", li).onclick = (e) => (deck.go(spot(id)), more(e.currentTarget, id));
      $(".feel", li).onclick = (e) => feel(e.currentTarget, id);
      $(".need", li).onclick = () => (deck.pause(), deck.go(spot(id)), this.dial.turn(2));
      this.wireWords($(".lines", li), () => id);
      return li;
    }
    /** Words that are edited where they stand. The field grows while somebody types. */
    wireWords(lines, id) {
      const area = $("textarea", lines);
      const grow = () => {
        area.style.height = "0";
        area.style.height = area.scrollHeight + "px";
      };
      area.onfocus = () => {
        deck.pause();
        if (at !== id()) deck.go(spot(id()));
        grow();
      };
      area.oninput = () => (setWords(id(), area.value), grow());
      area.onblur = () => (seal(), (area.style.height = ""), (area.scrollTop = 0));
      area.onkeydown = (e) => void (e.key === "Escape" && area.blur());
    }
    fillCard(li, p, i) {
      const [pic, area, n] = [$(".pic", li), $("textarea", li), i + 1];
      const what = picture(p, true);
      if (li.what !== what) $(".thumb", li).innerHTML = li.what = what;
      const heard = !!take && p.id === deck.reading;
      const [up, need] = [i === deck.page, heard ? "Listening" : needs(p)];
      li.classList.toggle("cur", up);
      up ? pic.setAttribute("aria-current", "page") : pic.removeAttribute("aria-current");
      const about = [`Page ${n} of ${story.pages.length}`, p.yours && "In your voice", need, p.text].filter(Boolean).join(". ");
      pic.setAttribute("aria-label", p.pic || p.plain ? about : `Add a picture to page ${n}. ${need}`);
      $(".lack", li).hidden = !!p.pic || p.plain;
      $(".yours", li).toggleAttribute("hidden", !p.yours);
      put($(".num", li), String(n));
      for (const [key, say] of [[".take", `Take page ${n} out`], [".more", `More for page ${n}`]]) {
        $(key, li).setAttribute("aria-label", say);
        $(key, li).title = say;
      }
      area.setAttribute("aria-label", `Words on page ${n}`);
      // a page told before it was written down does not need words, but there is a place for them
      area.placeholder = p.sound ? "Write down what was said" : "Needs words";
      retype(area, p.text);
      put($(".lines p", li), p.text);
      const key = $(".need", li);
      key.hidden = !!p.sound && !p.stale && !heard;
      put($("span", key), heard ? "Listening" : p.stale ? "Read it again" : "Needs a voice");
      this.mood($(".feel", li), p, n);
      $(".feel svg", li).style.color = MOODS[p.mood] ?? QUIET;
    }
    /** What the key for a page's music says. */
    mood(key, p, n) {
      use($("use", key), `#m-${p.mood ?? "none"}`);
      put($("span", key), p.mood ?? "No music");
      key.setAttribute("aria-label", `Page ${n} ${p.mood ? `feels like ${p.mood}` : "has no music"}. Change it`);
    }

    /* ---- Direct ---- */
    direct(p) {
      const list = deck.story.pages;
      const lane = $(".clips", this.root);
      const clips = list.map((p, i) => {
        if (!this.clips.has(p.id)) this.clips.set(p.id, this.clip(p.id));
        const clip = this.clips.get(p.id);
        clip.classList.toggle("cur", i === deck.page);
        clip.classList.toggle("end", i === list.length - 1);
        if (clip.drawn !== p || clip.heard !== p.sound?.buffer || clip.nth !== i) this.fillClip(clip, p, i);
        return clip;
      });
      if (clips.length !== lane.children.length || clips.some((c, i) => lane.children[i] !== c)) lane.replaceChildren(...clips);

      const area = $(".desk textarea", this.root);
      retype(area, p.text);
      area.setAttribute("aria-label", `Words on page ${deck.page + 1}`);
      put($(".rec-here span", this.root), take ? "Stop, I am done" : `${p.yours || p.stale ? "Read" : "Record"} page ${deck.page + 1}${p.yours || p.stale ? " again" : ""}`);
      use($(".rec-here use", this.root), take ? "#i-stop" : "#i-mic");

      const mix = mixed();
      for (const [name, v] of Object.entries(mix)) {
        const input = $(`[data-mix=${name}]`, this.root);
        if (Math.round(input.value) !== Math.round(v * 100)) input.value = v * 100;
        input.style.setProperty("--v", v);
        put($("output", input.parentNode), v ? String(Math.round(v * 100)) : "Off");
        $("[data-mute]", input.parentNode).setAttribute("aria-pressed", !v);
        lane.style.setProperty(`--${name}-level`, Math.max(0.04, v));
      }

      $(".strips", this.root).innerHTML = list.map((p, i) => `<i class="${i === deck.page ? "up" : ""}" style="flex-grow:${deck.length(i).toFixed(2)};background-color:${p.pic?.tint ?? "#b4495f"}">${p.pic ? picture(p, true) : ""}</i>`).join("");
      const staged = list.some((p) => p.scene !== undefined);
      this.lanes.classList.toggle("staged", staged);
      const starts = list.flatMap((p, i) => (p.scene !== undefined ? [i] : []));
      $(".flags", this.root).innerHTML = starts.map((i, k) => `<b style="--at:${deck.offset(i).toFixed(2)};--for:${(deck.offset(starts[k + 1] ?? list.length) - deck.offset(i)).toFixed(2)}"><span>${esc(list[i].scene || "A scene")}</span></b>`).join("");
      this.aim();
    }
    clip(id) {
      const clip = html(`<div class="clip">
        <div class="t-pic"></div>
        <div class="t-words" aria-hidden="true"></div>
        <div class="t-voice"><svg preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor"/></svg><i class="gap"></i><button class="t-rec" type="button"><svg aria-hidden="true"><use href="#i-mic"/></svg><span></span></button><b class="grip" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="6"><em></em></b></div>
        <div class="t-mel"><svg preserveAspectRatio="none" aria-hidden="true"><path/></svg><button type="button" aria-haspopup="true"><svg aria-hidden="true"><use/></svg><span></span></button></div>
        <div class="t-chime"><span></span><svg aria-hidden="true"><use href="#i-bell"/></svg></div>
      </div>`);
      const grip = $(".grip", clip);
      const wait = () => read(story.pages[spot(id)]).pause;
      let pull = null;
      grip.onpointerdown = (e) => {
        if (e.button) return;
        e.stopPropagation();
        grip.setPointerCapture(e.pointerId);
        pull = { x: e.clientX, from: wait() };
        this.hold = true; // the lanes keep their scale until the pointer has left them
        grip.classList.add("pulled");
      };
      grip.onpointermove = (e) => pull && setPause(id, pull.from + (e.clientX - pull.x) / this.s);
      grip.onpointerup = grip.onpointercancel = () => {
        if (!pull) return;
        pull = null;
        grip.classList.remove("pulled");
        seal();
        // the end of the voice is next, so Space plays straight into the wait
        const p = read(story.pages[spot(id)]);
        if (!deck.playing && !take) deck.seek(deck.offset(spot(id)) + LEAD + Math.max(0, p.voice - 1.5));
        if (!this.lanes.matches(":hover")) this.release();
      };
      grip.onblur = seal;
      grip.onkeydown = (e) => {
        const by = { ArrowLeft: -0.1, ArrowDown: -0.1, ArrowRight: 0.1, ArrowUp: 0.1, PageUp: 1, PageDown: -1 }[e.key];
        if (!by) return;
        e.preventDefault();
        e.stopPropagation();
        setPause(id, wait() + by);
      };
      $(".t-mel button", clip).onclick = (e) => feel(e.currentTarget, id);
      $(".t-rec", clip).onclick = () => (take || deck.go(spot(id)), record());
      return clip;
    }
    /** One page of the timeline. */
    fillClip(clip, p, i) {
      Object.assign(clip, { drawn: p, heard: p.sound?.buffer, nth: i });
      clip.classList.toggle("mine", p.yours || (!!take && p.id === deck.reading));
      clip.classList.toggle("unread", !p.sound && !(take && p.id === deck.reading));
      clip.classList.toggle("stale", p.stale);
      const pic = $(".t-pic", clip);
      pic.innerHTML = picture(p, true);
      pic.style.backgroundColor = p.pic?.tint ?? "";
      const spoken = p.tokens.filter(([, w]) => w >= 0);
      // a word is only written where it fits, close up; the pointer finds the others
      $(".t-words", clip).innerHTML = p.words.map(([a, b], w) => {
        const word = esc(spoken[w][0]);
        return `<i title="${word}" style="--a:${a.toFixed(3)};--d:${Math.max(0.1, b - a).toFixed(2)}">${(b - a) * 150 > word.length * 7.6 + 9 ? word : ""}</i>`;
      }).join("");
      put($(".t-rec span", clip), p.stale ? "Read again" : "Record");
      $(".t-rec", clip).setAttribute("aria-label", p.stale ? `Read page ${i + 1} again` : `Record page ${i + 1}`);
      this.size(clip, p);
      const n = Math.max(20, Math.round(p.voice * 14));
      this.trace(clip, (p.sound && deck.peaks(i, n)) || []);
      const grip = $(".grip", clip);
      grip.setAttribute("aria-valuenow", p.pause);
      grip.setAttribute("aria-valuetext", secs(p.pause));
      grip.setAttribute("aria-label", `Wait after page ${i + 1}`);
      put($("em", grip), secs(p.pause));
      put($(".t-chime span", clip), secs(p.pause));
      const mood = $(".t-mel button", clip);
      this.mood(mood, p, i + 1);
      mood.title = p.mood ?? "No music";
    }
    /** How long a page is, and the melody over it: full before and after the voice, a quarter as strong under it. */
    size(clip, p) {
      const len = LEAD + p.voice + p.pause + 0.75;
      for (const [k, v] of Object.entries({ len, voice: p.voice, rest: p.pause, tint: MOODS[p.mood] ?? QUIET })) clip.style.setProperty("--" + k, v);
      const [H, low, a, b] = [100, 24, LEAD - 0.15, LEAD + p.voice];
      const voiced = p.sound || take?.page.id === p.id;
      const top = (t) => {
        const under = voiced ? clamp((t - a) / 0.7, 0, 1) * (1 - clamp((t - b) / 0.7, 0, 1)) : 0;
        const ease = under * under * (3 - 2 * under);
        return H - (H - 4 - (H - low - 4) * ease) * (0.93 + 0.07 * Math.sin(t * 5.2 + p.id));
      };
      const d = [`M0 ${H}`];
      for (let k = 0, n = Math.ceil(len * 6); k <= n; k++) d.push(`L${((k / n) * len).toFixed(2)} ${top((k / n) * len).toFixed(1)}`);
      $(".t-mel > svg", clip).setAttribute("viewBox", `0 0 ${len.toFixed(2)} ${H}`);
      $(".t-mel > svg path", clip).setAttribute("d", p.mood ? d.join("") + `L${len.toFixed(2)} ${H}z` : "");
    }
    /** The voice, drawn from its loudness. */
    trace(clip, peaks) {
      $(".t-voice svg", clip).setAttribute("viewBox", `0 0 ${Math.max(1, peaks.length)} 100`);
      $(".t-voice path", clip).setAttribute("d", peaks.map((v, k) => `M${k + 0.12} ${(50 - v * 48 - 1).toFixed(1)}h.76v${(v * 96 + 2).toFixed(1)}h-.76z`).join(""));
    }

    /* ---- the camera over the lanes ---- */
    /** How many pixels a second gets, and how far along the lanes are. x is null when the playhead decides. */
    frame() {
      const wide = this.root.clientWidth;
      const zoom = this.zoom ?? (wide < 1000 ? "page" : "all"); // half a screen starts on the page that is up
      const room = this.reel.clientWidth - 24;
      const all = Math.min(60, room / Math.max(1, deck.total));
      const least = wide < 620 ? Math.max(10, all) : all; // a phone keeps it wide enough to touch, and scrolls
      if (zoom === "all") return { zoom, s: least, x: least === all ? 0 : null };
      if (zoom !== "page" || !story.pages.length) return { zoom, s: zoom === "close" ? 150 : clamp(+zoom || least, all, 240), x: null };
      const len = deck.length();
      const s = clamp((room * 0.8) / len, least, 150);
      return { zoom, s, x: Math.max(0, deck.offset(deck.page) * s - (room - len * s) / 2) };
    }
    aim(ms = 340) {
      if (this.depth !== 4 || !this.reel.clientWidth) return;
      if (this.hold || take) return this.rule(), this.tick();
      const { zoom, s, x } = this.frame();
      for (const b of $$("[data-zoom]", this.root)) b.setAttribute("aria-pressed", b.dataset.zoom === zoom);
      this.lanes.classList.toggle("zoomed", zoom !== "all");
      const [s0, x0] = [this.s, this.reel.scrollLeft];
      const lead = clamp(deck.time * s0 - x0, 0, this.reel.clientWidth * 0.75); // the playhead stays where it is on screen
      const end = x ?? Math.max(0, deck.time * s - lead);
      this.aimed?.();
      const set = (k) => {
        this.s = s0 + (s - s0) * k;
        const tape = $(".tape", this.root);
        tape.style.setProperty("--s", this.s + "px");
        tape.classList.toggle("legible", this.s > 100);
        this.rule();
        this.reel.scrollLeft = x0 + (end - x0) * k;
        this.tick();
        this.window();
      };
      if (!ms || (Math.abs(s - s0) < 0.01 && Math.abs(end - x0) < 1)) set(1);
      else this.aimed = glide(0, 1, ms, set);
    }
    release() {
      if (!this.hold) return;
      this.hold = false;
      this.aim();
    }
    rule() {
      const by = [0.5, 1, 2, 5, 10, 15, 30, 60, 120].find((n) => n * this.s >= 62) ?? 120;
      const marks = [];
      for (let t = 0; t < deck.total - 34 / this.s; t += by) marks.push(`<i style="left:${(t * this.s).toFixed(1)}px">${clock(t)}${by < 1 ? `.${(t * 10) % 10}` : ""}</i>`);
      const text = marks.join("");
      if (this.ruled !== text) $(".ruler", this.root).innerHTML = this.ruled = text;
    }
    /** The part of the tape the lanes show, on the small picture of all of it. */
    window() {
      const all = Math.max(1, deck.total * this.s);
      const frame = $(".frame", this.root).style;
      frame.left = `${clamp(this.reel.scrollLeft / all, 0, 1) * 100}%`;
      frame.width = `${clamp(this.reel.clientWidth / all, 0.02, 1) * 100}%`;
    }
    /** Keep the playhead in sight without touching anything outside the lanes. */
    follow() {
      const x = deck.time * this.s - this.reel.scrollLeft;
      if (!this.hold && (x < 0 || x > this.reel.clientWidth * 0.97)) this.reel.scrollLeft += x - this.reel.clientWidth * 0.12;
    }

    /* ---- Build ---- */
    build() {
      if (this.typed !== story) this.load();
      this.mark();
      this.files();
    }
    /** Put the story in the editor. A half-finished edit is set aside, not lost. */
    load() {
      if (this.typed && this.fault) this.shelve();
      this.typed = story;
      this.drafts = [];
      retype(this.type, print(story));
      this.check(true);
    }
    shelve() {
      this.aside = { base: this.good, mine: this.type.value, story: this.typed };
    }
    /** Read what is in the editor. A story the checker accepts becomes the story, at every depth. */
    check(loading) {
      const text = this.type.value;
      let fault, answers, more = [];
      try {
        this.lines = survey(text);
        const m = JSON.parse(text);
        const no = refuse(m);
        if (no) throw { line: lineOf(no[0], this.lines), text: no[1] };
        answers = report(m, shelf);
        const bad = answers.find((a) => a.level === "FAIL");
        if (bad && !(loading && !m.pages.length)) {
          const lost = bad.text.match(/container: ([^,]+)/)?.[1];
          const path = /metadata\.title/.test(bad.text) ? "metadata.title" : bad.text.match(/pages\[\d+\](?:\.\w+)*|signature\.voiceConsent\[\d+\]|metadata|version|pages/)?.[0] ?? "";
          throw { line: lost ? text.slice(0, text.indexOf(`"${lost}"`)).split("\n").length : lineOf(path, this.lines), text: `${bad.text}.` };
        }
        if (m.pages.length) more = notes(m, this.lines);
        this.good = text;
        this.drafts = [];
        if (!loading) {
          this.typed = m;
          commit(m, { tag: "code" });
          this.typed = story;
        }
      } catch (e) {
        fault = e.text ? e : { line: 1, text: "This prototype cannot read the file as it is now." };
      }
      this.fault = fault?.line;
      this.verdict(fault, answers, more);
      this.ink(text);
    }
    verdict(fault, answers, more) {
      const line = (n) => `<button type="button" data-line="${n}">Line ${n}.</button>`;
      const says = $(".verdict", this.root);
      const [warnings, empty] = [answers?.filter((a) => a.level === "WARN") ?? [], !fault && !story.pages.length];
      const n = warnings.length + more.length;
      says.classList.toggle("wrong", !!fault);
      says.innerHTML = fault ? `${line(fault.line)} ${esc(fault.text)} The story is still on its last good version.`
        : empty ? "<b>Nothing here yet.</b> A tape needs one page before it can be checked."
          : `<b>It passes</b>${n ? `, with ${n === 1 ? "one note" : `${n} notes`}.` : ". Nothing to fix."}`;
      const answer = (a) => `<li class="${a.level}">${esc(a.text)}.</li>`;
      const list = (title, items) => (items.length ? `<h2>${title}</h2><ul>${items.join("")}</ul>` : "");
      $(".answers", this.root).innerHTML = fault || empty ? "" :
        list("The studio’s own notes", [...more.map((a) => `<li class="WARN">${line(a.line)} ${esc(a.text)}</li>`), ...answers.filter((a) => a.ours).map(answer)]) +
        list("The app’s own checker", [...warnings, ...answers.filter((a) => a.level === "PASS")].filter((a) => !a.ours).map(answer));
      $(".kept", this.root).hidden = !this.aside;
      if (!this.aside) return;
      const older = graft(this.aside.base, this.aside.mine, print(story)) === null;
      put($(".kept p", this.root), older ? `It touches the same lines, so it also takes the story back: ${differ(story, this.aside.story)[0].say("again")}.` : "It goes on top of the story as it is now.");
    }
    /** Bring back the edit that was not finished, on top of everything that has happened since. */
    unshelve() {
      const { base, mine } = this.aside;
      this.aside = null;
      this.type.value = graft(base, mine, this.type.value) ?? mine;
      this.check();
      if (this.fault) this.goTo(this.fault);
    }
    /** While the code is broken, putting back means the typing, one stretch at a time, down to the last good file. */
    unslip() {
      retype(this.type, this.drafts.pop() ?? this.good);
      this.check();
    }
    /** Put the cursor on a line. */
    goTo(n) {
      const text = this.type.value.split("\n");
      const k = text.slice(0, n - 1).join("\n").length + (n > 1);
      this.type.focus({ preventScroll: true });
      this.type.setSelectionRange(k + text[n - 1].search(/\S|$/), k + text[n - 1].length);
      this.reveal($$(".ink div", this.root)[n - 1], 0.4);
      this.caret();
    }
    reveal(row, part) {
      const box = $(".code", this.root);
      if (row) box.scrollTo({ left: 0, top: row.offsetTop - box.clientHeight * part, behavior: still.matches ? "auto" : "smooth" });
    }
    /** Colour the code, and mark the page that is up and the line at fault. */
    ink(text = this.type.value) {
      const up = this.fault ? null : this.lines.get(`pages[${deck.page}]`);
      const colour = (s) => esc(s).replace(/(&quot;(?:[^&\\]|\\.|&(?!quot;))*&quot;)(\s*:)?|\b(true|false|null|-?\d[\d.eE+-]*)\b/g, (all, str, colon, word) => (colon ? `<em>${str}</em>${colon}` : str ? `<s>${str}</s>` : `<u>${word}</u>`));
      $(".ink", this.root).innerHTML = text.split("\n").map((s, i) => `<div class="${up && i + 1 >= up[0] && i < up[1] ? "up" : ""}${this.fault === i + 1 ? " bad" : ""}">${colour(s) || " "}</div>`).join("");
    }
    /** Bring the page that is up into view, unless somebody is typing here. */
    mark() {
      const key = `${at} ${deck.page} ${this.type.value.length}`;
      if (this.marked === key) return;
      this.marked = key;
      this.ink();
      if (document.activeElement !== this.type) this.reveal($(".ink .up", this.root), 0.1);
    }
    /** Moving through the code moves through the story. */
    caret() {
      if (this.fault) return;
      const line = this.type.value.slice(0, this.type.selectionStart).split("\n").length;
      const i = story.pages.findIndex((_, k) => {
        const [a, b] = this.lines.get(`pages[${k}]`);
        return line >= a && line <= b;
      });
      if (i >= 0 && i !== deck.page && !deck.playing && !take) deck.go(i);
    }
    files() {
      clearTimeout(this.packing);
      const slug = story.metadata.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "story";
      const row = (name, size, cls, path) => `<li class="${cls}">${path ? `<button type="button" data-path="${esc(path)}">` : "<div>"}<span>${esc(name)}</span><span>${size}</span>${path ? "</button>" : "</div>"}</li>`;
      const draw = (file) => {
        const size = (path) => (file?.assets.has(path) ? kb(file.assets.get(path).length) : "");
        const up = story.pages[spot(at)];
        const asset = (path) => row(path.slice(7), size(path), path === up?.illustration?.url || path === up?.text?.audioUrl ? "in2 up" : "in2", path);
        const text = new TextEncoder().encode(print(story)).length;
        $(".files", this.root).innerHTML =
          row(`${slug}.storysync`, file ? kb(file.bytes.length) : "", "top") + row("manifest.json", kb(text), "in") + row("assets/", "", "in") +
          goods(story).map(asset).join("");
      };
      draw(this.packed?.of === story ? this.packed : null);
      if (this.packed?.of === story || !story.pages.length) return;
      this.packing = setTimeout(async () => {
        const of = story;
        const file = await pack(of).catch(() => null);
        if (!file || of !== story) return;
        this.packed = { of, ...file };
        if (this.depth === 5) draw(this.packed);
      }, 350);
    }

    /* ---- hands ---- */
    wire() {
      const { root, play, title, type } = this;
      for (const kind of ["pointerdown", "focusin"]) root.addEventListener(kind, () => (hand = this), true);
      play.onclick = press;
      $(".rec", root).onclick = $(".rec-here", root).onclick = record;
      $(".agree", root).onclick = () => agree(at);
      $(".shoot", root).onclick = async () => mount(await pick({ camera: true }), { id: at });
      $(".choose", root).onclick = async () => mount(await pick({ many: !at }), { id: at });
      $(".next", root).onclick = async () => (this.onward === null ? mount(await pick({ camera: true })) : deck.go(this.onward));
      $(".also", root).onclick = async () => mount(await pick({ camera: true }));
      $(".direct .begin", root).onclick = async () => mount(await pick({ many: true }));
      $(".build .begin", root).onclick = () => (seal(), addPages([null]));
      // a small hand taps twice: the second tap must not undo something else
      let tapped = -Infinity;
      for (const [key, go] of [[".undo", undo], [".redo", redo]])
        $(key, root).onclick = (e) => {
          if (e.timeStamp - tapped < 600 && (this.depth === 2 || e.pointerType === "touch")) return;
          tapped = e.timeStamp;
          go();
        };
      $(".blanker", root).onclick = (e) => once(e) && startOver(); // it turns into its own opposite
      $(".finish", root).onclick = () => finish.open();
      $(".pair", root).onclick = pair;
      $(".mini", root).onclick = (e) => {
        const was = this.seats();
        e.currentTarget.setAttribute("aria-pressed", this.wall.classList.toggle("small"));
        this.reseat(was);
        this.find(at);
      };
      title.oninput = () => title.value.trim() && setTitle(title.value);
      title.onblur = () => (seal(), (title.value = story.metadata.title));
      title.onkeydown = (e) => void (e.key === "Enter" && title.blur()); // a handler that returns false eats the key
      $$("[data-mix]", root).forEach((input) => {
        input.oninput = () => setMix(input.dataset.mix, input.value / 100);
        input.onchange = seal;
        input.ondblclick = () => (setMix(input.dataset.mix, 1), seal());
      });
      $$("[data-mute]", root).forEach((b) => {
        const name = b.dataset.mute;
        b.onclick = () => {
          const v = mixed()[name];
          if (v) loud[name] = v;
          seal();
          setMix(name, v ? 0 : loud[name] ?? (levels()[name] || 1));
          seal();
        };
      });
      $$("[data-zoom]", root).forEach((b) => (b.onclick = () => ((this.zoom = b.dataset.zoom), (this.hold = false), this.aim())));

      let before = "";
      let typedAt = 0;
      type.onbeforeinput = () => (before = type.value);
      type.oninput = (e) => {
        const drafts = [...this.drafts];
        this.check();
        // letters typed without a pause go back together
        if (this.fault) this.drafts = drafts.length && e.timeStamp - typedAt < 700 ? drafts : [...drafts, before];
        typedAt = e.timeStamp;
        clearTimeout(this.idle);
        this.idle = setTimeout(seal, 1500);
      };
      type.onkeyup = type.onclick = () => this.caret();
      type.onblur = seal;
      $(".kept button", root).onclick = () => this.unshelve();
      $(".build", root).addEventListener("click", (e) => {
        const { line, path } = e.target.closest("[data-line], [data-path]")?.dataset ?? {};
        if (line) this.goTo(+line);
        if (path && !this.fault) this.goTo(this.type.value.slice(0, this.type.value.indexOf(`"${path}"`)).split("\n").length);
      });
      this.wireWords($(".desk .lines", root), () => at);
      this.wirePage();
      this.wireEdges();
      this.wireWall();
      this.wireReel();
      this.wireDrop();
    }

    /** Slide the picture sideways to turn the page: the leaf goes with the finger. */
    wirePage() {
      for (const slot of $$(".listen .at-page, .tell .at-page", this.root)) {
        let x = null;
        let by = 0;
        slot.onpointerdown = (e) => {
          if (e.button || e.target.closest(".snap")) return;
          [x, by] = [e.clientX, 0];
          slot.setPointerCapture(e.pointerId);
        };
        slot.onpointermove = (e) => {
          if (x === null) return;
          by = e.clientX - x;
          if (Math.abs(by) > 4) this.lift(by / slot.clientWidth);
        };
        slot.onpointerup = slot.onpointercancel = (e) => {
          if (x === null) return;
          x = null;
          const to = deck.page - Math.sign(by);
          if (e.type === "pointerup" && Math.abs(by) > 40 && deck.story.pages[to]) deck.go(to);
          else this.lay();
        };
      }
    }

    /** The strip of page edges: press one, or run a finger along them. */
    wireEdges() {
      const edges = $(".edges", this.root);
      const visit = (e) => {
        const r = edges.getBoundingClientRect();
        const n = story.pages.length;
        const i = clamp(Math.floor(((e.clientX - r.x) / r.width) * n), 0, n - 1);
        if (i !== deck.page) deck.go(i);
      };
      edges.onpointerdown = (e) => void (e.button || (edges.setPointerCapture(e.pointerId), visit(e)));
      edges.onpointermove = (e) => edges.hasPointerCapture(e.pointerId) && visit(e);
      edges.onkeydown = (e) => {
        const to = { ArrowLeft: deck.page - 1, ArrowDown: deck.page - 1, ArrowRight: deck.page + 1, ArrowUp: deck.page + 1, Home: 0, End: story.pages.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        deck.go(to);
      };
    }

    /** Pictures dropped on a card go on that page; anywhere else they become new pages. */
    wireDrop() {
      const files = (e) => [...(e.dataTransfer?.items ?? [])].some((i) => i.kind === "file");
      this.root.ondragover = (e) => void (files(e) && e.preventDefault());
      this.root.ondrop = (e) => {
        if (!files(e)) return;
        e.preventDefault();
        hand = this;
        const chosen = [...e.dataTransfer.files].filter((f) => f.type.startsWith("image/"));
        if (chosen.length) mount(chosen, { id: chosen.length === 1 ? e.target.closest(".card")?.id_ : undefined });
      };
    }

    /** Pick a card up by its picture and put it somewhere else. */
    wireWall() {
      const { wall } = this;
      let drag = null;
      const swallow = (e) => (e.stopPropagation(), e.preventDefault());
      const lift = () => {
        const { li } = drag;
        const r = li.getBoundingClientRect();
        Object.assign(drag, { on: true, dx: drag.x - r.x, dy: drag.y - r.y });
        li.classList.add("held");
        seal();
        requestAnimationFrame(creep);
      };
      /** A card's place in the board, whatever is moving on screen. */
      const home = (li) => {
        const w = wall.getBoundingClientRect();
        return [w.x + li.offsetLeft - wall.scrollLeft, w.y + li.offsetTop - wall.scrollTop];
      };
      const move = () => {
        const { li, x, y } = drag;
        const over = $$(".card", wall).find((c) => {
          const [cx, cy] = home(c);
          return c !== li && x > cx && x < cx + c.offsetWidth && y > cy && y < cy + c.offsetHeight;
        });
        if (over) movePage(li.id_, spot(over.id_));
        const [hx, hy] = home(li);
        li.style.transform = `translate(${x - drag.dx - hx}px, ${y - drag.dy - hy}px)`;
      };
      /** Held near an edge, a card pulls the board along, faster the closer it is. */
      const creep = () => {
        if (!drag?.on) return;
        const w = wall.getBoundingClientRect();
        const pull = clamp((drag.y - (w.bottom - 70)) / 70, 0, 1) - clamp((w.top + 70 - drag.y) / 70, 0, 1);
        if (pull) (wall.scrollTop += pull * 16), move();
        requestAnimationFrame(creep);
      };
      const end = () => {
        if (!drag) return;
        clearTimeout(drag.timer);
        const { li, on } = drag;
        drag = null;
        if (!on) return;
        const from = li.style.transform;
        li.style.transform = "";
        li.classList.remove("held");
        seal();
        if (!still.matches) li.animate([{ transform: from, zIndex: 9 }, { transform: "none", zIndex: 9 }], { duration: 260, easing: EASE });
        addEventListener("click", swallow, true); // letting go of a card is not a press on it
        setTimeout(() => removeEventListener("click", swallow, true));
      };
      wall.addEventListener("pointerdown", (e) => {
        const pic = e.target.closest(".pic");
        if (!pic || e.button) return;
        drag = { li: pic.closest(".card"), x: e.clientX, y: e.clientY, touch: e.pointerType === "touch" };
        if (drag.touch) drag.timer = setTimeout(lift, 220); // a quick swipe still scrolls the board
      });
      addEventListener("pointermove", (e) => {
        if (!drag) return;
        if (!drag.on) {
          if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
          if (drag.touch) return end();
          lift();
        }
        [drag.x, drag.y] = [e.clientX, e.clientY];
        move();
      });
      addEventListener("pointerup", end);
      addEventListener("pointercancel", end);
      wall.addEventListener("touchmove", (e) => drag?.on && e.preventDefault(), { passive: false });
      wall.oncontextmenu = (e) => void (drag?.touch && e.preventDefault());
    }

    /** Press anywhere on the tape, or on the small picture of all of it, and slide to move the playhead. */
    wireReel() {
      const { reel, lanes } = this;
      const tape = $(".tape", reel);
      const map = $(".map", lanes);
      const scrub = (el, time) => {
        let was = null;
        el.onpointerdown = (e) => {
          if (e.button || e.target.closest(".grip, .clip button") || !story.pages.length || take) return;
          was = { playing: deck.playing, slide: el === map || e.pointerType !== "touch" || !!e.target.closest(".needle, .ruler") };
          if (!was.slide) return;
          e.preventDefault();
          el.setPointerCapture(e.pointerId);
          this.hold = el === reel; // the lanes stay under the hand, and the map moves them
          deck.pause();
          deck.seek(time(e));
        };
        el.onpointermove = (e) => was?.slide && deck.seek(time(e));
        el.onpointerup = (e) => {
          if (!was) return;
          const { playing, slide } = was;
          was = null;
          if (!slide) deck.seek(time(e)); // on a phone a swipe scrolls the lanes and a tap moves the playhead
          else if (playing) (deck.solo = false), deck.play();
          this.release();
        };
        el.onpointercancel = () => ((was = null), this.release());
      };
      scrub(reel, (e) => clamp((e.clientX - tape.getBoundingClientRect().x) / this.s, 0, deck.total - 0.06));
      scrub(map, (e) => clamp((e.clientX - map.getBoundingClientRect().x) / map.clientWidth, 0, 1) * (deck.total - 0.06));
      reel.onscroll = () => this.window();
      lanes.onpointerleave = () => this.release();
      // two fingers on a trackpad, or the wheel with Ctrl held
      reel.addEventListener("wheel", (e) => {
        if (!e.ctrlKey) return;
        e.preventDefault();
        this.zoom = clamp(this.s * Math.exp(-e.deltaY / 180), 1, 240);
        this.aim(0);
      }, { passive: false });
      $(".needle b", reel).onkeydown = (e) => {
        const to = { ArrowLeft: deck.time - 1, ArrowRight: deck.time + 1, Home: 0, End: deck.total }[e.key];
        if (to === undefined || !story.pages.length) return;
        e.preventDefault();
        e.stopPropagation();
        deck.seek(clamp(to, 0, deck.total - 0.06));
        this.follow();
      };
    }
  }

  /* ---------------- the two small menus: feelings, and more for a page ---------------- */

  /** Open a menu next to the key that was pressed. */
  const beside = (menu, key) => {
    const r = key.getBoundingClientRect();
    menu.showPopover();
    const { offsetWidth: w, offsetHeight: h } = menu;
    menu.style.left = clamp(r.x - 8, 8, innerWidth - w - 8) + "px";
    menu.style.top = (r.bottom + h + 14 < innerHeight ? r.bottom + 6 : Math.max(8, r.top - h - 6)) + "px";
  };
  const roam = (menu, moves) => {
    menu.onkeydown = (e) => {
      const by = moves[e.key];
      if (!by) return;
      e.preventDefault();
      const all = $$("button:not([hidden])", menu);
      all[clamp(all.indexOf(document.activeElement) + by, 0, all.length - 1)].focus();
    };
  };

  const moods = $(".moods");
  for (const b of $$("button", moods)) $("svg", b).style.color = MOODS[b.dataset.mood];
  roam(moods, { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2 });
  /** Ask what a page feels like. */
  const feel = (key, id) => {
    const now = read(story.pages[spot(id)]).mood;
    beside(moods, key);
    if (!now) $("button", moods).focus();
    for (const b of $$("button", moods)) {
      b.setAttribute("aria-pressed", b.dataset.mood === now);
      if (b.dataset.mood === now) b.focus();
      b.onclick = () => {
        moods.hidePopover();
        seal();
        setMood(id, b.dataset.mood);
        key.focus({ preventScroll: true });
      };
    }
  };

  const menu = $(".menu");
  roam(menu, { ArrowUp: -1, ArrowDown: 1 });
  /** Everything else a page can do. */
  const more = (key, id) => {
    const [view, i, last] = [hand, spot(id), story.pages.length - 1];
    const move = (to) => (seal(), movePage(id, to), seal(), view.find(id));
    const acts = {
      picture: async () => mount(await pick({}), { id }),
      add: async () => (await mount(await pick({ many: true }), { after: id }), view.find(at)),
      words: () => (seal(), addPages([null], id), view.write(at)),
      scene: () => (seal(), setScene(id, ""), $("input", view.scenes.get(id)).focus()),
      first: () => move(0),
      last: () => move(last),
      out: () => view.out(id),
    };
    const pointless = { scene: story.pages[i].scene !== undefined, first: i === 0, last: i === last };
    for (const b of $$("button", menu)) {
      b.hidden = !!pointless[b.dataset.act];
      b.onclick = () => (menu.hidePopover(), key.focus({ preventScroll: true }), acts[b.dataset.act]());
    }
    put($("[data-act=picture]", menu), read(story.pages[i]).pic ? "Change the picture" : "Give it a picture");
    put($("[data-act=out]", menu), `Take page ${i + 1} out`);
    beside(menu, key);
    $("button:not([hidden])", menu).focus();
  };

  /* ---------------- two depths at once ---------------- */

  const app = $(".app");
  const pattern = $(".side").cloneNode(true); // copied before anything has touched it
  const wide = matchMedia("(min-width: 1200px)");
  let pairing = [2, 4]; // the two depths that were open side by side last
  let home; // the side that was there first, and stays when the other one closes

  /** Open the same story at a second depth, next to the one that is up. The simpler one sits on the left. */
  const pair = () => {
    const from = sides.map((v) => v.marks());
    if (sides.length === 2) {
      const kept = sides.indexOf(home);
      const lost = sides[1 - kept];
      if (lost.fault) lost.shelve();
      home.aside = lost.aside ?? home.aside; // an edit that was not finished stays within reach
      pairing = sides.map((v) => v.depth);
      lost.root.remove();
      sides = [(hand = home)];
      app.classList.remove("two");
      home.dial.turn(home.depth, from[kept]);
    } else {
      home = sides[0];
      const was = home.seats();
      const seat = pairing.includes(home.depth) ? pairing.indexOf(home.depth) : +(home.depth > 2);
      const depth = pairing[1 - seat];
      // what shows between the two while the second slides in is the room it came out of
      const { backgroundColor: wall } = getComputedStyle(home.root);
      const shelf = getComputedStyle($(".dial", home.root));
      app.style.background = `linear-gradient(to top, ${shelf.backgroundColor} ${shelf.height}, ${wall} ${shelf.height})`;
      const root = pattern.cloneNode(true);
      root.setAttribute("aria-label", "The same story, at a second depth");
      seat ? app.prepend(root) : app.append(root);
      const second = new View(root, depth);
      sides = seat ? [second, home] : [home, second];
      app.classList.add("two");
      if (!still.matches) root.animate([{ transform: `translateX(${seat ? -100 : 100}%)` }, { transform: "none" }], { duration: 430, easing: EASE });
      // the picture on the page that is up divides in two
      home.dial.turn(home.depth, from[0]);
      home.reseat(was);
      second.dial.turn(depth, from[0]);
    }
    const two = sides.length === 2;
    for (const v of sides) {
      const key = $(".pair", v.root);
      put(key, two ? "Just one side" : "Side by side");
      key.setAttribute("aria-pressed", two);
      v.state();
    }
    $(".pair", sides.at(-1).root).focus({ preventScroll: true });
  };
  wide.onchange = () => !wide.matches && sides.length === 2 && pair();

  /* ---------------- the last step ---------------- */

  const finish = (() => {
    const box = $(".last");
    const [one, two, three] = $$(".step", box);
    const sum = $("input", one);
    const label = $(".sticker textarea", box);
    const row = (who) => $(`[data-who=${who}]`, two);
    const ticked = (who) => !row(who).hidden && $("input", row(who)).checked;
    const why = (text) => put($(".why", two), text);
    let a, b;
    let childs; // the ids of the pages a child reads

    const ask = () => {
      [a, b] = [6 + Math.floor(Math.random() * 4), 6 + Math.floor(Math.random() * 4)];
      put($(".sum", one), `What is ${a} times ${b}?`);
      sum.value = "";
      sum.focus({ preventScroll: true });
      box.scrollTop = 0; // the question stays in sight on a short window
    };
    const go = (n) => {
      [one, two, three].forEach((s, i) => (s.hidden = i + 1 !== n));
      box.dataset.at = n;
      box.scrollTop = 0;
      size(); // the cassette is larger at the end
      if (!still.matches) [one, two, three][n - 1].animate([{ transform: "translateY(14px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: EASE });
    };
    /** The title on the label, as large as three lines allow. */
    const write = () => {
      label.value = story.metadata.title === UNNAMED ? "" : story.metadata.title;
      size();
    };
    const size = () => {
      const max = $(".sticker", box).clientHeight;
      label.style.height = "0";
      for (let f = 1; f > 0.4; f -= 0.06) {
        label.style.setProperty("--f", f);
        if (label.scrollHeight <= max) break;
      }
      label.style.height = Math.min(max, label.scrollHeight) + "px";
    };
    label.oninput = () => (setTitle(label.value.trim() ? label.value.replace(/\s+/g, " ") : UNNAMED), size());
    label.onblur = seal;
    addEventListener("resize", () => box.open && size());

    /** The pages that are read by a person, by the computer, by nobody, and the ones with nothing on them. */
    const sorted = () => {
      const all = deck.story.pages.map((p, i) => ({ ...p, n: i + 1 }));
      const [mine, computer, quiet, empty] = [(p) => p.yours, (p) => p.sound && !p.yours, (p) => !p.sound && !bare(p), bare].map((f) => all.filter(f));
      return { all, mine, computer, quiet, empty };
    };
    const names = (pages) => pagesOf(pages.map((p) => p.n));
    const Names = (pages) => names(pages).replace(/^p/, "P");

    // plain keys and not a form: a sandboxed preview stops forms from being sent
    const answer = () => {
      if (+sum.value !== a * b) {
        ask();
        return put($(".why", one), "Not quite, so here is a new one. It keeps small children from sending a voice out by accident.");
      }
      const { all, mine, computer, quiet, empty } = sorted();
      const every = (list) => list.length === all.length;
      put($("h2", two), mine.length ? "Whose voice is on this tape?" : "Is everything on the tape?");
      put($(".heard", two), mine.length ? `Somebody was recorded on ${every(mine) ? "every page" : names(mine)}. Tick everyone who reads.` : computer.length ? "Nobody was recorded, so nobody has to agree to anything." : "Nobody has read this story yet, so the tape has pictures and words and no voice.");
      childs = new Set();
      for (const who of ["self", "child", "other"]) {
        row(who).hidden = !mine.length;
        $("input", row(who)).checked = false;
      }
      row("computer").hidden = !computer.length;
      put($("span", row("computer")), every(computer) ? "It reads every page." : `It reads ${names(computer)}.`);
      row("empty").hidden = !empty.length || every(empty);
      $("input", row("empty")).checked = true;
      put($("b", row("empty")), `Leave ${names(empty)} out`);
      put($("span", row("empty")), empty.length > 1 ? "There is nothing on them yet." : "There is nothing on it yet.");
      $(".which div", two).innerHTML = mine.map((p) => `<button type="button" data-id="${p.id}" aria-pressed="false" aria-label="Page ${p.n}">${picture(p, true)}<b>${p.n}</b></button>`).join("");
      why(quiet.length && !every(quiet) ? `${Names(quiet)} ${quiet.length > 1 ? "have" : "has"} no voice yet, and will play quietly.` : "");
      choose();
      go(2);
      (story.metadata.title === UNNAMED ? label : mine.length ? $("input", row("self")) : $(".go", two)).focus({ preventScroll: true });
    };
    /** A row was ticked, or a page given to the child. */
    const choose = () => {
      $(".which", two).hidden = !(ticked("self") && ticked("child"));
      if (ticked("other")) why("Everybody on the tape has to agree, and a child’s own parent or guardian agrees for them. This prototype has no way to ask them yet, so a tape with somebody else’s voice stops here.");
      else if (!$(".which", two).hidden) why("");
      $(".go", two).disabled = ticked("other");
    };
    two.onchange = choose;
    $(".which", two).onclick = (e) => {
      const page = e.target.closest("[data-id]");
      if (!page) return;
      const id = +page.dataset.id;
      childs.delete(id) || childs.add(id);
      page.setAttribute("aria-pressed", childs.has(id));
    };

    const make = async () => {
      const { all, mine, computer, empty } = sorted();
      const [me, child] = [ticked("self"), ticked("child")];
      if (mine.length && !me && !child) return why("Tick whose voice it is first.");
      const both = me && child;
      if (both && (!childs.size || childs.size === mine.length)) return why(childs.size ? "That gives every page to the child. Leave yourself at least one, or untick Mine." : "Tap at least one page the child reads, or untick the child.");
      // the answer is written into the file, one line for each voice, with its pages. It is not a step to undo.
      const out = ticked("empty") ? new Set(empty.map((p) => p.id)) : new Set();
      const left = all.filter((p) => !out.has(p.id));
      const { voiceConsent: _, rights: line, ...signature } = story.signature ?? {};
      const date = new Date().toLocaleDateString("en-CA");
      const agreed = [[me, "The storyteller", "self"], [child, "A child", "parent/guardian"]].flatMap(([yes, voice, grantedBy]) => {
        const reads = left.flatMap((p, i) => (p.yours && (!both || childs.has(p.id) === (voice === "A child")) ? [i + 1] : []));
        return yes ? [{ voice: `${voice}, ${pagesOf(reads)}`, grantedBy, date }] : [];
      });
      // a line somebody wrote about the rights stays, unless it says that nobody was recorded and somebody was
      const rights = agreed.length ? !NOBODY.test(line) && line : line || (computer.length ? "synthetic voice, no person recorded" : "no voice recorded");
      story = { ...story, signature: { ...signature, ...(agreed.length && { voiceConsent: agreed }), ...(rights && { rights }) } };
      settle(at);
      const key = $(".go", two);
      key.disabled = true;
      put(key, "Making it");
      try {
        const { bytes } = await pack({ ...story, pages: story.pages.filter((p) => !out.has(p.id)) });
        const { manifest, assets } = Tape.open(bytes); // read it back, as a reader would
        const answers = report(manifest, assets);
        const [fails, asks] = ["FAIL", "WARN"].map((l) => answers.filter((x) => x.level === l));
        if (fails.length) throw new Error(`The app’s own checker says: ${fails[0].text}.`);
        put($("[data-size]", three), kb(bytes.length));
        put($("[data-length]", three), clock(left.reduce((t, p) => t + LEAD + p.voice + p.pause + 0.75, 0)));
        put($("[data-count]", three), String(manifest.pages.length));
        const parts = and(["page", left.some((p) => p.pic) && "picture", left.some((p) => p.sound) && "voice"].filter(Boolean));
        put($(".passed", three), `We opened the tape again and every ${parts} is there.${asks.length ? " The checker has something to add below." : ""}`);
        $(".answers", three).innerHTML = answers.map((x) => `<li class="${x.level}">${esc(x.text)}.</li>`).join("");
        go(3);
        if (!still.matches) {
          $(".cassette", box).animate([{ transform: "translateY(-26px) rotate(-1.6deg)" }, { transform: "translateY(5px)", offset: 0.7, easing: "ease-out" }, { transform: "none" }], { duration: 420, easing: "ease-in" });
          $$(".hub", box).forEach((h) => h.animate([{ transform: "rotate(0)" }, { transform: "rotate(-150deg)" }], { duration: 700, easing: EASE }));
        }
        $("h2", three).focus({ preventScroll: true });
      } catch (err) {
        why(`The tape could not be made. ${err.message}`);
      }
      key.disabled = false;
      put(key, "Make the tape");
    };
    sum.oninput = () => +sum.value === a * b && answer();
    $(".go", one).onclick = answer;
    $(".go", two).onclick = make;
    $("button", row("empty")).onclick = () => {
      const { id } = sorted().empty[0];
      box.close();
      hand.dial.turn(3);
      deck.go(spot(id));
      hand.find(id);
    };
    box.onkeydown = (e) => {
      if (e.key !== "Enter") return;
      if (e.target === label) e.preventDefault(), label.blur();
      if (e.target === sum) e.preventDefault(), answer();
    };
    $$("[data-close]", box).forEach((x) => (x.onclick = () => box.close()));
    $("[data-listen]", box).onclick = () => {
      box.close();
      if (sides.length === 2) pair();
      hand.dial.turn(1);
      deck.solo = false;
      deck.play(0);
    };
    box.addEventListener("mousedown", (e) => e.detail > 1 && !e.target.closest("input, textarea") && e.preventDefault()); // the second half of a double press belongs to Finish
    return {
      box,
      async open() {
        if (take) await record(true);
        if (box.open) return;
        deck.pause();
        seal();
        $(".stamp", box).innerHTML = picture(deck.story.pages.find((p) => p.pic) ?? deck.story.pages[0], true);
        box.showModal();
        write();
        go(1);
        ask();
      },
    };
  })();

  /* ---------------- keys and the tape running ---------------- */

  /** Putting back is one history, wherever the cursor is, so a field never keeps a second one of its own. */
  const revert = (again) => {
    if (document.activeElement === hand.type && hand.fault) return again || hand.unslip();
    again ? redo() : undo();
  };
  addEventListener("beforeinput", (e) => {
    // from the menu of the browser, or a shake of the phone; the keys are below
    if (finish.box.open || !/^history(Undo|Redo)$/.test(e.inputType)) return;
    e.preventDefault();
    revert(e.inputType === "historyRedo");
  });

  let keyed = false; // whether focus is being moved with the keyboard
  addEventListener("pointerdown", () => (keyed = false), true);
  addEventListener("keydown", (e) => {
    if (e.key === "Tab") keyed = true;
    const el = document.activeElement;
    const typing = el.matches("textarea, input:not([type=range])");
    if (e.repeat && !typing && /^( |Enter)$/.test(e.key)) return e.preventDefault(); // a key that is held is one press
    if (finish.box.open || e.defaultPrevented) return;
    const key = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && (key === "z" || key === "y")) {
      e.preventDefault();
      if (!keyed && !typing) el.blur();
      return revert(key === "y" || e.shiftKey);
    }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return; // typing is only typing
    if (!keyed && /^[ 1-5]$/.test(e.key)) el.blur(); // a key pressed with the mouse is not where the keyboard is
    if (/^[1-5]$/.test(e.key)) return hand.dial.turn(+e.key);
    if (e.key === " " && !(keyed && el.matches("a, summary, button:not([role=slider])"))) return e.preventDefault(), press();
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (by && !e.shiftKey && (el === document.body || el === hand.play || (!keyed && !el.matches("input")))) e.preventDefault(), deck.go(deck.page + by), hand.depth === 3 && hand.find(at);
  });

  deck.on("state", () => sides.forEach((v) => v.state()));
  deck.on("page", ({ page, prev }) => {
    at = story.pages[page].id;
    if (take && deck.reading !== at) record(true); // the page was turned: keep what was read
    said = "";
    for (const v of sides) {
      v.draw(prev);
      // the board follows the story, unless a hand is busy on it
      if (v.depth === 3 && (deck.playing || v !== hand) && !$(".held", v.wall)) v.find(at);
    }
  });
  deck.on("word", ({ word }) => sides.forEach((v) => v.say(word)));
  deck.on("tick", () => {
    if (!deck.playing) sides.forEach((v) => v.say(wordAt(deck.pos)));
    sides.forEach((v) => v.tick());
  });
  addEventListener("beforeunload", drop);

  // inside the hub, the hub has the way back
  if (parent !== window) document.documentElement.classList.add("framed");

  const start = DEPTHS.findIndex(([name]) => "#" + name.toLowerCase() === location.hash) + 1 || 2;
  sides = [(hand = new View($(".side"), start))];
  deck.lay(story.pages.map(read), 0);
  hand.show(start, [{}, {}]);
  document.fonts?.ready.then(() => hand.draw());
  const load = () => deck._load();
  document.readyState === "complete" ? load() : addEventListener("load", load, { once: true });

  // for the test script and the curious: the story as it stands
  window.studio = { get story() { return story; }, get undoes() { return past.map((e) => e.label); }, deck };
})();
