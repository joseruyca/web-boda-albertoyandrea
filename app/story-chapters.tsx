'use client';
import {useEffect, useState, type MouseEvent, type ReactNode} from 'react';
import {Menu} from 'lucide-react';
import Monogram from './monogram';

const chapters = [
  {id: 'invitation', label: 'Invitación'}, {id: 'prewedding', label: 'Preboda'},
  {id: 'day', label: 'Boda'}, {id: 'venue', label: 'Cómo llegar'},
  {id: 'rsvp', label: 'Confirmar'}, {id: 'gift', label: 'Regalo'},
  {id: 'gallery', label: 'Álbum'}
] as const;
export type Chapter = typeof chapters[number]['id'] | 'details';
export type View = Chapter | 'admin';

export function chapterUrl(view: View) {
  if (view === 'gallery') return '/album';
  if (view === 'gift') return '/regalo';
  return '/#' + view;
}

export function visitChapter(id: Chapter, smooth: boolean) {
  const section = document.getElementById(id);
  if (!section) return;
  const animate = smooth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const behavior = animate ? 'smooth' : 'instant';
  section.focus({preventScroll: true});
  if (id === 'invitation' || id === 'gallery' || id === 'gift') window.scrollTo({top: 0, behavior});
  else section.scrollIntoView({block: 'start', behavior});
}

const pocketLabels = {
  prewedding:'La preboda', day:'La boda', venue:'Cómo llegar', rsvp:'Asistencia',
  details:'Regalo y álbum', gift:'Un detalle', gallery:'El álbum'
};

type NavigationProps = {onGo: (id: Chapter) => void; hasPrewedding: boolean; hasGift: boolean};

export function ChapterLink({id, onGo, children, className, current}: {
  id: Chapter; onGo: (id: Chapter) => void; children: ReactNode; className?: string; current?: boolean;
}) {
  function follow(event: MouseEvent<HTMLAnchorElement>) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    onGo(id);
  }
  return <a className={className} href={chapterUrl(id)} aria-current={current ? 'location' : undefined}
    onClick={follow}>{children}</a>;
}

export function ChapterLinks({active, onGo, hasPrewedding, hasGift}: NavigationProps & {active?: Chapter}) {
  return <>{chapters.map(({id, label}) =>
    (id === 'prewedding' && !hasPrewedding) || (id === 'gift' && !hasGift) ? null :
      <ChapterLink key={id} id={id} current={active === id} onGo={onGo}>{label}</ChapterLink>
  )}</>;
}

export function StoryHeader({date, enabled, onGo, onMenu, page, hasPrewedding, hasGift}: NavigationProps & {
  date: string; enabled: boolean; onMenu: () => void; page?: 'gallery' | 'gift';
}) {
  const [active, setActive] = useState<Chapter | undefined>('invitation');
  useEffect(() => {
    if (!enabled || page) return;
    const sections = document.querySelectorAll<HTMLElement>('.story-book > section');
    const end = document.querySelector<HTMLElement>('.story-farewell');
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = Math.min(185, window.innerHeight * .3);
      let current: Chapter = 'invitation';
      sections.forEach(section => {
        if (section.getBoundingClientRect().top <= line) current = section.id as Chapter;
      });
      const atFarewell=end && end.getBoundingClientRect().top <= window.innerHeight * .55;
      setActive(atFarewell ? undefined : current);
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener('scroll', queue, {passive: true});
    window.addEventListener('resize', queue);
    update();
    return () => {cancelAnimationFrame(frame); window.removeEventListener('scroll', queue); window.removeEventListener('resize', queue);};
  }, [enabled, page, hasPrewedding, hasGift]);
  const current=page || active;
  return <header className="story-bar"><div className="story-bar-inner">
    <button className="story-brand" onClick={() => onGo('invitation')} aria-label="Volver a la invitación"><Monogram/></button>
    <div key={current || 'farewell'} className="story-pocket-date">
      {!current || current==='invitation' ? <time dateTime={date}>{date.split('-').reverse().join(' · ')}</time> : current === 'details' && !hasGift ? pocketLabels.gallery : pocketLabels[current]}
    </div>
    <nav className="story-nav" aria-label="Secciones de la invitación">
      <ChapterLinks active={current} onGo={onGo} hasPrewedding={hasPrewedding} hasGift={hasGift}/>
    </nav>
    <button className="story-menu-button" onClick={onMenu} aria-label="Abrir índice y menú" aria-haspopup="dialog"><Menu size={18}/><span>Índice</span></button>
  </div></header>;
}

/** Keep drafts and outgoing uploads alive when the guest changes pages. */
export function GuestPage({visible, children}: {visible: boolean; children: ReactNode}) {
  const [visited, setVisited] = useState(visible);
  useEffect(() => { if (visible) setVisited(true); }, [visible]);
  return visible || visited ? <div hidden={!visible}>{children}</div> : null;
}

/** A drawn garland joins the pages, including when motion is disabled. */
export function Garland() {
  const lamps = [24,80,138,197,259,321,382,441,499,545];
  return <div className="story-garland" data-reveal="lights" aria-hidden="true"><svg width="570" height="66" viewBox="0 0 570 66" fill="none">
    <path pathLength="1" d="M3 3 Q285 67 567 3" stroke="currentColor" strokeWidth="1.5"/>
    <circle cx="3" cy="3" r="2" fill="currentColor"/><circle cx="567" cy="3" r="2" fill="currentColor"/>
    {lamps.map((x, i) => {
      const t = (x - 3) / 564;
      const y = 3 + 128 * t * (1 - t);
      return <g key={x} style={{animationDelay:(.24+i*.063)+'s'}} transform={'translate('+x+' '+y+') rotate('+((i-4.5)*2.5)+')'}>
      <path d="M0 0v5m-2.4 1h4.8" stroke="currentColor" strokeWidth="1.3"/>
      <path d="M-2.4 8c-5.2 6.7-2 11.6 2.4 11.6S7.5 14.7 2.4 8z" fill="#e8cd81" stroke="currentColor" strokeWidth="1.1"/>
      <path d="m-8 15-2 .6m18-.6 2 .6M0 23v2" stroke="currentColor" strokeLinecap="round" opacity=".58"/>
      </g>;
    })}
  </svg></div>;
}
