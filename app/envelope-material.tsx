'use client';

import {useLayoutEffect, useState} from 'react';
import {envelopeAddress} from '../lib/envelope-address';

const script = 'Parisienne, cursive';

function EnvelopeAddress({guest}: {guest?: string}) {
  const [lines, setLines] = useState<Array<{text: string; size: number; x: number; y: number}>>([]);
  useLayoutEffect(() => {
    let active = true;
    const context = document.createElement('canvas').getContext('2d');
    const font = '100px ' + script;
    function fit() {
      if (!active) return;
      if (context) context.font = font;
      const shifts = new Map<string, number>();
      const layout = envelopeAddress(guest, text => {
        if (!context) return text.length * .8;
        const m = context.measureText(text);
        // Parisienne's italic flourishes extend beyond the advance on either side.
        const left = Math.max(0, m.actualBoundingBoxLeft || 0);
        const right = Math.max(0, (m.actualBoundingBoxRight || 0) - m.width);
        shifts.set(text, (left - right) / 200);
        return (m.width + left + right) / 100;
      });
      setLines(layout.map(row => ({...row, x: 500 + row.size * (shifts.get(row.text) || 0)})));
    }
    fit();
    if (document.fonts && !document.fonts.check(font)) document.fonts.load(font).then(fit, fit);
    return () => {active = false;};
  }, [guest]);

  return <svg className="envelope-address" viewBox="0 0 1000 625" width="100%" height="100%"
    style={{inset: 0}} fill="var(--ink)" fontFamily={script} textAnchor="middle">
    {lines.map(({text, size, x, y}) => <text key={y} x={x} y={y} fontSize={size}>{text}</text>)}
  </svg>;
}

// The flap uses the same photograph. It is cut out of the shell so it can
// rotate around its actual fold without leaving a second closed flap behind.
export default function EnvelopeMaterial({guest}:{guest?:string}){
 return <>
  <div className="envelope-interior" aria-hidden="true"/>
  <img className="envelope-shell" src="/assets/cotton-envelope-v2.webp" width="1100" height="688" alt="" aria-hidden="true" style={{clipPath:'polygon(2.5% 4.36%,2.5% 96%,97.5% 96%,97.5% 4.36%,96% 14%,92.18% 24%,52.9% 75.58%,50.36% 78.48%,47.72% 75.58%,7.63% 24%,3.7% 18%)'}}/>
  <div className="envelope-moving-flap" aria-hidden="true">
   <img className="envelope-flap-face" src="/assets/cotton-envelope-v2.webp" width="1100" height="688" alt="" style={{clipPath:'polygon(2.5% 4.36%,97.5% 4.36%,96% 14%,92.18% 24%,52.9% 75.58%,50.36% 78.48%,47.72% 75.58%,7.63% 24%,3.7% 18%)'}}/>
   <EnvelopeAddress guest={guest}/>
  </div>
 </>;
}
