// Gives a double-clicked .storysync file to the reader through its own file picker, so the app
// checks and opens it exactly as if a person had chosen it.
if (location.pathname.replace(/\/$/, "") === "/read") {
  addEventListener("DOMContentLoaded", async () => {
    const bytes = await window.__TAURI_INTERNALS__.invoke("take_tape");
    if (!bytes.byteLength) return;
    const ready = () => {
      const input = document.querySelector('input[type="file"][accept*=".storysync"]');
      // React marks an element once its handlers are attached; before that a change is lost.
      return input && Object.keys(input).some((key) => key.startsWith("__reactProps")) ? input : null;
    };
    let input;
    while (!(input = ready())) await new Promise((done) => setTimeout(done, 50));
    const files = new DataTransfer();
    files.items.add(new File([bytes], "story.storysync"));
    input.files = files.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
}
