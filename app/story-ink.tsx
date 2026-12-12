/** Drawn accents use the same coordinate system as each square illustration. */
export function CoupleInk({dance = false}: {dance?: boolean}) {
  return <svg viewBox="0 0 400 400" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="story-couple-ink">
    {dance ? <>
      <g className="story-ink-pop">
        <path d="M37 68q12-1 13-16 0 15 11 16-10 2-12 16Q48 70 37 68Z" fill="#f3d996"/>
        <path d="M38 85v10m-5-5h10"/>
      </g>
      <path pathLength="1" className="story-ink-line" d="M346 216q8-1 12-10m-8 22q13-2 20-11m-16 23q9 0 14-4"/>
      <path pathLength="1" className="story-ink-line story-inscription" d="M153 122q14-2 27-1m11-2c-4-10-15-5-1 8 15-11 7-18 1-8Zm10 2q17-1 25 0"/>
    </> : <>
      <path pathLength="1" className="story-ink-line" d="M43 69q-8-4-15-12m16 1-6-14m2 38-12-2"/>
      <g className="story-ink-pop">
        <path d="M361 42c-11-18-24-2-2 16 28-14 17-34 2-16Z" fill="#f1d48b" transform="rotate(18 361 45)"/>
        <path d="M373 23q-6-11-11-4t11 12c12-10 4-17 0-8Z" strokeWidth="1.4"/>
      </g>
    </>}
  </svg>;
}

/** Two pen strokes joining the celebrations, like the rings on the invitation. */
export function Rings() {
  return <div className="story-rings" data-reveal="rings" aria-hidden="true">
    <svg viewBox="0 0 56 34" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round">
      <path className="story-ink-line" pathLength="1" d="M27 26a11 11 0 1 1 3-8c.3 7-6 13-13 12"/>
      <path className="story-ink-line" pathLength="1" d="M26 16a11 11 0 1 1 1 9m2-6q1-8 10-9"/>
      <path className="story-ink-pop" d="M25 5l-2-3m6 3 2-4m3 7 4-3"/>
    </svg>
  </div>;
}

export function ReplyMark() {
  return <svg className="story-reply-mark" viewBox="0 0 86 66" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <g transform="rotate(-6 43 34)">
      <path d="M12 28 40 7q3-2 6 0l28 21v29H12Z" fill="#858758"/>
      <path d="M20 43V15h46v29" fill="#fffdf5"/>
      <path d="M12 28 43 46 74 28v30H12Z" fill="#fbf8ed"/>
      <path d="M12 57 39 40q4-3 8 0l27 17" fill="#fffdf5"/>
      <path className="story-ink-pop" d="M43 26c-4-9-17-3 0 9 16-12 5-18 0-9Z" fill="#edce82"/>
      <path className="story-ink-line" pathLength="1" d="M10 15l-5-5m10 1-1-6m58 9 4-6m0 11 6-2"/>
    </g>
  </svg>;
}
