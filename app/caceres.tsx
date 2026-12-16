/** Day and night share the same skyline and the same landmarks. */
export function Caceres({night=false}:{night?:boolean}) {
  return <span aria-hidden="true" className={'skyline '+(night?'skyline-evening':'skyline-day')}>
    <span className="sky-disc"/>
    <img className="sky-town" src="/assets/papel/caceres.webp" alt="" width="2172" height="724" decoding="async" loading={night?'lazy':'eager'}/>
    {!night ? <svg className="sky-birds" viewBox="0 0 98 66" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 26Q15 23 22 30Q25 20 34 19M41 12Q47 11 50 16Q53 10 59 10M57 42Q70 39 77 48Q82 39 93 39" strokeWidth="2.1"/>
    </svg> : <svg className="sky-stars" viewBox="0 0 500 244" fill="currentColor">
      <path d="M94 14q0 11 9 11-9 0-9 11 0-11-9-11 9 0 9-11Zm309 13q0 6 6 6-6 0-6 7 0-7-6-7 6 0 6-6ZM43 79q0 7 6 7-6 0-6 7 0-7-6-7 6 0 6-7Z"/>
      {[[26,33],[62,60],[116,76],[141,46],[178,13],[351,74],[375,16],[438,65],[476,88],[468,8]].map(([x,y])=><circle key={x} cx={x} cy={y} r={1.4}/>)}
    </svg>}
  </span>;
}
