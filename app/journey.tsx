'use client';
import {useEffect, useRef, useState} from 'react';
import {ArrowDown, ArrowRight, ArrowUp, Heart} from 'lucide-react';
import {weddingPhase, type WeddingConfig} from './config';
import Portrait from './portrait';
import {programmeDate} from '../lib/programme.mjs';
import {Garland, type Chapter} from './story-chapters';

type Destination = Exclude<Chapter,'invitation'>;

export function Countdown({date}: {date: string}) {
  const [now, setNow] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    let visible = !('IntersectionObserver' in window);
    function tick() {
      if (timer) clearInterval(timer);
      if (visible && !document.hidden) {
        setNow(Date.now());
        timer = setInterval(() => setNow(Date.now()), 1000);
      }
    }
    const observer = 'IntersectionObserver' in window ? new IntersectionObserver(([entry]) => {visible = entry.isIntersecting; tick();}) : null;
    if (root.current) observer?.observe(root.current);
    tick();
    document.addEventListener('visibilitychange', tick);
    return () => {clearInterval(timer); observer?.disconnect(); document.removeEventListener('visibilitychange', tick);};
  }, []);
  const left = now === null ? null : Math.max(0, Math.floor((new Date(date+'T00:00:00+02:00').getTime()-now)/1000));
  const values = left === null ? ['—','—','—','—'] : [Math.floor(left/86400),Math.floor(left/3600)%24,Math.floor(left/60)%60,left%60].map((n,i) => i ? String(n).padStart(2,'0') : String(n));
  return <div className="story-count" ref={root} aria-label="Cuenta atrás para la boda">{values.map((value,i) =>
    <div key={i}><strong>{value}</strong><span>{['Días','Horas','Minutos','Segundos'][i]}</span></div>
  )}</div>;
}

export default function Journey({config, guest, responded, onGo}: {
  config: WeddingConfig; guest?: string; responded: boolean; onGo: (view: Destination) => void;
}) {
  const [phase,setPhase] = useState(config.phase==='auto'?'before':config.phase);
  useEffect(() => {const update=()=>setPhase(weddingPhase(config));update();const timer=setInterval(update,60000);return()=>clearInterval(timer);},[config.phase,config.date]);
  const destination = phase === 'after' ? 'gallery' : phase === 'during' && responded ? 'day' : 'rsvp';
  const action = destination === 'gallery' ? 'Volver a los recuerdos' : destination === 'day' ? 'El programa de hoy' : responded ? 'Ver mi respuesta' : 'Confirmar asistencia';
  const [first, second] = config.names.split('+').map(name => name.trim());
  const [year, month, day] = config.date.split('-');
  const date = programmeDate(config.date);
  return <div className="story-hero">
    <div className="story-hero-inner">
      <header className="story-hero-heading" data-reveal="title">
        <p className="story-kicker">Cáceres <span>·</span> {year}</p>
        <h1>{first}{second && <>{' '}<span><i>&amp;</i>{'\u00a0'}{second}</span></>}</h1>
      </header>
      <figure className="story-cover-picture" data-reveal="art" role="img" aria-label="Los novios muestran el día y el mes de la boda">
        <img src="/assets/papel/novios.webp" width="660" height="990" alt="" fetchPriority="high"/>
        <span className="story-card-day" aria-hidden="true"><b>{day}</b></span>
        <span className="story-card-month" aria-hidden="true"><b>{month}</b></span>
      </figure>
      <div className="story-greeting" data-reveal="letter">
        <p className="story-announcement">¡Nos casamos!</p>
        {date && <time dateTime={config.date}>{date.full}</time>}
        <div className="story-heart-rule" aria-hidden="true"><Heart size={12}/></div>
        <p className="story-personal">{guest ? 'Para '+guest+', con cariño.' : 'Para ti, con cariño.'}</p>
        <p className="story-intro-copy">{phase==='after' ? 'Gracias por acompañarnos en un día que siempre recordaremos.' : 'Nos hace ilusión compartir este día contigo.'}</p>
        <div className="story-hero-actions"><button className="story-action" onClick={() => onGo(destination)}>{action} <ArrowRight size={15}/></button>
          <button className="story-next" onClick={() => onGo(destination==='day'?'rsvp':'day')}>{destination==='day'?'Mi respuesta':'Ver el programa'} <ArrowDown size={15}/></button>
        </div>
      </div>
    </div>
    <Garland/>
  </div>;
}

export function Farewell({config, onTop}: {config: WeddingConfig; onTop: () => void}) {
  const [photoOpen, setPhotoOpen] = useState(false);
  return <footer className="story-farewell">
    <div className="story-signoff" data-reveal="letter">
      <img src="/assets/papel/despedida.webp" alt="" loading="lazy" decoding="async" width="550" height="413"/>
      <div><p className="story-personal">Con todo nuestro cariño,</p>
        <p className="story-signature">{config.names.replace('+','&')}</p>
        {config.thankYou && <p className="story-thanks">{config.thankYou}</p>}
      </div>
    </div>
    <details className="story-memories" onToggle={event => setPhotoOpen(event.currentTarget.open)}>
      <summary>{config.story.length?'Nuestra historia en fotos':'Una foto nuestra'}</summary>
      {photoOpen && (config.story.length ? config.story.map((moment,i) => <figure key={i}>
        <img src={moment.photo} alt={moment.caption || 'Un recuerdo de los novios'} loading="lazy"/>
        {(moment.caption || moment.text) && <figcaption>{moment.caption}{moment.text && moment.caption!==moment.text && <p>{moment.text}</p>}</figcaption>}
      </figure>) : <figure><Portrait src="/assets/herbarium-couple.webp" alt="Andrea y Alberto juntos"/></figure>)}
    </details>
    <button className="story-next" onClick={onTop}>Volver al principio <ArrowUp size={14}/></button>
  </footer>;
}

export function PracticalDetails({config}: {config: WeddingConfig}) {
  const facts = [['Autobuses',config.practical.bus],['Dónde alojarse',config.practical.accommodation],['Cómo venir vestidos',config.practical.dressCode],['Contacto',config.practical.contact]].filter(([,v])=>v);
  if (!facts.length && !config.faq.length) return null;
  return <div className="story-details" data-reveal="letter"><h3>Detalles para el día</h3>
    {facts.map(([title,text])=><details key={title}><summary>{title}</summary><p>{text}</p></details>)}
    {config.faq.map((item,i)=><details key={i}><summary>{item.question}</summary><p>{item.answer}</p></details>)}
  </div>;
}
