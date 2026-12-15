import {ArrowDown, CalendarPlus} from 'lucide-react';
import type {WeddingConfig} from './config';
import {weddingCalendar} from '../lib/calendar.mjs';
import {Rings} from './story-ink';
import {displayProgramme, programmeDate} from '../lib/programme.mjs';

function saveDate(config: WeddingConfig, kind: 'prewedding' | 'wedding') {
  const calendar = weddingCalendar(config, kind);
  if (!calendar) return;
  const blob = new Blob([calendar], {type:'text/calendar;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = kind === 'prewedding' ? 'andrea-alberto-preboda.ics' : 'andrea-alberto-boda.ics';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

type Moment = {title:string; time:string; detail:string};
function ProgrammeLine({moment}: {moment: Moment}) {
  return <li>
    {moment.time && <span className="story-moment-time">{moment.time.replaceAll(' — ', ' – ')} h</span>}
    <strong>{moment.title}</strong>
    {moment.detail && <small>{moment.detail}</small>}
  </li>;
}

function EventLinks({config, eve=false}: {config: WeddingConfig; eve?: boolean}) {
  const event = eve ? config.prewedding : config;
  const label = eve ? 'la preboda' : 'la boda';
  return <div className="story-day-links">
    {programmeDate(event.date) && <button className="story-next" onClick={()=>saveDate(config,eve?'prewedding':'wedding')} aria-label={'Guardar la fecha de '+label}>
      <CalendarPlus size={16}/> Guardar la fecha
    </button>}
    <LocationLink place={eve?'pre':'wedding'} label={label}/>
  </div>;
}

function LocationLink({place, label}: {place:'pre'|'wedding'; label:string}) {
  return <a className="story-next" aria-label={'Cómo llegar a '+label} href="/#venue" onClick={event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey) return;
    const target=document.getElementById('postal-'+place);
    if(!target) return;
    event.preventDefault();
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }}>Cómo llegar<ArrowDown size={14}/></a>;
}

export function Prewedding({config}: {config: WeddingConfig}) {
  const pre = config.prewedding;
  const eve = programmeDate(pre.date);
  const hours = pre.startTime && pre.endTime ? pre.startTime+' – '+pre.endTime
    : pre.startTime ? 'Desde las '+pre.startTime : pre.endTime ? 'Hasta las '+pre.endTime : '';
  return <><div className="story-chapter story-eve">
    <div className="story-toast" data-reveal="toast">
      <img src="/assets/papel/brindis.webp" alt="" width="540" height="360" loading="lazy" decoding="async"/>
    </div>
    <div className="story-eve-copy" data-reveal="event">
      <p className="story-kicker">{eve ? <time dateTime={pre.date}>{eve.weekday} {eve.day} de {eve.month}</time> : 'Fecha por confirmar'}</p>
      <h2 className="story-heading">La preboda</h2>
      <p className="story-event-place">{pre.venue}</p>
      <p className="story-event-time">{hours ? hours+' h' : 'Horario por confirmar'}</p>
      <EventLinks config={config} eve/>
    </div>
  </div><Rings/></>;
}

export default function DayProgramme({config}: {config: WeddingConfig}) {
  const moments = displayProgramme(config.timeline) as Moment[];
  const wedding = programmeDate(config.date);
  const ceremonyTime = moments[0]?.time.replaceAll(' — ', ' – ');
  const programme = moments.map((moment,i) => i===0 && ceremonyTime
    ? {...moment, time:'', detail:moment.detail || (moment.title==='El sí, quiero' ? 'La ceremonia' : '')}
    : moment);
  return <div className="story-chapter story-programme">
    <div className="story-programme-copy" data-reveal="event">
      {wedding && <p className="story-kicker"><time dateTime={config.date}>{wedding.weekday} {wedding.day} de {wedding.month}</time></p>}
      <h2 className="story-heading">La boda</h2>
      <p className="story-event-place">{config.venue}</p>
      {ceremonyTime && <p className="story-event-time">{ceremonyTime} h</p>}
      {!config.scheduleConfirmed && <p className="story-time-note">{ceremonyTime ? 'La hora puede variar según el tiempo. La confirmaremos más adelante.' : 'Confirmaremos la hora de la ceremonia más adelante.'}</p>}
      <EventLinks config={config}/>
    </div>
    {programme.length>0 && <div className="story-table-group">
      <div className="story-table" data-reveal="table">
        <img src="/assets/papel/banquete.webp?v=mantel-blanco" alt="" width="800" height="1000" loading="lazy" decoding="async"/>
        <ol aria-label="Programa de la boda">{programme.slice(0,4).map((moment,i) => <ProgrammeLine key={i} moment={moment}/>)}</ol>
      </div>
      {programme.length>4 && <ol className="story-extra-times" start={5} aria-label="Continuación del programa">{programme.slice(4).map((moment,i)=><ProgrammeLine key={i} moment={moment}/>)}</ol>}
    </div>}
  </div>;
}
