import type { Story } from "./story";

/**
 * Every drawing the page uses more than once: the bag and its handle, the cassette, the covers of
 * the stories on the rail, the crayon, the fridge handle. Rendered on the server and pointed at with
 * `<use href="#…">`, so none of it is in the page's JavaScript.
 */
export function Sprite({ title, cover }: Pick<Story, "title" | "cover">) {
  return (
    <svg className="sprite" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <filter id="wax" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="grain" />
          <feColorMatrix in="grain" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 4.7" result="holes" />
          <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="9" result="wobble" />
          <feDisplacementMap in="SourceGraphic" in2="wobble" scale="5" result="line" />
          <feComposite in="line" in2="holes" operator="in" />
        </filter>
        <clipPath id="deck-window"><rect x="60" y="64" width="180" height="52" rx="26" /></clipPath>
        <pattern id="mesh" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.4" fill="#7f9c96" /></pattern>
        <pattern id="gauze" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0h9M0 0v9" stroke="#7d938d" strokeWidth="2.5" /></pattern>
      </defs>

      {/* A compact cassette in its real proportions, 100.4 by 63.8 mm. --spin turns the hubs, --left and --right size the tape packs. */}
      <symbol id="cassette" viewBox="0 0 300 191">
        <rect width="300" height="191" rx="11" fill="#c2cfc9" />
        <rect width="297" height="187" rx="10" fill="#f5f8f4" />
        <rect className="art-tape-label" x="17" y="13" width="264" height="120" rx="8" />
        <rect x="29" y="22" width="240" height="32" rx="3" fill="#fff" />
        <rect x="60" y="64" width="180" height="52" rx="26" fill="#0f2e2c" />
        <g clipPath="url(#deck-window)">
          <g transform="translate(86.5 90)"><circle className="art-pack--left" r="62" fill="#6b4331" /></g>
          <g transform="translate(213.5 90)"><circle className="art-pack--right" r="62" fill="#6b4331" /></g>
          <path d="M118 60h26l-30 60H88z" fill="#fff" opacity=".13" />
        </g>
        <g transform="translate(86.5 90)"><use href="#hub" className="art-hub" /></g>
        <g transform="translate(213.5 90)"><use href="#hub" className="art-hub" /></g>
        <path d="M66 187l9-40h150l9 40z" fill="#dfe7e1" />
        <path d="M75 147h150l1.5 6H73.5z" fill="#c2cfc9" />
        <g fill="#0f2e2c"><circle cx="97" cy="173" r="5.5" /><circle cx="203" cy="173" r="5.5" /><rect x="121" y="169" width="8" height="8" rx="1.5" /><rect x="171" y="169" width="8" height="8" rx="1.5" /></g>
        <g fill="#c2cfc9"><circle cx="11" cy="177" r="4.5" /><circle cx="288" cy="177" r="4.5" /><circle cx="150" cy="163" r="4.5" /></g>
      </symbol>
      <symbol id="cassette-star" viewBox="0 0 300 191">
        <use href="#cassette" width="300" height="191" />
        <text x="149" y="45" textAnchor="middle" className="art-tape-title">{title}</text>
        <use href="#scrawl" className="art-tape-scrawl" />
      </symbol>
      <symbol id="scrawl" overflow="visible">
        <path d="M52 42c2-12 8-14 9-5s8 8 10-2 7-6 7 2 9 4 12-4 8 0 8 5 10 0 14-4M136 30c-2 8-3 12-1 14s8-2 12-6 6 0 6 5 10 0 13-4 7 0 8 4M196 32c8-4 12-1 8 4s-4 8 4 7 9-9 12-8 3 8 9 7 8-3 12-6" fill="none" stroke="#14302e" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </symbol>
      <symbol id="hub" overflow="visible">
        <circle r="18" fill="#fff" /><circle r="12.5" fill="#0f2e2c" />
        <g fill="#fff"><rect x="-2" y="-13" width="4" height="6" /><rect x="-2" y="-13" width="4" height="6" transform="rotate(60)" /><rect x="-2" y="-13" width="4" height="6" transform="rotate(120)" /><rect x="-2" y="-13" width="4" height="6" transform="rotate(180)" /><rect x="-2" y="-13" width="4" height="6" transform="rotate(240)" /><rect x="-2" y="-13" width="4" height="6" transform="rotate(300)" /></g>
      </symbol>

      {/* The hang-up bag: a back sheet, whatever is inside, then the front sheet with its handle. */}
      <symbol id="bag-back" viewBox="0 0 360 548" overflow="visible">
        <path d="M36 128h340v410a14 14 0 0 1-14 14H50a14 14 0 0 1-14-14z" className="art-cast" opacity=".13" />
        <path d="M12 118h336v404a14 14 0 0 1-14 14H26a14 14 0 0 1-14-14z" className="art-vinyl-back" />
      </symbol>
      <symbol id="bag-set" viewBox="0 0 360 548" overflow="visible">
        <path d="M58 196h288v290H58z" className="art-cast" opacity=".2" />
        <path d="M36 176h293v291H36z" fill="#b9c8c2" /><path d="M36 176h291v289H36z" fill="#fff" />
      </symbol>
      <symbol id="bag-label" viewBox="0 0 360 548" overflow="visible">
        <path d="M36 134h288v33H36z" fill="#fff" /><path d="M36 164h288v3H36z" fill="#14302e" opacity=".14" />
      </symbol>
      <symbol id="bag-front" viewBox="0 0 360 548" overflow="visible">
        {/* cassette pocket */}
        <path d="M22 420h206v104H34a12 12 0 0 1-12-12z" fill="#fff" opacity=".12" />
        <path d="M22 420h206v106" fill="none" stroke="#fff" strokeWidth="2.5" opacity=".9" />
        <path d="M22 425h202v100" fill="none" stroke="#0d5557" strokeWidth="1" opacity=".22" />
        {/* light on the front sheet */}
        <g fill="#fff">
          <path d="M262 120h46L170 536h-46z" opacity=".2" />
          <path d="M322 120h12L196 536h-12z" opacity=".34" />
          <path d="M26 250l0-116 40-6z" opacity=".55" />
        </g>
        <path d="M334 300c5 50 5 130 1 196" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".85" />
        {/* welded seam */}
        <path d="M12 118h336v404a14 14 0 0 1-14 14H26a14 14 0 0 1-14-14z" fill="none" stroke="#fff" strokeWidth="3" />
        <path d="M20 120v398a10 10 0 0 0 10 10h300a10 10 0 0 0 10-10V120" fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="3 4" opacity=".85" />
        <path d="M349.5 120v402a15 15 0 0 1-15 15.5H26" fill="none" stroke="#0d5557" strokeWidth="1.2" opacity=".35" />
        <use href="#bag-handle" />
      </symbol>
      <symbol id="bag-handle" overflow="visible">
        <g className="art-cast" opacity=".22"><path d="M22 110h352a8 8 0 0 1 0 28H22a8 8 0 0 1 0-28z" /></g>
        {/* wire hook. The rail runs from y 7 to 19: the hook crosses it on the right and its tip goes behind it on the left. */}
        <path className="art-hook-shade" d="M201 7.5c1.5 4 1 8-1 11.5" fill="none" stroke="#14302e" strokeWidth="6" opacity=".3" />
        <g fill="none" strokeLinejoin="round"><path d="M180 66V42c0-9 15-14 15-28a15 15 0 0 0-28.3-7M165 19v5" stroke="#5e7371" strokeWidth="7" /><path className="art-hook-bare" d="M167.3 6c-1.7 3-2.3 5-2.3 8v6" stroke="#5e7371" strokeWidth="7" /><path d="M165 24v1" stroke="#5e7371" strokeWidth="7" strokeLinecap="round" /><path d="M178.5 64V42c0-9 15-14 15-28a13.5 13.5 0 0 0-25-7" stroke="#dfe9e6" strokeWidth="2.2" /></g>
        {/* stiff plastic */}
        <path className="art-plastic" fillRule="evenodd" d="M12 94h84c10 0 12-5 16-14l6-12c4-8 8-10 16-10h92c8 0 12 2 16 10l6 12c4 9 6 14 16 14h84a9 9 0 0 1 9 9v12a9 9 0 0 1-9 9H12a9 9 0 0 1-9-9v-12a9 9 0 0 1 9-9zM146 72a10 10 0 0 0 0 20h68a10 10 0 0 0 0-20z" />
        <path d="M12 121.5h336a7 7 0 0 0 7-7V103c1.5 1 2 2.5 2 4v8a9 9 0 0 1-9 9H12a9 9 0 0 1-8.5-6c2 2.5 5 3.5 8.5 3.5zM146 72a10 10 0 0 0-10 10c0-4 5-7 10-7h68c5 0 10 3 10 7a10 10 0 0 0-10-10z" fill="#001f1e" opacity=".24" />
        <path d="M10 97.5h86c12 0 15-7 19-16l6-12c3-6 6-8 13-8h92" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity=".65" />
        <g fill="#001f1e" opacity=".28"><circle cx="30" cy="109" r="3.5" /><circle cx="330" cy="109" r="3.5" /></g>
      </symbol>
      <symbol id="slip" viewBox="0 0 96 96" overflow="visible">
        <path d="M0 0h96v96H0z" fill="#fff" />
        <path d="M0 24h96M0 42h96M0 60h96M0 78h96M48 24v72" stroke="#8fc3bb" strokeWidth="1.5" />
        <path d="M10 11h48" stroke="#14302e" strokeWidth="4" />
        <g fill="none" stroke="#d63e23" strokeWidth="3" strokeLinecap="round"><path d="M9 35l28-3" /><path d="M58 52l26 1" /><path d="M8 70l26 2" /></g>
      </symbol>

      {/* Covers for stories nobody has made yet. */}
      <symbol id="cover-dog" viewBox="0 0 288 288">
        <path d="M0 0h288v288H0z" fill="#d63e23" />
        <text className="art-cover-title" fill="#fff"><tspan x="20" y="44">The day we</tspan><tspan x="20" y="78">got the dog</tspan></text>
        {/* open box, back flaps */}
        <path d="M30 214l-22-34 76 18zM258 214l24-40-80 24z" fill="#b97a35" />
        <path d="M30 206h228v82H30z" fill="#8c5720" />
        {/* dog */}
        <path d="M96 288c-6-60 4-96 50-96s62 40 56 96z" fill="#fff" />
        <path d="M178 122c22-14 44 2 50 34 5 28-4 56-20 56-15 0-22-20-26-42z" fill="#d7e0da" />
        <path d="M92 152c0-42 22-62 56-62s56 20 56 62c0 26-4 58-24 72-16 11-48 11-64 0-20-14-24-46-24-72z" fill="#fff" />
        <path d="M148 90c34 0 56 20 56 62 0 12-1 25-4 37-24 6-46-8-50-34-3-20 1-44-2-65z" fill="#14302e" />
        <path d="M116 118C96 100 68 112 60 146c-7 30 0 62 18 62 17 0 26-22 30-46z" fill="#14302e" />
        <circle cx="123" cy="158" r="8" fill="#14302e" /><circle cx="126" cy="155" r="2.6" fill="#fff" />
        <circle cx="174" cy="158" r="8" fill="#fff" /><circle cx="174" cy="159" r="5" fill="#14302e" /><circle cx="176" cy="156" r="2" fill="#fff" />
        <path d="M136 206c2 26 26 26 28 0z" fill="#f59a8b" />
        <path d="M122 200c6 10 22 10 27 0 5 10 21 10 27 0" fill="none" stroke="#14302e" strokeWidth="4" strokeLinecap="round" />
        <path d="M131 178h36c4 0 5 4 3 7l-14 14c-4 4-10 4-14 0l-14-14c-2-3-1-7 3-7z" fill="#14302e" />
        {/* box front and paws */}
        <path d="M30 226h228v62H30z" fill="#d99c52" /><path d="M30 226h228v7H30z" fill="#efb971" />
        <path d="M30 226l-22 30 76-30zM258 226l24 34-84-34z" fill="#efb971" />
        <path d="M86 220h34a14 14 0 0 1 14 14c0 14-10 20-31 20s-31-6-31-20a14 14 0 0 1 14-14zM176 220h34a14 14 0 0 1 14 14c0 14-10 20-31 20s-31-6-31-20a14 14 0 0 1 14-14z" fill="#fff" />
        <path d="M94 243v10M110 243v10M184 243v10M200 243v10" stroke="#14302e" strokeWidth="3" strokeLinecap="round" />
      </symbol>

      <symbol id="cover-swim" viewBox="0 0 288 288">
        <path d="M0 0h288v288H0z" fill="#cfe9e2" />
        <text className="art-cover-title" fill="#14302e" style={{ fontSize: "29px" }}><tspan x="20" y="44">How Papa</tspan><tspan x="20" y="78">learned to swim</tspan></text>
        <path d="M0 176c24-14 48-14 72 0s48 14 72 0 48-14 72 0 48 14 72 0v112H0z" fill="#69b5ab" />
        {/* arms with float bands */}
        <path d="M92 226C66 206 46 172 42 128M196 226c26-20 46-54 50-98" fill="none" stroke="#a9683d" strokeWidth="26" strokeLinecap="round" />
        <path d="M56 184C48 170 44 158 42 146M232 184c8-14 12-26 14-38" fill="none" stroke="#f8c63a" strokeWidth="40" />
        <path d="M69 176c-7-12-10-22-12-34" fill="none" stroke="#fff" strokeWidth="5" opacity=".7" />
        {/* Papa */}
        <path d="M100 260v-34c0-16 18-26 44-26s44 10 44 26v34z" fill="#a9683d" />
        <path d="M99 158c0-34 18-54 45-54s45 20 45 54-18 54-45 54-45-20-45-54z" fill="#b97547" />
        <path d="M96 144c0-32 18-50 48-50s48 18 48 50c-28-10-68-10-96 0z" fill="#d63e23" />
        <path d="M106 128c4-14 14-22 28-24" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".6" />
        <path d="M97 148c28-9 66-9 94 0v9c-28-9-66-9-94 0z" fill="#14302e" />
        <circle cx="124" cy="155" r="17" fill="#14302e" /><circle cx="164" cy="155" r="17" fill="#14302e" />
        <circle cx="124" cy="155" r="11.5" fill="#fff" /><circle cx="164" cy="155" r="11.5" fill="#fff" />
        <circle cx="127" cy="157" r="4.5" fill="#14302e" /><circle cx="161" cy="157" r="4.5" fill="#14302e" />
        <path d="M144 176c-8-6-34-6-38 8 10 6 28 6 38-1 10 7 28 7 38 1-4-14-30-14-38-8z" fill="#14302e" />
        <path d="M135 194c5 5 13 5 18 0" fill="none" stroke="#14302e" strokeWidth="4" strokeLinecap="round" />
        {/* ring */}
        <path d="M52 236a92 27 0 1 0 184 0 92 27 0 1 0-184 0zm34-3a58 13 0 1 1 116 0 58 13 0 1 1-116 0z" fill="#fff" fillRule="evenodd" />
        <path d="M52 236c0-8 11-14 26-19l19 9c-7 2-11 4-11 7 0 4 6 7 14 9l-14 15c-21-5-34-12-34-21zM236 236c0-8-11-14-26-19l-19 9c7 2 11 4 11 7 0 4-6 7-14 9l14 15c21-5 34-12 34-21z" fill="#d63e23" />
        <path d="M0 246c24-13 48-13 72 0s48 13 72 0 48-13 72 0 48 13 72 0v42H0z" fill="#24807b" />
        <path d="M0 268c18-10 36-10 54 0s36 10 54 0 36-10 54 0 36 10 54 0 36-10 72 0v20H0z" fill="#0d5557" />
      </symbol>

      <symbol id="cover-bed" viewBox="0 0 288 288">
        <path d="M0 0h288v288H0z" fill="#0d5557" />
        <text className="art-cover-title" fill="#fff"><tspan x="20" y="44">Bedtime in</tspan><tspan x="20" y="78">two languages</tspan></text>
        {/* bed head and pillow */}
        <path d="M20 288V176c0-18 12-30 30-30h188c18 0 30 12 30 30v112z" fill="#d63e23" />
        <path d="M38 212c0-24 10-36 34-36h144c24 0 34 12 34 36v24H38z" fill="#fff" />
        <path d="M38 212c0 10 0 24 0 24h212v-10c-60 8-150 8-212-14z" fill="#cfe0da" />
        {/* two sleepers */}
        <path d="M62 204c0-24 14-38 36-38s36 14 36 38-14 34-36 34-36-10-36-34z" fill="#8a5232" />
        <path d="M59 206c-6-30 12-50 39-50s46 18 40 48c-8-14-24-22-44-22-16 0-28 8-35 24z" fill="#14302e" />
        <circle cx="66" cy="168" r="13" fill="#14302e" /><circle cx="130" cy="166" r="13" fill="#14302e" />
        <path d="M78 210c4 5 10 5 14 0M104 210c4 5 10 5 14 0" fill="none" stroke="#14302e" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M155 206c0-24 14-38 36-38s36 14 36 38-14 34-36 34-36-10-36-34z" fill="#c98a5c" />
        <path d="M152 204c-2-28 14-46 39-46 27 0 42 18 39 46-10-2-14-12-18-20-14 10-40 14-60 20z" fill="#6b3a1e" />
        <path d="M171 211c4 5 10 5 14 0M197 211c4 5 10 5 14 0" fill="none" stroke="#14302e" strokeWidth="3.5" strokeLinecap="round" />
        {/* quilt */}
        <path d="M10 288v-46c40-14 90-10 134-4s94 4 134-4v54z" fill="#f8c63a" />
        <path d="M10 242c40-14 90-10 134-4s94 4 134-4v14c-40 8-90 10-134 4s-94-10-134 4z" fill="#fff" />
        <g fill="#d63e23"><circle cx="50" cy="272" r="6" /><circle cx="98" cy="268" r="6" /><circle cx="146" cy="274" r="6" /><circle cx="194" cy="272" r="6" /><circle cx="242" cy="268" r="6" /></g>
        {/* what they say */}
        <path d="M36 100h84a14 14 0 0 1 14 14v10a14 14 0 0 1-14 14h-22l-6 12-8-12H36a14 14 0 0 1-14-14v-10a14 14 0 0 1 14-14z" fill="#fff" />
        <text x="78" y="125" textAnchor="middle" className="art-cover-say" fill="#14302e">Good night</text>
        <path d="M152 108h112a14 14 0 0 1 14 14v10a14 14 0 0 1-14 14h-60l-8 12-6-12h-38a14 14 0 0 1-14-14v-10a14 14 0 0 1 14-14z" fill="#f8c63a" />
        <text x="208" y="133" textAnchor="middle" className="art-cover-say" fill="#14302e">Buenas noches</text>
      </symbol>

      <symbol id="snail" viewBox="0 0 288 288">
        <g fill="none" strokeLinecap="round" strokeLinejoin="round" filter="url(#wax)">
                {/* body */}
          <path d="M40 236c40 8 130 8 176 2 26-4 30-24 32-52M52 226c50 8 110 8 160 2 18-4 26-18 28-40" stroke="#5d9c3c" strokeWidth="15" />
          <path d="M234 152l-11-32M250 152l13-30" stroke="#5d9c3c" strokeWidth="9" />
          {/* shell */}
          <path d="M118 222c-46 0-74-26-74-62s28-62 66-62 62 24 62 54-22 48-50 48-40-16-40-36 14-30 30-30 24 10 24 22-8 16-16 16" stroke="#d63e23" strokeWidth="13" />
          <path d="M116 209c-38 0-58-20-58-48s22-48 52-48 48 18 48 40-16 34-36 34-26-10-26-22 8-16 16-16" stroke="#f58ab0" strokeWidth="9" />
          {/* face */}
          <path d="M223 117l1 1M265 121l1 1" stroke="#14302e" strokeWidth="13" />
          <path d="M232 170c0-13 20-13 20 0s-20 13-20 0" stroke="#5d9c3c" strokeWidth="24" />
          <path d="M231 172c5 10 17 10 23-1" stroke="#14302e" strokeWidth="5.5" />
          {/* grass */}
          <path d="M8 268l10-20 6 20 12-22 6 22 12-18 6 18 14-22 6 22 12-18 8 18 12-22 6 22 14-18 6 18 12-22 8 22 12-18 6 18 14-22 6 22 12-18 6 18 14-22 6 22 12-16 8 16 12-20" stroke="#3c8f5a" strokeWidth="6" />
        </g>
      </symbol>
      <symbol id="cover-star" viewBox="0 0 288 288">
        <image href={cover} y="16" width="288" height="288" />
        <path d="M0 0h288v58H0z" fill="#4b3477" />
        <text className="art-cover-title" fill="#ffdb6b" x="144" y="38" textAnchor="middle" style={{ fontSize: "25px" }}>{title}</text>
      </symbol>
      <symbol id="snail-title" viewBox="0 0 288 288">
        <g fill="none" stroke="#2f62b5" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" filter="url(#wax)">
          <path d="M38 22c-20 2-24 40-2 42s26-42 2-42z" />
          <path d="M68 38c-2 14 0 26 10 24s12-12 12-24M90 38c0 10 0 18 3 25" />
          <path d="M106 38v25M106 48c3-8 9-11 16-9" />
          <path d="M170 42c-8-7-20-3-18 5s18 5 18 13-14 9-21 2" />
          <path d="M184 40v23M184 50c4-14 20-14 19 1v12" />
          <path d="M236 42c-12-5-20 2-19 12s16 11 19-2M236 40c-1 10 0 18 4 23" />
        </g>
        <g fill="none" stroke="#2f62b5" strokeWidth="8" strokeLinecap="round" filter="url(#wax)"><path d="M250 40v22M250 27v1M264 16v46" /></g>
      </symbol>
      <symbol id="cover-snail" viewBox="0 0 288 288">
        <path d="M0 0h288v288H0z" fill="#fff" />
        <use href="#snail" width="288" height="288" />
        <use href="#snail-title" className="art-cover-title" width="288" height="288" />
      </symbol>

      {/* School headphones, taken off and laid flat: one band, one pad, two foam cups facing up. */}
      <symbol id="earcup" overflow="visible">
        <circle r="47" cx="2" cy="3" fill="#9fb4ae" /><circle r="46" fill="#fff" />
        <path d="M-39 8a40 40 0 0 1 32-47" fill="none" stroke="#dfe9e6" strokeWidth="5" strokeLinecap="round" />
        <circle r="33" fill="#0c2220" /><circle r="33" fill="none" stroke="#2f4f4b" strokeWidth="2" />
        <circle r="17" fill="#14302e" /><circle r="17" fill="url(#mesh)" />
        <path d="M-25-8a26 26 0 0 1 18-17" fill="none" stroke="#6d8c86" strokeWidth="5" strokeLinecap="round" />
      </symbol>
      <symbol id="headphones" overflow="visible">
        <g fill="none" stroke="#062f31" strokeOpacity=".55" transform="translate(10 13)"><path d="M14 96C10-8 60-44 110-44S210-8 206 96" strokeWidth="22" /><circle cx="14" cy="118" r="24" strokeWidth="46" /><circle cx="206" cy="118" r="24" strokeWidth="46" /></g>
        <path d="M14 104V70M206 104V70" stroke="#c2cfc9" strokeWidth="9" /><path d="M12 104V70M204 104V70" stroke="#fff" strokeWidth="3" />
        <path d="M14 84C8-8 60-44 110-44S212-8 206 84" fill="none" stroke="#96260f" strokeWidth="22" strokeLinecap="round" />
        <path d="M13 83C7-9 59-45 109-45S211-9 205 83" fill="none" stroke="#d63e23" strokeWidth="19" strokeLinecap="round" />
        <path d="M9 72C6-2 50-49 104-50" fill="none" stroke="#f1836d" strokeWidth="4" strokeLinecap="round" />
        <path d="M40 22C52-14 80-26 110-26S168-14 180 22" fill="none" stroke="#0c2220" strokeWidth="20" strokeLinecap="round" />
        <path d="M42 14C54-15 80-29 108-30" fill="none" stroke="#4a6b66" strokeWidth="4" strokeLinecap="round" />
        <use href="#earcup" transform="translate(14 118)" /><use href="#earcup" transform="translate(206 118)" />
      </symbol>

      <symbol id="grab" viewBox="0 0 84 300" overflow="visible">
        <g fill="#0d5557" opacity=".2" transform="translate(16 20)"><rect x="15" width="48" height="292" rx="24" /><rect x="4" y="18" width="70" height="52" rx="12" /><rect x="4" y="222" width="70" height="52" rx="12" /></g>
        <g fill="#9dbab2"><rect x="4" y="18" width="70" height="52" rx="12" /><rect x="4" y="222" width="70" height="52" rx="12" /></g>
        <g fill="#c6d9d3"><rect x="4" y="18" width="66" height="47" rx="11" /><rect x="4" y="222" width="66" height="47" rx="11" /></g>
        <rect x="15" width="48" height="292" rx="24" fill="#9dbab2" /><rect x="15" width="41" height="288" rx="20.5" fill="#fff" />
        <path d="M27 24v238" stroke="#e3eeea" strokeWidth="8" strokeLinecap="round" />
      </symbol>
      <symbol id="crayon" viewBox="0 0 280 48" overflow="visible">
        <path d="M10 10h222c4 0 6 2 9 4l31 10a6 6 0 0 1 0 8l-31 10c-3 3-5 6-9 6H10a5 5 0 0 1-5-5V15a5 5 0 0 1 5-5z" fill="#0d5557" opacity=".22" transform="translate(6 7)" />
        <path className="art-wax" d="M8 4h222c5 0 8 3 11 6l29 9c5 2 5 8 0 10l-29 9c-3 3-6 6-11 6H8a5 5 0 0 1-5-5V9a5 5 0 0 1 5-5z" />
        <path d="M22 4h192v40H22z" fill="#fff" opacity=".3" />
        <path d="M28 4h6v40h-6zM202 4h6v40h-6z" fill="#14302e" opacity=".55" />
        <path d="M3 34h227c4 0 7-1 11-5l33-6c0 3-1 5-4 6l-29 9c-3 3-6 6-11 6H8a5 5 0 0 1-5-5z" fill="#14302e" opacity=".2" />
        <path d="M10 9h218" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".6" />
      </symbol>
    </svg>
  );
}
