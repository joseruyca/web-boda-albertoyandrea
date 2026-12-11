'use client';
import {useEffect, useRef, useState, type MouseEvent, type ReactNode} from 'react';
import {Menu} from 'lucide-react';
import Monogram from './monogram';

export const chapters = [
  {id: 'invitation', label: 'Invitación'}, {id: 'day', label: 'El día'},
  {id: 'venue', label: 'Lugares'}, {id: 'gift', label: 'Regalo'},
  {id: 'rsvp', label: 'Confirmar'}, {id: 'gallery', label: 'Álbum'}
] as const;
export type Chapter = typeof chapters[number]['id'];

export function visitChapter(id: Chapter, smooth: boolean) {
  const section = document.getElementById(id);
  if (!section) return;
  const animate = smooth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  section.focus({preventScroll: true});
  if (id === 'invitation') window.scrollTo({top: 0, behavior: animate ? 'smooth' : 'instant'});
  else section.scrollIntoView({block: 'start', behavior: animate ? 'smooth' : 'instant'});
}

export function ChapterLinks({active, onGo}: {active?: Chapter; onGo: (id: Chapter) => void}) {
  function follow(event: MouseEvent<HTMLAnchorElement>, id: Chapter) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    onGo(id);
  }
  return <>{chapters.map(({id, label}) =>
    <a key={id} href={'#'+id} aria-current={active === id ? 'location' : undefined}
      onClick={event => follow(event, id)}>{label}</a>
  )}</>;
}

export function StoryHeader({date, enabled, onGo, onMenu}: {
  date: string; enabled: boolean; onGo: (id: Chapter) => void; onMenu: () => void;
}) {
  const [active, setActive] = useState<Chapter>('invitation');
  useEffect(() => {
    if (!enabled) return;
    const sections = chapters.map(({id}) => document.getElementById(id));
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = Math.min(185, window.innerHeight * .3);
      let current: Chapter = 'invitation';
      sections.forEach((section, index) => {
        if (section && section.getBoundingClientRect().top <= line) current = chapters[index].id;
      });
      setActive(current);
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener('scroll', queue, {passive: true});
    window.addEventListener('resize', queue);
    update();
    return () => {cancelAnimationFrame(frame); window.removeEventListener('scroll', queue); window.removeEventListener('resize', queue);};
  }, [enabled]);
  return <header className="story-bar"><div className="story-bar-inner">
    <button className="story-brand" onClick={() => onGo('invitation')} aria-label="Volver a la invitación"><Monogram/></button>
    <time className="story-pocket-date" dateTime={date}>{date.split('-').reverse().join(' · ')}</time>
    <nav className="story-nav" aria-label="Secciones de la invitación"><ChapterLinks active={active} onGo={onGo}/></nav>
    <button className="story-menu-button" onClick={onMenu} aria-label="Abrir índice y menú" aria-haspopup="dialog"><Menu size={18}/><span>Índice</span></button>
  </div></header>;
}

/** Reserve the album's anchor before fetching its interactive controls. Once opened it stays mounted. */
export function NearAlbum({eager, children}: {eager: boolean; children: ReactNode}) {
  const root = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(eager);
  useEffect(() => {
    if (seen) return;
    if (eager || !('IntersectionObserver' in window)) {setSeen(true); return;}
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {setSeen(true); observer.disconnect();}
    }, {rootMargin:'500px 0px'});
    if (root.current) observer.observe(root.current);
    return () => observer.disconnect();
  }, [eager, seen]);
  return <div ref={root} className="story-album-slot">{eager || seen ? children : <div className="story-album-placeholder" aria-hidden="true"/>}</div>;
}

/** A drawn garland joins the pages, including when motion is disabled. */
export function Garland() {
  const lamps = [24,80,138,197,259,321,382,441,499,545];
  return <div className="story-garland" aria-hidden="true"><svg width="570" height="66" viewBox="0 0 570 66" fill="none">
    <path d="M3 3 Q285 67 567 3" stroke="currentColor" strokeWidth="1.5"/>
    <circle cx="3" cy="3" r="2" fill="currentColor"/><circle cx="567" cy="3" r="2" fill="currentColor"/>
    {lamps.map((x, i) => {
      const t = (x - 3) / 564;
      const y = 3 + 128 * t * (1 - t);
      return <g key={x} transform={'translate('+x+' '+y+') rotate('+((i-4.5)*2.5)+')'}>
      <path d="M0 0v5m-2.4 1h4.8" stroke="currentColor" strokeWidth="1.3"/>
      <path d="M-2.4 8c-5.2 6.7-2 11.6 2.4 11.6S7.5 14.7 2.4 8z" fill="#e8cd81" stroke="currentColor" strokeWidth="1.1"/>
      <path d="m-8 15-2 .6m18-.6 2 .6M0 23v2" stroke="currentColor" strokeLinecap="round" opacity=".58"/>
      </g>;
    })}
  </svg></div>;
}
