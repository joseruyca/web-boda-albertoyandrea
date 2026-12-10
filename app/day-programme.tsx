import {ArrowDown, CalendarPlus} from 'lucide-react';
import type {WeddingConfig} from './config';
import {weddingCalendar} from '../lib/calendar.mjs';
import {displayProgramme, programmeDate} from '../lib/programme.mjs';

function saveDate(config: WeddingConfig) {
  const blob = new Blob([weddingCalendar(config)], {type:'text/calendar;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'andrea-alberto-boda.ics';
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

export default function DayProgramme({config, onDirections}: {config: WeddingConfig; onDirections: () => void}) {
  const pre = config.prewedding;
  const moments = displayProgramme(config.timeline) as Moment[];
  const hours = [pre.startTime, pre.endTime].filter(Boolean).join(' – ');
  const wedding = programmeDate(config.date);
  const eve = programmeDate(pre.date);
  return <div className="story-chapter story-programme">
    <div className="story-programme-copy" data-reveal="letter">
      {wedding && <p className="story-kicker"><time dateTime={config.date}>{wedding.weekday} {wedding.day} de {wedding.month}</time></p>}
      <h2 className="story-heading">Programa del día</h2>
      {!config.scheduleConfirmed && <p className="story-time-note">La hora de la ceremonia es orientativa y dependerá del tiempo.</p>}
      <button className="story-next" disabled={!wedding} onClick={() => saveDate(config)} aria-label="Guardar la fecha de la boda"><CalendarPlus size={16}/> Guardar la fecha</button>
    </div>
    {moments.length>0 && <div className="story-table-group">
      <div className="story-table" data-reveal="table">
        <img src="/assets/papel/banquete.webp" alt="" width="800" height="1000" loading="lazy" decoding="async"/>
        <ol aria-label="Programa de la boda">{moments.slice(0,4).map((moment,i) => <ProgrammeLine key={i} moment={moment}/>)}</ol>
      </div>
      {moments.length>4 && <ol className="story-extra-times" start={5} aria-label="Continuación del programa">{moments.slice(4).map((moment,i)=><ProgrammeLine key={i} moment={moment}/>)}</ol>}
    </div>}
    {pre.venue && <aside className="story-eve" data-reveal="letter">
      <p className="story-kicker">{eve ? <time dateTime={pre.date}>{eve.weekday} {eve.day} de {eve.month}</time> : 'Fecha por confirmar'}</p>
      <h3>La preboda</h3>
      <p><strong>{hours ? hours+' h' : 'Horario por confirmar'}</strong><br/>{pre.venue}</p>
      <button className="story-next" onClick={onDirections}>Ver los lugares <ArrowDown size={14}/></button>
    </aside>}
  </div>;
}
