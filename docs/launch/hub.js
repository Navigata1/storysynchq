// The hub and its viewer. Each page opens in a frame under one bar; the address keeps the place.
const PAGES = {
  "hang-up-bag": ["The hang-up bag", "1-library/index.html"],
  "house-lights": ["House lights", "3-one-page/index.html"],
  "blank-tape": ["The blank tape", "2-blank-tape/index.html"],
  studio: ["Studio prototype", "studio/index.html"],
  "state-of-the-union": ["State of the Union", "union.html"],
  "plan-of-attack": ["Plan of attack", "plan.html"],
};
const hub = document.getElementById("hub"), viewer = document.getElementById("viewer");
const select = viewer.querySelector("select"), title = document.title;
let frame = viewer.querySelector("iframe"), place = 0, from = null;

for (const [name, [label]] of Object.entries(PAGES)) select.add(new Option(label, name));
select.onchange = () => (location.hash = select.value);

function show() {
  const name = decodeURIComponent(location.hash.slice(1)), page = PAGES[name];
  if (page && viewer.hidden) place = scrollY;
  hub.hidden = !!page;
  viewer.hidden = !page;
  // A new frame every time: leaving a page must stop its story, and Back must not step through it.
  const next = frame.cloneNode();
  next.removeAttribute("src");
  if (page) {
    next.src = page[1];
    next.title = page[0];
    select.value = name;
    for (const a of viewer.querySelectorAll("nav a"))
      a.hash === `#${name}` ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  }
  frame.replaceWith(next);
  frame = next;
  document.title = page ? `${page[0]} · StorySync` : title;
  if (page) { from = name; next.focus(); }
  else { scrollTo(0, place); if (from) hub.querySelector(`a[href="#${from}"]`)?.focus({ preventScroll: true }); from = null; }
}
addEventListener("hashchange", show);
// The reports ask for each other by file name.
addEventListener("message", (e) => {
  if (e.source !== frame.contentWindow || typeof e.data?.open !== "string") return;
  const found = Object.entries(PAGES).find(([, [, file]]) => file === e.data.open);
  if (found || e.data.open === "index.html") location.hash = found ? found[0] : "";
});
if (location.hash.length > 1) show();
