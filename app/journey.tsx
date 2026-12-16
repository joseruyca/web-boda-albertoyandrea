'use client';
import {useEffect, useRef, useState} from 'react';
import {ArrowDown, ArrowRight, ArrowUp, Heart} from 'lucide-react';
import {madridMidnight, weddingPhase, type WeddingConfig, type WeddingPhase} from './config';
import {programmeDate} from '../lib/programme.mjs';
import {endOfParty} from '../lib/calendar.mjs';
import {CoupleInk} from './story-ink';
import {Caceres} from './caceres';
import {Garland, type Chapter} from './story-chapters';

type Destination = Exclude<Chapter,'invitation'>;

type Phase = Exclude<WeddingPhase,'auto'> | 'party';

function invitationPhase({date,phase}: Pick<WeddingConfig,'phase'|'date'>,now: number): Phase {
  const stage = weddingPhase({date,phase}, now);
  return phase === 'auto' && stage === 'after' && now < endOfParty(date) ? 'party' : stage;
}

export function useWeddingPhase({date,phase}: WeddingConfig) {
  const [current, setCurrent] = useState<Phase>(() => invitationPhase({date,phase},Date.now()));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function sync() {
      clearTimeout(timer);
      const now = Date.now();
      const next = invitationPhase({date,phase}, now);
      setCurrent(next);
      if (phase !== 'auto' || next === 'after') return;
      const change = next === 'party' ? endOfParty(date) : madridMidnight(date, next === 'during' ? 1 : 0);
      // Recheck long waits daily and resync immediately on returning to the invitation.
      timer = setTimeout(sync, Math.min(86400000, change-now));
    }
    sync();
    document.addEventListener('visibilitychange',sync);
    return () => {clearTimeout(timer); document.removeEventListener('visibilitychange',sync);};
  }, [date,phase]);
  return current;
}

function Countdown({until}: {until: number}) {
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
  const left = now === null ? null : Math.max(0, Math.ceil((until-now)/1000));
  const values = left === null ? ['—','—','—','—'] : [Math.floor(left/86400),Math.floor(left/3600)%24,Math.floor(left/60)%60,left%60].map((n,i) => i ? String(n).padStart(2,'0') : String(n));
  return <div className="story-count" ref={root} aria-label="Cuenta atrás para la boda">{values.map((value,i) =>
    <div key={i}><strong>{value}</strong><span>{Number(value)===1 ? ['Día','Hora','Minuto','Segundo'][i] : ['Días','Horas','Minutos','Segundos'][i]}</span></div>
  )}</div>;
}

export default function Journey({config, phase, guest, group, responded, onGo}: {
  config: WeddingConfig; phase: Phase; guest?: string; group: boolean; responded: boolean; onGo: (view: Destination) => void;
}) {
  const destination = phase === 'after' || phase === 'party' ? 'gallery' : phase === 'during' && responded ? 'day' : 'rsvp';
  const action = phase === 'party' ? 'Abrir el álbum' : destination === 'gallery' ? 'Ver los recuerdos' : destination === 'day' ? 'El programa de hoy' : responded ? 'Ver mi respuesta' : 'Confirmar asistencia';
  const [first, second] = config.names.split('+').map(name => name.trim());
  const [, month, day] = config.date.split('-');
  const date = programmeDate(config.date);
  return <div className="story-hero">
    <div className="story-hero-inner">
      <header className="story-hero-heading" data-reveal="title">
        <p className="story-kicker">Cáceres</p>
        <h1>{first}{second && <>{' '}<span><i>&amp;</i>{'\u00a0'}{second}</span></>}</h1>
      </header>
      <figure className="story-cover-picture" data-reveal="art" role="img" aria-label="Los novios se abrazan de espaldas en un banco frente a Cáceres. Dos tarjetas en el respaldo indican el día y el mes de la boda.">
        <Caceres/>
        <img src="/assets/papel/novios.webp?v=banco" width="900" height="900" alt="" fetchPriority="high"/>
        <span className="story-card-day" aria-hidden="true"><b>{day}</b></span>
        <span className="story-card-month" aria-hidden="true"><b>{month}</b></span>
        <CoupleInk scene="bench"/>
      </figure>
      <div className="story-greeting" data-reveal="letter">
        <p className="story-announcement">{phase==='party' ? '¡Seguimos de fiesta!' : phase==='after' ? 'Nuestra boda' : phase==='during' ? '¡Hoy nos casamos!' : '¡Nos casamos!'}</p>
        {date && <time dateTime={config.date}>{date.full}</time>}
        <div className="story-heart-rule" aria-hidden="true"><Heart size={12}/></div>
        <p className="story-personal">{guest ? 'Para '+guest+', con cariño.' : 'Para ti, con cariño.'}</p>
        <p className="story-intro-copy">{phase==='party' ? '¿Tienes fotos del baile? Nos encantará verlas mañana.' : phase==='after' ? 'Gracias por acompañarnos en un día que siempre recordaremos.' : group ? 'Nos hace ilusión compartir este día con vosotros.' : 'Nos hace ilusión compartir este día contigo.'}</p>
        <div className="story-hero-actions"><button className="story-action" onClick={() => onGo(destination)}>{action} <ArrowRight size={15}/></button>
          <button className="story-next" onClick={() => onGo(phase==='party'?'venue':destination==='day'?'rsvp':phase==='before'&&config.prewedding.venue?'prewedding':'day')}>{phase==='party'?'Cómo llegar':destination==='day'?'Mi respuesta':'Ver el programa'} <ArrowDown size={15}/></button>
        </div>
      </div>
    </div>
    <Garland/>
  </div>;
}

export function Farewell({config, phase, onTop}: {config: WeddingConfig; phase: Phase; onTop: () => void}) {
  const midnight = madridMidnight(config.date);
  const counting = phase === 'before' && midnight > Date.now();
  return <footer className="story-farewell">
    {(counting || phase === 'during') && <div className="story-until" data-reveal="count">
      <h2 className="story-heading">{counting ? 'Nos vemos en…' : '¡Hoy es el gran día!'}</h2>
      {counting && <Countdown until={midnight}/>}
    </div>}
    <div className="story-signoff" data-reveal="heart">
      <Caceres night/>
      <img src="/assets/papel/despedida.webp?v=bulldog-blanco" alt="Cae la noche en Cáceres y los novios se despiden en un descapotable. Su bulldog francés blanco viaja en el asiento trasero." loading="lazy" decoding="async" width="880" height="880"/>
      <CoupleInk scene="car"/>
      <p className="story-signature">Con cariño,<br/><span>{config.names.replace('+','&')}</span></p>
    </div>
    <div className="story-ending" data-reveal="letter">
      {config.thankYou && <p className="story-thanks">{config.thankYou}</p>}
      <button className="story-next" onClick={onTop}>Volver al principio <ArrowUp size={14}/></button>
    </div>
  </footer>;
}

export function AlbumStory({moments}: {moments: WeddingConfig['story']}) {
  const [open,setOpen]=useState(false);
  const pictures=moments.filter(moment=>moment.photo);
  if (!pictures.length) return null;
  return <details className="story-pictures" onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary>Nuestra historia</summary>
    {open && pictures.map((moment,i) => <figure key={i}>
      <img src={moment.photo} alt={moment.caption || 'Un recuerdo de los novios'} loading="lazy"/>
      {(moment.caption || moment.text) && <figcaption>{moment.caption}{moment.text && moment.caption!==moment.text && <p>{moment.text}</p>}</figcaption>}
    </figure>)}
  </details>;
}

export function PracticalDetails({config}: {config: WeddingConfig}) {
  const facts = [['Autobuses',config.practical.bus],['Dónde alojarse',config.practical.accommodation],['Cómo venir vestidos',config.practical.dressCode],['Contacto',config.practical.contact]].filter(([,v])=>v);
  if (!facts.length && !config.faq.length) return null;
  return <div className="story-details" data-reveal="letter"><h3>Detalles para el día</h3>
    {facts.map(([title,text])=><details key={title}><summary>{title}</summary><p>{text}</p></details>)}
    {config.faq.map((item,i)=><details key={i}><summary>{item.question}</summary><p>{item.answer}</p></details>)}
  </div>;
}
