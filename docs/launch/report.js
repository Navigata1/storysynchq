// Inside the hub's frame the hub has the menu, so the report's own steps aside and its links ask the hub.
if (parent !== window) {
  document.documentElement.classList.add("framed");
  addEventListener("click", (e) => {
    const link = e.target.closest("a[href]"), file = link?.getAttribute("href");
    if (!file || !/^[\w/-]+\.html$/.test(file)) return;
    e.preventDefault();
    parent.postMessage({ open: file }, "*");
  });
}
