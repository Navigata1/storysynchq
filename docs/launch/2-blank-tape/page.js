/* The blank tape: one real .storysync file, laid open across seven stripes and played from its own layers. */
(() => {
  const $ = (id) => document.getElementById(id);
  const all = (q, root = document) => [...root.querySelectorAll(q)];
  /** Make an element. Text goes in as text, so a visitor's file can never add markup. */
  const el = (tag, props = {}, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids);
    return e;
  };
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = matchMedia("(max-width: 899px)");
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const weight = (n) => {
    if (n < 1000) return n ? `${n} bytes` : "empty";
    if (n >= 1e6) return `${(n / 1e6).toFixed(2)} MB`;
    return `${n < 9950 ? (n / 1000).toFixed(1) : Math.round(n / 1000)} KB`;
  };
  /** Code for the screen: every line is its own block, so a long one wraps under itself, after a bracket or before a dot. */
  const codeLines = (text, tag = () => "span") =>
    text.split("\n").map((line) => {
      const parts = line.replace(/\((?!\))/g, "(\n").replace(/\.(?=[a-z])/gi, "\n.").split("\n");
      const e = el(tag(line), {}, ...parts.flatMap((t, i) => (i ? [el("wbr"), t] : [t])));
      e.style.setProperty("--in", line.search(/\S|$/));
      return e;
    });
  /** Typographer's quotes for the screen. The file keeps the marks its author typed. */
  const curly = (s) =>
    s.replace(/(^|[\s([—])"/g, "$1“").replace(/"/g, "”").replace(/(^|[\s([—“])'/g, "$1‘").replace(/'/g, "’");
  const lit = (page) => Deck.words({ ...page, tokens: page.tokens.map(([t, w]) => [curly(t), w]) });
  /** "2", "2 and 3", "2, 3 and 5" */
  const join = (list) => [list.slice(0, -1).join(", "), ...list.slice(-1)].filter(String).join(" and ");
  /** Bytes a part of the manifest takes, written as JSON. */
  const jsonSize = (...parts) => parts.reduce((n, v) => n + (v ? new TextEncoder().encode(JSON.stringify(v)).length : 0), 0);

  const LAYERS = ["Metadata", "Visual", "Text", "Voice", "Sound", "Behavior", "Signature"];
  const [META, VISUAL, TEXT, VOICE, SOUND, BEHAVIOR, SIGN] = LAYERS.keys();
  const WITHOUT = [
    "No title on the label. A real file has to keep one.",
    "No pictures. The words and the voice carry it.",
    "No words on screen. Listen instead.",
    "No voice. The words keep time, and the melody leaves a space for one.",
    "No melody. Just the reading.",
    "The pages wait for you. Press next to turn.",
    "Nobody has signed this copy.",
  ];

  const hero = $("hero");
  const rows = all(".row");
  const inks = rows.map((r) => r.querySelector(".ink"));
  const tracks = rows.map((r) => r.querySelector(".track"));
  // the layers that run in time, and the piece of playhead that crosses each of them
  const timed = [VISUAL, TEXT, VOICE, SOUND, BEHAVIOR].map((i) => tracks[i]);
  const heads = timed.map((t, i) => {
    t.classList.add("timed");
    const head = el("i", { className: i ? "head" : "head first" });
    t.after(head);
    return head;
  });

  const on = LAYERS.map(() => true);
  let offOrder = []; // layers switched off, latest last
  let isOpen = false;
  let hot = -1; // the stripe being asked about on the closed tape
  let take = null; // a recording in progress
  let tape = null; // {name, bytes, manifest, assets}
  let houseNow = null; // the first tape, once it has been unzipped
  let deck = null;

  /* ---------------------------------------------- the tape */

  /** The first tape: packed here, then unpacked again. Built once. */
  let house;
  const houseTape = () =>
    (house ||= Tape.build().then((bytes) => ({ name: "the-brave-little-star.storysync", bytes, ...Tape.open(bytes) })));

  /** What is really in the ZIP, read from its own directory: [{name, size}]. */
  function entries(bytes) {
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let end = bytes.length - 22;
    while (end > 0 && v.getUint32(end, true) !== 0x06054b50) end--;
    const list = [];
    let at = v.getUint32(end + 16, true);
    for (let n = v.getUint16(end + 10, true); n > 0; n--) {
      const [name, extra, note] = [28, 30, 32].map((o) => v.getUint16(at + o, true));
      list.push({ name: new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + name)), size: v.getUint32(at + 24, true) });
      at += 46 + name + extra + note;
    }
    return list;
  }

  /** A deck for any tape: the voices come out of the file, the words are spread over the parts that hold sound. */
  class FileDeck extends Deck {
    constructor({ manifest, assets }) {
      const seconds = (s) => (/^[\d.]+ms$/.test(s) ? parseFloat(s) / 1000 : parseFloat(s));
      const pages = manifest.pages.map((p) => {
        const text = p.text?.content || "";
        let n = 0;
        const tokens = text.split(/\s+/).filter(Boolean).map((t) => [t, /[\p{L}\p{N}]/u.test(t) ? n++ : -1]);
        const mood = typeof p.music === "object" ? p.music?.crossfade : p.music;
        const words = Array.from({ length: n }, (_, i) => [i * 0.36, i * 0.36 + 0.3]);
        return { text, tokens, words, voice: Math.max(1.5, n * 0.36), mood: mood && SSYNC.resolveMood(mood), alt: p.illustration?.alt || "" };
      });
      super({ title: manifest.metadata.title, narrator: manifest.metadata.narrator, pages });
      manifest.pages.forEach((p, i) => {
        const s = seconds(p.timing?.autoPause);
        if (s >= 0) this.setPause(s, i);
      });
      this.files = manifest.pages.map((p) => assets.get(p.text?.audioUrl));
    }
    async _load() {
      return (this._ready ||= Promise.all(
        this.files.map(async (bytes, i) => {
          if (!bytes) return;
          try {
            const voice = await this.ctx.decodeAudioData(bytes.slice().buffer);
            if (this._takeVoice(i, voice, true)) this.story.pages[i].voice = voice.duration;
          } catch {
            this.unread = true; // this browser cannot decode the recording: the words still run
          }
        }),
      ).then(() => {
        this.yours.fill(false);
        this._houseBuffers = [...this._buffers];
        this._house = this.story.pages.map((p) => ({ ...p }));
        this.decoded = true;
      }));
    }
    /** Decode the voices before anyone presses play, so the lengths and the waves are the real ones. */
    async prepare() {
      await this._open();
      if (this.ctx) await this._load();
    }
    /** Voices that come out of the file are not the visitor's own takes. */
    _emit(type, detail) {
      if (type !== "take" || this.decoded) super._emit(type, detail);
    }
  }

  /* ---------------------------------------------- motion */

  /** Change the layout, then let everything glide from where it was. A new glide can start at any time. */
  function glide(change, ms = 420) {
    const items = all(".ink, .track, .shell, .face, .fold, .back, .name, .kb, .switch", hero);
    const from = items.map((e) => e.getBoundingClientRect());
    for (const e of items) for (const a of e.getAnimations()) a.cancel();
    change();
    if (calm.matches) return;
    items.forEach((e, i) => {
      const a = from[i];
      const b = e.getBoundingClientRect();
      if (!a.width || !b.width) return;
      const stretch = e.matches(".ink, .track, .shell, .face, .fold, .back");
      const x = a.left - b.left;
      const y = a.top - b.top + (stretch ? 0 : (a.height - b.height) / 2);
      const size = stretch ? ` scale(${a.width / b.width}, ${a.height / b.height})` : "";
      if (Math.abs(x) + Math.abs(y) + Math.abs(a.height - b.height) < 0.5) return;
      e.animate(
        [{ transformOrigin: "0 0", transform: `translate(${x}px, ${y}px)${size}` }, { transformOrigin: "0 0", transform: "none" }],
        { duration: ms, easing: "cubic-bezier(.2,.8,.2,1)" },
      );
    });
  }

  /** Change something further up without moving what the reader is looking at. */
  function steady(change) {
    const seen = document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest("section:not(.hero), footer");
    const top = seen?.getBoundingClientRect().top;
    change();
    if (seen) scrollBy(0, seen.getBoundingClientRect().top - top);
  }

  /** Share the height out between the stripes. The one you ask about grows; a silent one shrinks to its switch. */
  function weigh() {
    let w = LAYERS.map((_, i) => (hot < 0 ? 1 : i === hot ? 1.6 : 0.9));
    if (isOpen) {
      // both rows of numbers add up to --sum in the style sheet
      const full = narrow.matches ? [1.28, 1.6, 1.15, 1.18, 0.97, 0.9, 1.28] : [0.92, 1.68, 1.1, 1.24, 0.96, 0.88, 0.94];
      const least = narrow.matches ? 0.6 : 0.88;
      const free = full.reduce((sum, v, i) => sum + (on[i] ? 0 : v - least), 0);
      const grow = full.map((v, i) => (on[i] ? v - 0.6 : 0));
      const all = grow.reduce((a, b) => a + b, 0);
      w = full.map((v, i) => (on[i] ? v + (free * grow[i]) / all : least + (all ? 0 : free / 7)));
    }
    rows.forEach((r, i) => r.style.setProperty("--w", w[i].toFixed(3)));
    sizeText();
  }
  /** The sentences on the text stripe: as large as the longest one allows, never under 13 pixels. */
  function sizeText() {
    const tall = tracks[TEXT].clientHeight - 8;
    if (!isOpen || !lay.length) return;
    const fits = (px) => deck.story.pages.every((p, i) => (p.text.length * px * 0.42) / (lay[i].w - 10) + 1 <= tall / (px * 1.16));
    let px = 22;
    while (px > 13 && !fits(px)) px--;
    const line = Math.round(px * 1.16);
    tracks[TEXT].style.cssText += `--size: ${px}px; --line: ${line}px; --lines: ${Math.max(1, Math.floor(tall / line))}`;
  }

  function ask(i) {
    if (hot === i) return;
    rows[hot]?.classList.remove("hot");
    hot = i;
    rows[hot]?.classList.add("hot");
    if (!isOpen) glide(weigh, 240);
    else if (take) return; // the line that says "recording" stays put
    else if (i >= 0) say(`${LAYERS[i]}: ${$("d" + i).textContent}`);
    else tellState();
  }

  /* ---------------------------------------------- open and close */

  function setOpen(yes) {
    if (isOpen === yes) return;
    const pressed = document.activeElement === $("open");
    document.documentElement.classList.remove("intro");
    ask(-1);
    isOpen = yes;
    const change = () => {
      hero.classList.toggle("open", yes);
      for (const id of ["stage", "after", "lane"]) $(id).hidden = !yes;
      weigh();
    };
    steady(() => glide(change, 620));
    measure();
    drawTape();
    if (yes) showPage();
    if (yes && pressed) $("play").focus({ preventScroll: true });
  }

  /** Put a tape in: a new deck, new tracks, a new listing. */
  function insert(next, fresh = next === houseNow ? new Deck() : new FileDeck(next)) {
    dropTake();
    deck.pause();
    deck.ctx?.close();
    waved = false;
    tape = next;
    deck = fresh;
    refused = null;
    wire(deck);
    applyMix();
    drawTape();
    showPage();
    reels();
    hero.classList.remove("playing", "ended");
    $("play").textContent = "Play";
  }

  const drawLabel = () => $("pen").replaceChildren(...(tape && isOpen && on[META] ? written(tape.manifest.metadata.title) : []));

  /** Who is reading, for the label and the signature. */
  const reader = () => (tape === houseNow ? "a computer" : tape.manifest.metadata.narrator);
  const pagesOfYours = () => deck.yours.flatMap((y, i) => (y ? [i + 1] : []));

  /** Everything that needs the unzipped file. Safe to call before it is there. */
  function drawTape() {
    drawLabel();
    if (!tape) return;
    drawTracks();
    drawZip();
    drawSize();
    drawDesk();
  }
  /** The title in one or two lines, as large as the label allows, and the reader under it. */
  function written(title) {
    const words = curly(title).split(/\s+/);
    let cut = 1;
    while (cut < words.length && words.slice(0, cut).join(" ").length < title.length * 0.4) cut++;
    const lines = [words.slice(0, cut).join(" "), words.slice(cut).join(" ")].filter(Boolean);
    const size = Math.min(52, 530 / Math.max(...lines.map((l) => l.length)));
    const by = join([...(pagesOfYours().length ? ["you"] : []), ...(reader() ? [reader()] : [])]);
    const line = (text, y, look) => {
      const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
      t.setAttribute("x", 104);
      t.setAttribute("y", y);
      t.setAttribute("style", look);
      t.textContent = text;
      return t;
    };
    const pen = lines.map((l, i) => line(l, 82 + i * 47, `font-size: ${size}px`));
    if (by) {
      const small = line(`Read by ${by}`, 82 + (lines.length - 1) * 47 + 30, "");
      small.classList.add("by");
      pen.push(small);
    }
    return pen;
  }

  /* ---------------------------------------------- the seven tracks */

  let lay = []; // where each page sits on the tracks: {x, w} in pixels
  let wide = 1; // the length of the tracks
  let room = 1; // how much of that fits between the names and the cassette
  /** Lay the pages out. A very short page keeps 40 pixels so its name fits; the others share the rest by their length.
   *  A phone shows a piece of the tape at a readable size and lets it run past. */
  function measure() {
    room = $("lane").clientWidth || 1;
    wide = narrow.matches ? Math.max(room, 1000) : room;
    const long = deck.story.pages.map((_, i) => deck.length(i));
    const least = Math.min(40, wide / long.length);
    let scale = wide / deck.total;
    let w = [];
    for (let k = 0; k < long.length; k++) {
      w = long.map((s) => Math.max(least, s * scale));
      const over = w.reduce((a, b) => a + b) - wide;
      if (over < 0.5) break;
      const free = w.reduce((sum, v) => sum + (v > least ? v : 0), 0);
      scale *= (free - over) / free;
    }
    let x = 0;
    lay = w.map((v) => ({ x: (x += v) - v, w: v }));
    for (const t of timed) t.style.width = narrow.matches ? `${wide}px` : "";
    sizeText();
    moveHead();
  }
  const cell = (i, ...kids) => {
    const c = el("div", { className: "cell" }, ...kids);
    c.dataset.page = i;
    c.style.left = `${lay[i].x}px`;
    c.style.width = `${lay[i].w}px`;
    return c;
  };
  const drawing = (d, w, fill) => {
    const t = el("template");
    t.innerHTML = `<svg viewBox="0 0 ${w.toFixed(2)} 100" preserveAspectRatio="none"><path class="${fill ? "fill" : ""}" d="${d}"/></svg>`;
    return t.content.firstChild;
  };
  const bar = (x, mid, half) => `M${x.toFixed(2)} ${(mid - half).toFixed(1)}V${(mid + half).toFixed(1)}`;
  const facts = (pairs) =>
    el("div", { className: "facts" }, ...pairs.filter(([, v]) => v).map(([k, v]) => el("span", {}, el("small", { textContent: k }), v)));

  function drawTracks() {
    measure();
    const { metadata: md, pages, signature: sg = {} } = tape.manifest;
    const pageOf = deck.story.pages;
    const yours = pagesOfYours();
    // a page you read makes you one of its narrators, here as on the label
    const first = yours.length < pages.length && md.narrator;
    const narrator = join([...(yours.length ? ["you"] : []), ...(first ? [first] : [])]);
    tracks[META].replaceChildren(facts([["title", curly(md.title)], ["ages", md.ageRange], ["language", md.language], ["genre", md.genre], ["author", md.author], ["narrator", narrator]]));
    tracks[VISUAL].replaceChildren(
      ...pages.map((_, i) => cell(i, ...(pictureOf(i) ? [el("img", { src: pictureOf(i), alt: "" })] : []))),
    );
    tracks[TEXT].replaceChildren(...pages.map((p, i) => cell(i, el("p", { textContent: curly(p.text?.content || "") }))));
    tracks[VOICE].replaceChildren(
      ...pageOf.map((p, i) => {
        const len = deck.length(i);
        const n = Math.max(2, Math.round((p.voice / len) * lay[i].w / 3.4));
        const peaks = deck.peaks(i, n) || Array(n).fill(0.03);
        const [mid, tall] = deck.yours[i] ? [64, 34] : [50, 46];
        const d = peaks.map((v, k) => bar(0.35 + (p.voice * (k + 0.5)) / n, mid, Math.max(2, v * tall)));
        const c = cell(i, drawing(d.join(""), len));
        if (!deck.yours[i]) return c;
        c.classList.add("mine");
        c.append(el("b", { textContent: "you" }));
        return c;
      }),
    );
    tracks[SOUND].replaceChildren(
      ...pageOf.map((p, i) => {
        const len = deck.length(i);
        const end = 0.35 + p.voice;
        const mood = deck.moods[i];
        // the melody's own level: full between the voices, a quarter of that under them
        const d = `M0 100V56H0.2L0.8 88H${end.toFixed(2)}L${(end + 0.6).toFixed(2)} 56H${len.toFixed(2)}V100Z`;
        return mood ? cell(i, drawing(d, len, true), el("b", { textContent: mood })) : cell(i, el("b", { textContent: "none" }));
      }),
    );
    tracks[BEHAVIOR].replaceChildren(
      ...pageOf.map((p, i) => {
        const len = deck.length(i);
        const d = `M${(len - 0.15).toFixed(2)} 4V96`;
        return cell(i, ...(i < pageOf.length - 1 ? [drawing(d, len), el("b", { className: "hold", textContent: `${+deck.pauses[i].toFixed(1)} s` })] : []));
      }),
    );
    const consent = (Array.isArray(sg.voiceConsent) ? sg.voiceConsent : []).map((c) => `${c.voice} (${c.grantedBy})`).join(", ");
    const signed = [["made by", sg.ownership], ["voices", consent], ["rights", sg.rights], ["answers", sg.replyTo], ["remix of", sg.remixOf]];
    if (yours.length) {
      // the file on disk still says otherwise, so say what is true of the tape as it plays now
      const rest = yours.length < pages.length ? `, ${reader() || "the first reader"} on the rest` : "";
      signed.splice(1, signed.length);
      signed.unshift(["voices", `you on page${yours[1] ? "s" : ""} ${join(yours)}${rest}`], ["kept", "on this page only, until you close it"]);
    }
    tracks[SIGN].replaceChildren(facts(signed.some(([, v]) => v) ? signed : [["", "unsigned"]]));
    markCells();

    const bytes = (paths) => [...new Set(paths)].reduce((n, p) => n + (tape.assets.get(p)?.length || 0), 0);
    const sizes = [
      jsonSize(md),
      bytes([md.coverImage, ...pages.map((p) => p.illustration?.url)]),
      jsonSize(...pages.map((p) => p.text?.content)),
      bytes(pages.map((p) => p.text?.audioUrl)),
      jsonSize(...pages.map((p) => p.music)),
      jsonSize(tape.manifest.settings, ...pages.map((p) => p.timing)),
      jsonSize(tape.manifest.signature),
    ];
    rows.forEach((r, i) => (r.querySelector(".kb").textContent = weight(sizes[i])));
    if (!yours.length) return;
    rows[VOICE].querySelector(".kb").textContent = `${pages.length - yours.length} of ${pages.length} from the file`;
    rows[SIGN].querySelector(".kb").textContent = "not in the file";
  }
  const markCells = () => all(".cell", hero).forEach((c) => c.classList.toggle("cur", +c.dataset.page === deck.page));

  /* ---------------------------------------------- the story beside them */

  /** A page's picture out of the open file. Pictures that live on other servers are left alone. */
  const pictureOf = (i) => {
    if (tape) return Tape.url(tape.assets, tape.manifest.pages[i].illustration?.url) || "";
    const { art } = STORY.pages[i];
    return art ? Deck.KIT + art : "";
  };

  function showPage() {
    if (!isOpen) return;
    const p = deck.story.pages[deck.page];
    let held = deck.page; // a page without a picture keeps the last one, the way a book stays open
    while (held > 0 && !pictureOf(held)) held--;
    const src = pictureOf(held);
    const pic = $("pic");
    $("frame").classList.toggle("none", !on[VISUAL] || !src);
    if (src && pic.getAttribute("src") !== src) pic.src = src;
    pic.alt = deck.story.pages[held].alt || "";
    const words = $("words");
    const blank = !on.some(Boolean);
    const silent = !on[TEXT] && !blank;
    words.innerHTML = blank ? "Blank tape." : silent ? "" : lit(p);
    words.classList.toggle("ruled", silent);
    words.classList.toggle("huge", !silent && words.textContent.length < 14);
    words.classList.toggle("still", blank || deck.ended || (!deck.playing && deck.time < 0.1));
    Deck.light(words, deck.word);
    fit(words, words.textContent.length);
    $("prev").disabled = deck.page === 0;
    $("next").disabled = deck.page === deck.story.pages.length - 1;
    markCells();
    showTime();
    showReader();
  }

  /** Whose voice is this? Say it plainly. */
  function showReader() {
    const yours = deck.yours[deck.page];
    const page = `Page ${deck.page + 1}`;
    const ours = tape === houseNow;
    $("undo").hidden = !yours;
    $("note").textContent = yours
      ? `${page} is read by you.`
      : !ours && !deck.files[deck.page]
        ? `${page} has no recording. Yours goes here.`
        : reader() ? `${page} is read by ${reader()}.${ours ? " Yours goes here." : ""}` : "";
    $("record").textContent = yours ? "Read it again" : "Read it yourself";
  }

  /** The largest size at which this sentence fills its space. */
  function fit(box, letters) {
    if (!letters) return;
    box.style.setProperty("--fit", "10px");
    const { clientWidth: w, clientHeight: h } = box;
    const huge = box.classList.contains("huge");
    let size = clamp(Math.sqrt((w * h * 1.1) / (letters * (huge ? 0.8 : 0.52))), 14, huge ? 300 : 120);
    box.style.setProperty("--fit", size + "px");
    while (size > 14 && (box.scrollHeight > box.clientHeight + 4 || box.scrollWidth > w + 1)) box.style.setProperty("--fit", (size *= 0.96) + "px");
    box.classList.toggle("long", box.scrollHeight > box.clientHeight + 4);
    box.scrollTop = 0;
  }
  /** A page too long for its space scrolls along with the reading. */
  function follow(box) {
    const now = box.classList.contains("long") && box.querySelector(".now");
    if (now) box.scrollTop = now.offsetTop - box.offsetTop - box.clientHeight / 2;
  }

  function showTime(extra = 0) {
    const [page, now] = [`Page ${deck.page + 1} of ${deck.story.pages.length}`, clock(Math.min(deck.time, deck.total) + extra)];
    $("where").replaceChildren(el("span", { textContent: page }), " ", el("span", {}, now, el("i", { textContent: ` of ${clock(deck.total)}` })));
    $("float-where").textContent = take ? `Recording page ${take.page + 1}` : `${page}, ${now}`;
    $("seek").max = Math.round(deck.total);
    $("seek").value = Math.floor(deck.time);
    $("seek").setAttribute("aria-valuetext", `${page}, ${now} of ${clock(deck.total)}`);
  }

  let shift = 0; // how far the tape has run past on a narrow screen
  function moveHead() {
    const at = lay[deck.page];
    if (!at) return;
    const x = at.x + at.w * clamp(deck.pos / deck.length(), 0, 1);
    const aim = clamp(calm.matches ? at.x : x - room * 0.3, 0, wide - room);
    shift = deck.playing && !calm.matches ? shift + (aim - shift) * 0.2 : aim;
    if (wide === room) shift = 0;
    for (const t of timed) t.style.translate = shift ? `${-shift}px` : "";
    for (const h of heads) h.style.transform = `translateX(${x - shift}px)`;
  }

  const spinners = [all(".spin-l"), all(".spin-r")];
  /** Turn the reels the way 4.76 centimetres of tape a second would. */
  function reels(extra = 0) {
    const [full, bare, speed] = [23, 11.5, 47.6];
    const t = deck ? deck.time + extra : 0;
    const drop = (full ** 2 - bare ** 2) / (deck ? deck.total : 1);
    const left = Math.sqrt(full ** 2 - drop * t);
    const right = Math.sqrt(bare ** 2 + drop * t);
    const turn = (mm) => ((-2 * speed * mm) / drop) * (180 / Math.PI);
    $("pack-l").setAttribute("r", left * 10);
    $("pack-r").setAttribute("r", right * 10);
    if (calm.matches) return; // the tape still passes from reel to reel, but nothing spins
    for (const e of spinners[0]) e.setAttribute("transform", `rotate(${turn(full - left) % 360})`);
    for (const e of spinners[1]) e.setAttribute("transform", `rotate(${turn(right - bare) % 360})`);
  }

  /* ---------------------------------------------- the deck */

  let waved = false;
  let loud = 0;
  let shown = "";
  function wire(d) {
    const mine = (fn) => (e) => d === deck && fn(e);
    d.on("state", mine(({ playing, loading }) => {
      if (playing || loading) setOpen(true);
      hero.classList.toggle("playing", playing);
      showEnd(false);
      if (!take) $("play").textContent = loading ? "Loading" : playing ? "Pause" : "Play";
      $("next").classList.remove("wanted");
      if (playing && tape && !waved) {
        waved = true; // the recordings are decoded now, so the waves can be drawn
        drawTape();
      }
      if (playing) $("words").classList.remove("still");
      if (!playing) inks[VOICE].style.transform = "";
      if (playing) {
        const before = unheard;
        unheard = d.unread
          ? "This browser cannot decode the recording, so the words run without it."
          : tape === houseNow && !window.STORY_VOICE ? "The voice did not load. Reload the page to hear it." : "";
        if (unheard && !d.yours[d.page]) say(unheard);
        else if (before && !unheard) tellState();
      }
      showKid();
      showFloat();
    }));
    d.on("page", mine(({ page }) => {
      if (onlyKid && d.playing && page !== deskPage()) {
        onlyKid = false; // the small half asked for one page, and that was it
        d.pause();
        return d.go(deskPage());
      }
      applyMix();
      showEnd(false);
      showPage();
      showKid();
      showFloat();
      if (hot < 0) tellState();
    }));
    d.on("word", mine(({ word }) => {
      Deck.light($("words"), word);
      follow($("words"));
      if (d.page === deskPage()) Deck.light($("kid-words"), word);
    }));
    d.on("voice", mine(({ speaking }) => rows[SOUND].classList.toggle("dip", speaking)));
    d.on("chime", mine(() => {
      if (on[BEHAVIOR]) return;
      d.pause(); // nobody told this page when to turn
      $("next").classList.add("wanted");
    }));
    d.on("take", mine(() => {
      showReader();
      if (tape) drawTape();
      showTime();
    }));
    d.on("end", mine(() => showEnd(true)));
    d.on("tick", mine(() => {
      moveHead();
      reels();
      loud += (d.level() - loud) * 0.45;
      if (!calm.matches) inks[VOICE].style.transform = d.playing && on[VOICE] ? `scaleY(${1 + loud * 0.3})` : "";
      // the length changes too, when your take is shorter than the one it replaces
      const now = `${d.page} ${Math.floor(d.time)} ${Math.round(d.total)}`;
      if (now === shown) return;
      shown = now;
      showTime();
    }));
  }

  /** The last page has been read: the words stand, and the next tape is yours to make. */
  function showEnd(yes) {
    if (hero.classList.contains("ended") === yes) return;
    hero.classList.toggle("ended", yes);
    $("make").hidden = !yes;
    $("record").hidden = yes;
    if (!yes) return;
    $("play").textContent = "Play again";
    $("words").classList.add("still");
    tellState();
  }

  const levels = { voice: 1, music: 1 };
  function applyMix() {
    deck.mix({
      voice: on[VOICE] ? levels.voice : 0,
      music: on[SOUND] && deck.moods[deck.page] ? levels.music : 0,
      chime: on[BEHAVIOR] ? 1 : 0,
    });
  }

  /** Press once: the sound starts from this very click, the file opens at the same time. */
  async function openTape(page) {
    if (take) return record(); // play while recording means: finish, and let me hear it
    if (fault) tellState();
    stopSmall();
    deck.play(page).catch(() => {});
    if (!tape) insertHouse(await houseTape());
  }
  /** The first tape has the same story the deck already plays, so it can arrive mid-sentence. */
  function insertHouse(t) {
    if (tape) return;
    houseNow = tape = t;
    steady(drawTape);
    showPage();
    tellState();
  }

  /* ---------------------------------------------- switches */

  function flick(i) {
    on[i] = !on[i];
    offOrder = offOrder.filter((k) => k !== i);
    if (!on[i]) offOrder.push(i);
    rows[i].querySelector(".switch").setAttribute("aria-checked", on[i]);
    glide(() => {
      rows[i].classList.toggle("off", !on[i]);
      rows[i].classList.toggle("on", on[i]);
      weigh();
    }, 360);
    applyMix();
    drawLabel();
    showPage();
    if (!take) tellState();
  }
  const say = (text) => ($("status").textContent = text);
  let fault = false; // the line is about a microphone that did not open
  let unheard = ""; // why there is no voice, when there should be one
  function tellState() {
    fault = false;
    if (unheard && on[VOICE] && !deck.ended && !deck.yours[deck.page]) return say(unheard);
    const left = LAYERS.filter((_, i) => on[i]).join();
    const line = {
      [LAYERS.join()]: "Seven layers, all on. Switch one off.",
      "": "Nothing on it. Ready for yours.",
      Text: "Only the words. It is still a story.",
      Visual: "Only the pictures. Tell it yourself.",
      Voice: "Only a voice in the dark.",
    }[left];
    say(deck.ended ? `That was ${clock(deck.total)}. Side B is blank.` : line || WITHOUT[offOrder.at(-1)]);
  }

  /* ---------------------------------------------- the ZIP, listed */

  function drawZip() {
    const { manifest, assets, bytes, name } = tape;
    const list = entries(bytes);
    const top = Math.max(...list.map((e) => e.size));
    const colour = (n) => (/\.json$/.test(n) ? "#FFE368" : /\.(m4a|mp4|wav)$/i.test(n) ? "#F7801B" : "#DB2D1C");
    $("bars").replaceChildren(
      ...list.map((e) => {
        const li = el("li", {}, el("i"), el("span", { textContent: e.name }), el("b", { textContent: weight(e.size) }));
        li.style.cssText = `--n:${e.size / top};--c:${colour(e.name)}`;
        return li;
      }),
    );
    if (refused) return showRefused();
    const lines = Tape.report(manifest, assets);
    const warned = lines.filter((l) => l.level === "WARN").length;
    const advice = ["", " The yellow line is advice, not a fault.", " The yellow lines are advice, not faults."][Math.min(2, warned)];
    report([
      { level: "verdict", text: `This tape opens${deck.unread ? ", but this browser cannot play its recording" : " and plays"}.${advice}` },
      { text: `${name}, ${weight(bytes.length)}` },
      ...lines,
    ]);
    if (tape !== houseNow) {
      const go = el("button", { className: "go", textContent: "Play this tape" });
      go.onclick = () => {
        hero.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" });
        openTape();
      };
      $("report").append(el("li", {}, go));
    } else
      $("report").querySelector(".WARN span").append(el("span", { className: "plain", textContent: "In plain words: when a person reads, the file should say they agreed. A computer read this one. The reader cannot hear the difference, so it asks anyway." }));
  }
  let refused = null; // the last file that would not open: {name, why}. The tape before it stays in.
  function showRefused() {
    report([{ text: refused.name }, { level: "FAIL", text: refused.why }]);
    const back = el("button", { className: "ghost", textContent: "Show its report" });
    back.onclick = () => {
      refused = null;
      drawZip();
    };
    $("report").append(el("li", { className: "still-open" }, el("strong", { textContent: tape.name }), " is still the open tape. The bars are its files.", el("br"), back));
  }
  function report(lines) {
    $("report").replaceChildren(
      ...lines.map(({ level, text }) => {
        const li = el("li", { className: level || "" });
        if (/^[A-Z]/.test(level)) li.append(el("b", { textContent: level }));
        li.append(el("span", { textContent: text }));
        return li;
      }),
    );
  }

  async function readFile(file) {
    if (!file) return;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const next = { name: file.name, bytes, ...Tape.open(bytes) };
      const fresh = new FileDeck(next);
      setOpen(true);
      insert(next, fresh);
      $("house").hidden = false;
      const mine = deck;
      await mine.prepare();
      if (mine !== deck) return;
      waved = true;
      drawTape();
      showPage();
      say(mine.files.some(Boolean) ? "Your tape is in. Switch a layer off." : "Your tape is in. It has no recording, so the words keep time.");
    } catch (e) {
      // the checker explains itself; anything else is a value of the wrong kind
      refused = { name: file.name, why: e.name === "TypeError" ? "The manifest holds a value this page cannot read" : e.message };
      insertHouse(await houseTape()); // the bars always belong to a tape that opened
      drawZip();
    }
    $("report").scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" });
  }

  /* ---------------------------------------------- a complete small player */

  // Printed on the page with player.toString(), then run. What you read is what runs.
  async function player({ manifest, assets }, box) {
    const file = (path, type) =>
      URL.createObjectURL(new Blob([assets.get(path)], { type }));
    const voice = new Audio();
    for (const { illustration = {}, text = {} } of manifest.pages) {
      const picture = Object.assign(new Image(), { alt: illustration.alt || "" });
      if (assets.has(illustration.url)) picture.src = file(illustration.url);
      const words = document.createElement("p");
      words.textContent = text.content;
      box.replaceChildren(picture, words, voice);
      if (assets.has(text.audioUrl)) {
        const type = text.audioUrl.endsWith(".wav") ? "audio/wav" : "audio/mp4";
        voice.src = file(text.audioUrl, type);
        await voice.play();
        await new Promise((turn) => (voice.onended = turn));
      } else await new Promise((turn) => setTimeout(turn, 6000)); // time to read
    }
  }
  const code = player.toString().replace(/^ {2}/gm, "");

  let small = null; // the pages the small player still has to show
  function stopSmall() {
    if (!small) return;
    small.length = 0; // it asks for the next page and there is none
    small = null;
    $("box").querySelector("audio")?.pause();
    $("run").textContent = "Run it on the open tape";
    $("ran").textContent = "Stopped.";
  }
  async function runSmall() {
    if (small) return stopSmall();
    dropTake();
    deck.pause();
    const mine = (small = []);
    $("run").textContent = "Stop it";
    $("ran").textContent = "";
    try {
      const { name, manifest, assets } = tape || (await houseTape());
      if (small !== mine) return;
      mine.push(...manifest.pages);
      const spoken = mine.some((p) => assets.has(p.text?.audioUrl));
      $("ran").textContent = `Playing ${name}. No styling, no melody, no lit words. ${spoken ? "Still a story." : "It has no recording, so each page stays for six seconds."}`;
      await player({ manifest: { ...manifest, pages: mine }, assets }, $("box"));
      if (small !== mine) return;
      stopSmall();
      $("ran").textContent = "That was the whole tape.";
    } catch (e) {
      if (small !== mine) return;
      stopSmall();
      $("ran").textContent = `The browser stopped it: ${e.message}`;
    }
  }

  async function copyCode() {
    try {
      if (!allowed("clipboard-write")) throw 0;
      await navigator.clipboard.writeText(code);
      $("copy").textContent = "Copied";
    } catch {
      getSelection().selectAllChildren($("code"));
      $("copy").textContent = "Selected. Copy it from here.";
    }
    setTimeout(() => ($("copy").textContent = "Copy the code"), 2600);
  }

  /* ---------------------------------------------- the rule, tested for real */

  async function sneak() {
    const { manifest, assets } = await houseTape();
    const fake = structuredClone(manifest);
    fake.pages[0].text.audioUrl = "assets/narration-1.webm";
    const bite = $("bite");
    try {
      SSYNC.packStorysync(fake, assets);
      bite.textContent = "It got through.";
    } catch (e) {
      bite.textContent = e.message;
    }
    bite.hidden = false;
  }

  /* ---------------------------------------------- length and weight */

  function drawSize() {
    const long = clock(deck.total);
    $("long").textContent = long;
    $("long").style.setProperty("--long", long.length / 4);
    $("long-bar").style.transform = `scaleX(${clamp(deck.total / 300, 0, 1)})`;
    const mb = tape.bytes.length / 1e6;
    $("heavy").replaceChildren(mb.toFixed(1), el("small", { textContent: "MB" }));
    $("heavy").style.setProperty("--long", (mb.toFixed(1).length + 1) / 4);
    $("heavy-bar").style.transform = `scaleX(${clamp(mb / 15, 0, 1)})`;
  }

  /* ---------------------------------------------- one page, two people */

  const deskPage = () => Math.min(4, deck.story.pages.length - 1);
  function drawDesk() {
    const i = deskPage();
    const src = pictureOf(i);
    if (src) $("kid-pic").src = src;
    $("kid-pic").alt = deck.story.pages[i].alt || "";
    $("kid-words").innerHTML = lit(deck.story.pages[i]);
    Deck.light($("kid-words"), deck.page === i ? deck.word : -1);
    for (const r of all("#moods input")) r.checked = r.value === deck.moods[i];
    $("wait").textContent = `${deck.pauses[i].toFixed(1)} s`;
    // the page as the file has it, with what the desk changed marked
    const page = structuredClone(tape?.manifest.pages[i] || {});
    page.music = deck.moods[i] || "";
    page.timing = { ...page.timing, autoPause: `${+deck.pauses[i].toFixed(1)}s` };
    $("json").replaceChildren(
      ...codeLines(JSON.stringify(page, null, 2), (line) => (/^ +"(music|autoPause)"/.test(line) ? "mark" : "span")),
    );
    $("json").previousElementSibling.textContent = `Page ${i + 1} in manifest.json`;
  }
  let onlyKid = false; // playing because of the large button: one page, then stop
  function showKid() {
    const reading = deck.playing && deck.page === deskPage();
    $("two").classList.toggle("reading", reading);
    $("kid-words").classList.toggle("still", !reading);
    $("kid-play").setAttribute("aria-label", reading ? "Pause this page" : "Play this page");
  }
  function playKid() {
    if (deck.playing && deck.page === deskPage()) return deck.pause();
    openTape(deck.page === deskPage() && deck.pos > 0 ? undefined : deskPage());
    onlyKid = true;
  }
  /** The desk edits the open tape's own page, so the stripes above change with it. */
  async function edit(change) {
    if (!tape) insertHouse(await houseTape());
    change(deskPage());
    applyMix();
    drawTracks();
    drawSize();
    drawDesk();
  }

  /* ---------------------------------------------- your voice */

  /** A frame can be told not to use a thing. Ask first, so the browser has nothing to complain about. */
  const allowed = (what) => document.featurePolicy?.allowsFeature(what) !== false;
  let asking = false;
  /** The words have to be on screen before the microphone listens. */
  function bringWords() {
    const { top, bottom } = $("stage").getBoundingClientRect();
    if (top >= 0 && bottom <= innerHeight) return;
    scrollTo({ top: scrollY + hero.getBoundingClientRect().top, behavior: calm.matches ? "auto" : "smooth" });
    return new Promise((ok) => setTimeout(ok, calm.matches ? 50 : 650));
  }
  function noMic({ name }) {
    if (!allowed("microphone") || name === "SecurityError") return "There is no microphone in this preview, so the page keeps the voice it has.";
    if (name === "NotAllowedError") return `The browser kept the microphone shut. Allow it for this page${self === top ? " and try again." : ", or open the page in its own tab."}`;
    return "No microphone found. Plug one in, or make a tape in the Creator.";
  }
  const discard = (d, t, page) => t.stop().then((kept) => (kept ? d.resetVoice(page) : tape && d === deck && drawTracks()));

  function setTaking(yes) {
    hero.classList.toggle("taking", yes);
    $("seek").disabled = yes;
    $("play").textContent = yes ? "Stop and listen" : "Play";
    showFloat();
    if (!yes) inks[VOICE].style.transform = "";
  }
  function dropTake() {
    if (!take) return;
    discard(deck, take, take.page);
    take = null;
    setTaking(false);
    tellState();
  }

  async function record() {
    if (asking) return;
    if (take) return keepTake();
    if (!allowed("microphone")) {
      fault = true;
      return say(noMic({}));
    }
    asking = true;
    stopSmall();
    deck.pause();
    await bringWords();
    say("Waiting for the microphone.");
    const [d, page] = [deck, deck.page];
    try {
      const t = await d.record(page);
      stopSmall();
      // it can take a while to say yes: the tape may be playing, turned or gone by now
      if (d !== deck || !isOpen || d.playing || d.page !== page) {
        if (d === deck && isOpen) say("The page had turned by then, so nothing was recorded. Try once more.");
        return void discard(d, t, page);
      }
      d.seek(d.offset(page));
      take = { ...t, page, since: performance.now(), heard: [] };
      setTaking(true);
      showPage();
      $("play").focus({ preventScroll: true });
      say(`Recording page ${page + 1}. Read the words, then stop.`);
      listen();
    } catch (e) {
      say(noMic(e));
      fault = true;
    } finally {
      asking = false;
    }
  }
  /** While you read: the reels turn and your voice is drawn into its place on the stripe. */
  function listen() {
    if (!take) return;
    const { heard, page, since } = take;
    const t = (performance.now() - since) / 1000;
    const loudness = take.level();
    if (heard.length < t * 16) {
      heard.push(loudness);
      const lines = heard.map((v, k) => bar(k + 0.5, 50, Math.max(3, v * 46)));
      const spot = tracks[VOICE].querySelector(`[data-page="${page}"]`);
      spot?.classList.add("live");
      spot?.replaceChildren(drawing(lines.join(""), Math.max(24, heard.length)));
      showTime(t);
    }
    $("play").style.setProperty("--level", loudness.toFixed(3));
    if (!calm.matches) inks[VOICE].style.transform = on[VOICE] ? `scaleY(${1 + loudness * 0.3})` : "";
    reels(t);
    requestAnimationFrame(listen);
  }
  async function keepTake() {
    const { stop, page } = take;
    take = null;
    setTaking(false);
    const kept = await stop();
    if (tape) drawTracks();
    say(kept ? `That is you on page ${page + 1}. It stays on this page and nowhere else.` : "Nothing to hear yet. Try once more, a little closer.");
    $(kept ? "play" : "record").focus({ preventScroll: true });
    if (kept) deck.play(page);
  }

  /* ---------------------------------------------- wiring */

  /** The strip at the bottom: what you hear, or what hears you, once its buttons are off the screen. */
  const showFloat = () => {
    const kid = $("kid-play").getBoundingClientRect();
    const byKid = $("two").classList.contains("reading") && kid.top < innerHeight && kid.bottom > 0;
    const away = (deck.playing || !!take) && !byKid && $("play").getBoundingClientRect().bottom <= 0;
    $("float").hidden = !away;
    $("float-pause").textContent = take ? "Stop and listen" : "Pause the story";
    document.body.classList.toggle("docked", away);
  };

  hero.addEventListener("click", () => (onlyKid = false), true);
  $("open").onclick = () => {
    openTape();
    bringWords(); // on a low screen the button sits below where the story opens
  };
  $("own").onclick = () => $("file").click();
  $("play").onclick = () => (deck.playing ? deck.pause() : openTape());
  $("next").onclick = () => ($("next").classList.contains("wanted") ? deck.play(deck.page + 1) : deck.next());
  $("prev").onclick = () => deck.prev();
  $("float-pause").onclick = () => (take ? record() : deck.pause());
  $("record").onclick = record;
  $("undo").onclick = () => {
    deck.pause();
    deck.resetVoice();
    tellState();
    $("play").focus({ preventScroll: true }); // this button has just gone
  };
  $("eject").onclick = () => {
    dropTake();
    deck.pause();
    deck.go(0);
    setOpen(false);
    drawTape();
    reels();
    $("open").focus({ preventScroll: true });
  };
  rows.forEach((r, i) => {
    const name = r.querySelector(".name");
    r.querySelector(".switch").onclick = () => flick(i);
    // only a hand that moves is asking: stripes also slide under a mouse that rests
    r.onpointermove = (e) => e.pointerType === "mouse" && (e.movementX || e.movementY) && ask(i);
    name.onfocus = () => ask(i);
    name.onblur = () => ask(-1);
    name.onclick = () => ask(i);
  });
  $("band").onpointerleave = (e) => e.pointerType === "mouse" && ask(-1);
  $("lane").onclick = (e) => {
    if (take) return;
    const x = e.clientX - $("lane").getBoundingClientRect().left + shift;
    const i = Math.max(0, lay.findLastIndex((p) => p.x <= x));
    deck.seek(deck.offset(i) + (deck.length(i) * (x - lay[i].x)) / lay[i].w);
  };
  $("seek").oninput = (e) => deck.seek(+e.target.value);

  $("file").onchange = (e) => {
    readFile(e.target.files[0]);
    e.target.value = "";
  };
  $("house").onclick = async () => {
    const t = await houseTape();
    houseNow = t;
    insert(t);
    $("house").hidden = true;
    say("The first tape is back in. Switch a layer off.");
  };
  let drags = 0;
  addEventListener("dragenter", () => document.body.classList.toggle("dragging", ++drags > 0));
  addEventListener("dragleave", () => document.body.classList.toggle("dragging", --drags > 0));
  addEventListener("dragover", (e) => e.preventDefault());
  addEventListener("drop", (e) => {
    e.preventDefault();
    drags = 0;
    document.body.classList.remove("dragging");
    readFile(e.dataTransfer.files[0]);
  });

  $("run").onclick = runSmall;
  $("copy").onclick = copyCode;
  $("cheat").onclick = sneak;
  $("kid-play").onclick = playKid;
  $("moods").append(
    ...SSYNC.MOOD_NAMES.map((m) =>
      el("label", {}, el("input", { type: "radio", name: "mood", value: m, onchange: () => edit((i) => deck.setMood(m, i)) }), m),
    ),
  );
  $("less").onclick = () => edit((i) => deck.setPause(deck.pauses[i] - 0.5, i));
  $("more").onclick = () => edit((i) => deck.setPause(deck.pauses[i] + 0.5, i));
  for (const k of ["voice", "music"])
    $("lv-" + k).oninput = (e) => {
      levels[k] = e.target.value / 100;
      applyMix();
    };

  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !isOpen || take || asking) return;
    const loose = e.target === document.body;
    const inside = hero.contains(e.target) && e.target !== $("seek");
    const act =
      (loose && e.key === " " && (() => $("play").click())) ||
      ((loose || inside) && { ArrowRight: () => $("next").click(), ArrowLeft: () => $("prev").click() }[e.key]);
    if (!act) return;
    e.preventDefault();
    act();
  });
  addEventListener("scroll", showFloat, { passive: true });
  let width = 0;
  addEventListener("resize", () => {
    if (width === innerWidth) return;
    width = innerWidth;
    weigh();
    if (tape) drawTracks();
    showPage();
  });

  deck = new Deck();
  wire(deck);
  weigh();
  reels();
  $("code").replaceChildren(...codeLines(code));
  $("count").textContent = code.split("\n").length;
  // the sections further down show real bytes, so unzip quietly when they come near
  new IntersectionObserver(async (seen, watch) => {
    if (!seen.some((s) => s.isIntersecting || s.boundingClientRect.top < 0)) return; // or already past it, after a reload
    watch.disconnect();
    insertHouse(await houseTape());
  }, { rootMargin: "500px" }).observe($("zip"));
})();
