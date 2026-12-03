import {ArrowUpRight, CalendarPlus} from 'lucide-react';
import type {WeddingConfig} from './config';
import {PracticalDetails} from './journey';
import InkArt from './ink-art';
import {weddingCalendar} from '../lib/calendar.mjs';
import {displayProgramme, programmeDate} from '../lib/programme.mjs';
import styles from './folio.module.css';

function saveDate(config: WeddingConfig) {
  const blob = new Blob([weddingCalendar(config)], {type: 'text/calendar;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'andrea-alberto-boda.ics';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function TicketHeader({value, prewedding = false}: {value: string; prewedding?: boolean}) {
  const date = programmeDate(value);
  return <header className={styles.ticketHead}>
    {date && <time className={styles.ticketDate} dateTime={value} aria-label={date.full}>
      <span>{date.weekday}</span><b>{date.day}</b>
    </time>}
    <div>
      <p className={styles.ticketMonth}>{date ? date.month+' · '+date.year : 'Fecha por confirmar'}</p>
      <h2>La <em>{prewedding ? 'preboda.' : 'boda.'}</em></h2>
    </div>
  </header>;
}

export default function DayProgramme({config, onDirections}: {config: WeddingConfig; onDirections: () => void}) {
  const pre = config.prewedding;
  const moments = displayProgramme(config.timeline);
  const hours = [pre.startTime, pre.endTime].filter(Boolean).join(' – ');

  return <section className={styles.chapter} aria-labelledby="programme-title">
    <header className={styles.sectionHeader}>
      <h1 id="programme-title">El gran <em>día.</em></h1>
      <button className={styles.calendarLink} disabled={!programmeDate(config.date)} onClick={() => saveDate(config)} aria-label="Guardar la fecha de la boda">
        <CalendarPlus size={17} aria-hidden="true"/> Guardar fecha
      </button>
    </header>
    <div className={styles.programme} data-prewedding={Boolean(pre.venue)}>
      {pre.venue && <article className={styles.friday}>
        <TicketHeader value={pre.date} prewedding/>
        <div className={styles.fridayBody}>
          <div className={styles.fridayText}>
            <p className={styles.eventHour}>{hours ? hours+' h' : 'Horario por confirmar'}</p>
            <p className={styles.eventVenue}>{pre.venue}</p>
            {pre.mapUrl && <a className={styles.textLink} href={pre.mapUrl} target="_blank" rel="noreferrer" aria-label={'Cómo llegar a '+pre.venue}>
              Cómo llegar <ArrowUpRight size={15} aria-hidden="true"/>
            </a>}
          </div>
          <InkArt kind="meadow" className={styles.fieldFlowers} eager/>
        </div>
      </article>}
      <article className={styles.saturday}>
        <TicketHeader value={config.date}/>
        <ol className={styles.schedule} aria-label="Programa de la boda">
          {moments.map((moment, index) => <li key={index}>
            <div className={styles.momentTitle}>
              <h3>{moment.title}</h3>
              {moment.time && <span className={styles.scheduleHour}>{moment.time.replaceAll(' — ', ' – ')} h</span>}
            </div>
            {moment.detail && <p>{moment.detail}</p>}
            {index === 0 && !config.scheduleConfirmed && <p className={styles.timeNote}>La hora exacta dependerá del tiempo.</p>}
          </li>)}
        </ol>
      </article>
    </div>
    <footer className={styles.paperFoot}>
      <button className={styles.textLink} onClick={onDirections}>Ver los lugares <ArrowUpRight size={16} aria-hidden="true"/></button>
    </footer>
    <PracticalDetails config={config}/>
  </section>;
}
