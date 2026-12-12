/** The little highlights follow the ink in each illustration's square viewBox. */
export function CoupleInk({scene}: {scene: 'bench' | 'car'}) {
  return <svg viewBox="0 0 400 400" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="story-couple-ink">
    {scene === 'car' ? <>
      <g className="story-ink-pop" stroke="#fff9db" strokeWidth="2.4">
        <path d="M56 257q1-6 7-8m261 10q1-6 7-8"/>
      </g>
      <path pathLength="1" className="story-ink-line" d="M107 53q-7-2-14-9m21 0-5-13m-8 32-12-1"/>
      <path pathLength="1" className="story-ink-line story-inscription" d="M166 248q10-1 19 0m11-2c-4-10-15-5-1 8 16-12 6-18 1-8Zm10 2q10-1 19 0"/>
    </> : <>
      <path pathLength="1" className="story-ink-line" d="M111 62q-9-3-15-9m19-3-6-13m-3 36-12-1"/>
      <g className="story-ink-pop">
        <path d="M275 73q9 0 10-13 1 13 10 13-9 1-10 13-1-12-10-13Z" fill="#edc46f"/>
        <path d="M301 50v12m-5-6h10"/>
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
