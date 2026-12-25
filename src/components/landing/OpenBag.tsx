import { BagFront } from "./BagFront";
import type { Story } from "./story";

/** The demo tape's own bag, laid open: a `.storysync` file, part by part. */
export function OpenBag({ title, author, source }: Pick<Story, "title" | "author"> & { source: string }) {
  const fileName = title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return (
    <section className="unpack" id="bag">
      <div className="unpack__top">
        <h2>What is in the bag</h2>
        <svg className="grip" viewBox="60 0 400 132" aria-hidden="true">
          <path d="M14 142l70 0c18 0 24-10 32-28l24-62c10-24 22-32 48-32h144c26 0 38 8 48 32l24 62c8 18 14 28 32 28h70z" fill="#8a4a00" opacity=".22" transform="translate(16 18)" />
          <path fillRule="evenodd" d="M64 132h20c18 0 24-10 32-28l24-62c10-24 22-32 48-32h144c26 0 38 8 48 32l24 62c8 18 14 28 32 28h20zM190 44a22 22 0 0 0 0 44h140a22 22 0 0 0 0-44z" fill="#0d5557" />
          <path d="M100 129c13-5 18-13 22-23l24-62c9-21 19-28 44-28h142" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".5" />
          <path d="M168 66a22 22 0 0 1 22-22h140a22 22 0 0 1 22 22c0-9-10-15-22-15H190c-12 0-22 6-22 15z" fill="#001f1e" opacity=".5" />
        </svg>
        <p>It all travels as one file. The format is public, so anyone can see how it works.</p>
      </div>
      <div className="unpack__bar" aria-hidden="true" />
      <div className="vinyl">
        <svg className="vinyl__glint" viewBox="0 0 1240 1000" preserveAspectRatio="none" aria-hidden="true"><path d="M880 0h170L470 1000H300z" opacity=".17" /><path d="M1090 0h36L546 1000h-36z" opacity=".32" /><path d="M14 330V8h140z" opacity=".5" /></svg>
        <p className="vinyl__label">{fileName}<b>.storysync</b></p>
        <div className="part part--book">
          <svg viewBox="0 0 320 316" role="img" aria-label={`The book, ${title}`}><path d="M20 22h292v292H20z" fill="#8a4a00" opacity=".24" /><path d="M6 4h294v296H6z" fill="#b9c8c2" /><path d="M6 4h291v293H6z" fill="#fff" /><use href="#cover-star" x="4" y="2" width="288" height="288" /><path d="M4 2h12v288H4z" fill="#001f1e" opacity=".2" /></svg>
          <div><h3>The book</h3><p>Your pictures, and the words that go with them.</p></div>
        </div>
        <div className="part part--tape">
          <svg viewBox="0 0 312 204" role="img" aria-label="The cassette"><rect x="12" y="13" width="298" height="190" rx="11" fill="#8a4a00" opacity=".24" /><use href="#cassette-star" width="300" height="191" /></svg>
          <div><h3>The tape</h3><p>A voice, a feeling for the melody that dips under it, and when to turn the page.</p></div>
        </div>
        <div className="part part--slip">
          <dl className="due">
            <div><dt>Title</dt><dd>{title}</dd></div>
            <div><dt>Made by</dt><dd>{author}</dd></div>
            <div><dt>Read by</dt><dd>A computer</dd></div>
            <div><dt>Permission</dt><dd>House demo, no person recorded</dd></div>
          </dl>
          <div><h3>The slip</h3><p>Who made it, who read it, and who gave permission.</p></div>
        </div>
        <BagFront source={source} />
      </div>
    </section>
  );
}
