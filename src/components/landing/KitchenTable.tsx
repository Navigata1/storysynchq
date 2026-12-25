import type { CSSProperties } from "react";
import Link from "next/link";
import { Crayons, GiftCover, Heard, MakeFor } from "./feelings";

/** Four things on the cloth, left to right, and what to do with each written on its border. */
export function KitchenTable() {
  return (
    <section className="make" id="make">
      <h2>Everything you need is on the kitchen table.</h2>
      <MakeFor />
      <div className="cloth">
        <div className="step step--photo">
          <div className="step__top">
            <svg viewBox="0 0 500 610" role="img" aria-label="A phone held over a child's crayon drawing, with the whole snail in the frame">
              <g transform="rotate(-4 250 270)">
                <path d="M22 18h456v452H22z" fill="#0d5557" opacity=".2" transform="translate(9 11)" />
                <path d="M22 18h456v452H22z" fill="#fff" /><path d="M22 18h456v452H22z" fill="none" stroke="#0d5557" strokeOpacity=".18" strokeWidth="1.5" />
                <use href="#snail-title" x="62" y="14" width="376" height="376" />
                <use href="#snail" x="80" y="126" width="326" height="326" />
                <g fill="none" strokeLinecap="round" strokeLinejoin="round" filter="url(#wax)">
                  <path d="M72 420V320M72 372c-20-2-26-14-26-26M72 390c14-2 22-10 24-22" stroke="#3c8f5a" strokeWidth="8" />
                  <path d="M72 302c-16-22-38-2-20 10-20 14 4 34 20 14 16 20 40 0 20-14 18-12-4-32-20-10z" stroke="#e8742c" strokeWidth="8" /><path d="M71 313l2 1" stroke="#f8c63a" strokeWidth="14" />
                  <path d="M424 170c12-8 24 4 18 16s-26 8-24-6 12-12 16-10M434 134v-18M462 152l14-12M466 184h16M456 210l12 12" stroke="#eeb21c" strokeWidth="9" />
                  <path transform="translate(8 0)" d="M404 262c-4 16-2 30 0 42 20 0 28-14 24-26s-14-18-24-16zM436 290c-8 8 4 20 10 10s-4-16-10-10M460 270c-2 16 0 28 2 36M452 284h14" stroke="#2f62b5" strokeWidth="6" />
                </g>
              </g>
              <g transform="rotate(-4 250 270)">
                <rect x="110" y="126" width="282" height="470" rx="44" fill="#0d5557" opacity=".25" transform="translate(30 34)" />
                <rect x="110" y="122" width="284" height="472" rx="45" fill="#081b1a" />
                <rect x="107" y="118" width="284" height="472" rx="45" fill="#27453f" />
                <rect x="111" y="122" width="276" height="464" rx="41" fill="#0b2422" />
                <rect x="121" y="168" width="256" height="318" fill="#fff" />
                <svg x="121" y="168" width="256" height="318" viewBox="0 0 256 318"><use href="#snail" x="4" y="0" width="250" height="250" /></svg>
                <g fill="none" stroke="#d63e23" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"><path d="M137 226v-32h32M361 226v-32h-32M137 430v32h32M361 430v32h-32" /></g>
                <rect x="222" y="138" width="54" height="13" rx="6.5" fill="#27453f" />
                <circle cx="249" cy="536" r="29" fill="none" stroke="#fff" strokeWidth="5" /><circle cx="249" cy="536" r="21" fill="#fff" />
                <svg x="142" y="516" width="40" height="40" viewBox="0 0 288 288"><use href="#cover-dog" width="288" height="288" /></svg>
                <path d="M111 163a41 41 0 0 1 41-41h92L111 380z" fill="#fff" opacity=".07" />
              </g>
            </svg>
          </div>
          <div className="step__say">
            <h3 className="tape">Photograph the pages</h3>
            <p>Drawings, snapshots, a scrapbook. Point the camera at each one. On a computer, choose pictures you already have.</p>
          </div>
        </div>
        <div className="step step--voice">
          <div className="step__top">
            <svg viewBox="0 0 310 560" role="img" aria-label="A small microphone lying on the cloth, saying: Dot was not a fast snail.">
              <path d="M46 14h222c22 0 36 14 36 36v122c0 22-14 36-36 36h-92l-62 74-8-74H46c-22 0-36-14-36-36V50c0-22 14-36 36-36z" fill="#0d5557" opacity=".2" transform="translate(9 11)" />
              <path d="M46 14h222c22 0 36 14 36 36v122c0 22-14 36-36 36h-92l-62 74-8-74H46c-22 0-36-14-36-36V50c0-22 14-36 36-36z" fill="#fff" stroke="#0d5557" strokeOpacity=".2" strokeWidth="1.5" />
              <text className="fat" x="157" y="68" textAnchor="middle">Dot was not</text><text className="fat" x="157" y="104" textAnchor="middle">a fast snail.</text>
              <path d="M44 158c8-3 9-17 14-17s6 30 12 30 7-42 14-42 7 50 14 50 7-38 14-38 7 24 14 24 8-13 15-13 7 17 14 17 7-39 14-39 7 54 14 54 7-45 14-45 7 31 14 31 7-20 14-20 9 10 16 10 7-25 14-25 7 41 14 41 9-19 20-19" fill="none" stroke="#d63e23" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" filter="url(#wax)" />
              <path d="M268 512c18 18 24 44 6 84" fill="none" stroke="#0d5557" strokeOpacity=".2" strokeWidth="10" transform="translate(6 8)" />
              <path d="M268 512c18 18 24 44 6 84" fill="none" stroke="#0c2220" strokeWidth="10" />
              <path d="M266 510c18 18 24 44 6 84" fill="none" stroke="#5e7a75" strokeWidth="2.5" />
              <g transform="translate(110 332) rotate(48)">
                <g fill="#0d5557" opacity=".22" transform="translate(13 1)"><circle r="50" /><path d="M34-37h22l162 14c10 1 14 6 14 23s-4 22-14 23L56 37H34z" /></g>
                <path d="M44-36l172 14c10 1 14 6 14 22s-4 21-14 22L44 36z" fill="#d63e23" />
                <path d="M44 14l182-2c-1 6-4 9-10 10L44 36z" fill="#96260f" />
                <path d="M66-24l146 12" stroke="#f1836d" strokeWidth="6" strokeLinecap="round" />
                <path d="M206-23l10 1c10 1 14 6 14 22s-4 21-14 22l-10 1z" fill="#0c2220" />
                <rect x="92" y="-12" width="46" height="21" rx="10.5" fill="#0c2220" /><rect x="95" y="-9" width="20" height="15" rx="7.5" fill="#fff" />
                <circle r="49" fill="#aebfb9" /><circle r="48" cx="-1" fill="#eef4f1" /><circle r="48" cx="-1" fill="url(#gauze)" />
                <path d="M-34 22a42 42 0 0 0 52 18" fill="none" stroke="#5e7371" strokeOpacity=".45" strokeWidth="13" strokeLinecap="round" />
                <path d="M-36-14a40 40 0 0 1 20-22" fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" />
                <path d="M30-43h16a5 5 0 0 1 5 5v76a5 5 0 0 1-5 5H30z" fill="#f8c63a" /><path d="M30 14h21v24a5 5 0 0 1-5 5H30z" fill="#cf961a" />
              </g>
            </svg>
          </div>
          <div className="step__say">
            <h3 className="tape">Read each one aloud</h3>
            <p>One page at a time. If the dog barks, read that page again.</p>
          </div>
        </div>
        <div className="step step--feel">
          <div className="step__top"><Crayons /></div>
          <div className="step__say">
            <h3 className="tape">Pick a feeling</h3>
            <p>Eight moods of music, and every one dips when you speak. Press a crayon to hear it.</p>
          </div>
        </div>
        <Heard />
        <div className="step step--hand">
          <div className="step__top">
            <svg className="gift" viewBox="0 0 380 610" role="img" aria-label="The finished story in its bag, with a tag that says For Grandad" style={{ "--handle": "#d63e23", "--label": "#5d9c3c" } as CSSProperties}>
              <g transform="rotate(5 190 300) translate(14 40)">
                <use href="#bag-back" width="360" height="548" /><use href="#bag-label" width="360" height="548" /><use href="#bag-set" width="360" height="548" />
                <GiftCover />
                <text className="typed" x="180" y="156">Book and tape<tspan className="more">, 5 pages</tspan></text>
                <use href="#slip" x="228" y="438" width="86" height="86" />
                <use href="#cassette" x="36" y="412" width="174" height="111" />
                <use href="#bag-front" width="360" height="548" />
              </g>
              <path d="M190 118C150 30 96 10 66 58" fill="none" stroke="#0d5557" strokeOpacity=".2" strokeWidth="4" transform="translate(5 7)" />
              <path d="M190 118C150 30 96 10 66 58" fill="none" stroke="#14302e" strokeWidth="3.5" />
              <g transform="rotate(-13 66 60)">
                <path d="M2 62l28-28h72l28 28v88H2z" fill="#0d5557" opacity=".22" transform="translate(7 10)" />
                <path d="M2 62l28-28h72l28 28v88H2z" fill="#f8c63a" /><circle cx="66" cy="58" r="8" fill="#fff" /><circle cx="66" cy="58" r="5" fill="#14302e" />
                <text x="66" y="100" textAnchor="middle" className="fat tag">For</text><text x="66" y="130" textAnchor="middle" className="fat tag">Grandad</text>
              </g>
            </svg>
          </div>
          <div className="step__say">
            <h3 className="tape">Hand it over</h3>
            <p>One file, or one link once a grown-up signs in. It opens in the browser, with nothing to install.</p>
            <Link className="plain" href="/studio">Make one</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
