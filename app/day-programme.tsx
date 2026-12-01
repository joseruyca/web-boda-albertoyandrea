import {CalendarPlus, MapPin} from 'lucide-react';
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

function PrintedDate({value}: {value: string}) {
  const date = programmeDate(value);
  return date
    ? <time className={styles.printedDate} dateTime={value}>{date.weekday} {date.day} de {date.month}</time>
    : <span className={styles.printedDate}>Fecha por confirmar</span>;
}

export default function DayProgramme({config, onDirections}: {config: WeddingConfig; onDirections: () => void}) {
  const pre = config.prewedding;
  const date = programmeDate(config.date);
  const moments = displayProgramme(config.timeline);
  const hours = [pre.startTime, pre.endTime].filter(Boolean).join(' – ');

  return <section className={styles.chapter} aria-labelledby="programme-title">
    <header className={styles.sectionHeader}>
      <div>
        {date && <p className={styles.overline}>{date.month} de {date.year}</p>}
        <h1 id="programme-title">El gran <em>día.</em></h1>
      </div>
      <button className={styles.secondary} disabled={!date} onClick={() => saveDate(config)}>
        <CalendarPlus size={17} aria-hidden="true"/> Guardar la fecha de la boda
      </button>
    </header>
    <div className={styles.programme} data-prewedding={Boolean(pre.venue)}>
      {pre.venue && <article className={styles.friday}>
        <div className={styles.fridayText}>
          <PrintedDate value={pre.date}/>
          <h2>La <em>preboda.</em></h2>
          <p className={styles.eventHour}>{hours ? hours+' h' : 'Horario por confirmar'}</p>
          <p className={styles.eventVenue}>{pre.venue}</p>
          {pre.mapUrl && <a className={styles.textLink} href={pre.mapUrl} target="_blank" rel="noreferrer" aria-label={'Cómo llegar a '+pre.venue}>
            <MapPin size={15} aria-hidden="true"/> Cómo llegar
          </a>}
        </div>
        <InkArt kind="meadow" className={styles.fieldFlowers} eager/>
      </article>}
      <article className={styles.saturday}>
        <PrintedDate value={config.date}/>
        <h2>La <em>boda.</em></h2>
        <ol className={styles.schedule} aria-label="Programa de la boda">
          {moments.map((moment, index) => <li key={index}>
            <div className={styles.moment}>
              <h3>{moment.title}</h3>
              {moment.detail && <p>{moment.detail}</p>}
              {index === 0 && !config.scheduleConfirmed && <p className={styles.timeNote}>La hora exacta dependerá del tiempo.</p>}
            </div>
            {moment.time && <span className={styles.scheduleHour}>{moment.time.replaceAll(' — ', ' – ')} h</span>}
          </li>)}
        </ol>
      </article>
    </div>
    <footer className={styles.paperFoot}>
      <button className={styles.textLink} onClick={onDirections}><MapPin size={16} aria-hidden="true"/> Ver los lugares</button>
    </footer>
    <PracticalDetails config={config}/>
  </section>;
}
