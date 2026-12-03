'use client';
import {useState} from 'react';
import {ArrowUpRight, MapPin} from 'lucide-react';
import type {WeddingConfig} from './config';
import VenuePhoto from './venue-photo';
import {programmeDate} from '../lib/programme.mjs';
import styles from './folio.module.css';

export default function Venue({config, onConfirm}: {config: WeddingConfig; onConfirm: () => void}) {
  const {dinner, prewedding: pre} = config;
  const samePlace = !dinner.venue || (
    dinner.venue.trim().toLocaleLowerCase('es') === config.venue.trim().toLocaleLowerCase('es') &&
    (!dinner.address || dinner.address === config.address)
  );
  const places = [
    ...(pre.venue ? [{id:'pre', label:'Preboda', ...pre, menu:''}] : []),
    {id:'wedding', label:samePlace ? 'Boda' : 'Ceremonia', date:config.date, venue:config.venue, address:config.address, mapUrl:config.mapUrl, menu:samePlace ? dinner.menu : ''},
    ...(!samePlace ? [{id:'dinner', label:'Cena', date:config.date, ...dinner}] : [])
  ];
  const [picked, setPicked] = useState('wedding');
  const current = places.some(place => place.id === picked) ? picked : 'wedding';

  return <section className={styles.chapter} aria-labelledby="places-title">
    <header className={styles.placeHeader}>
      <div><p className={styles.overline}>Cáceres</p><h1 id="places-title">Nos vemos <em>aquí.</em></h1></div>
      <img className={styles.landscape} src="/assets/dehesa-grabado.webp" width="850" height="238" alt=""/>
    </header>
    {places.length > 1 && <div className={styles.placePicker} role="group" aria-label="Elige un encuentro">
      {places.map(place => {
        const date = programmeDate(place.date);
        return <button key={place.id} type="button" aria-controls={'postal-'+place.id}
          aria-pressed={place.id === current} onClick={() => setPicked(place.id)}>
          {place.label}{date && <small>{date.weekday} {date.day}</small>}
        </button>;
      })}
    </div>}
    <div className={styles.postcards}>
      {places.map(place => {
        const date = programmeDate(place.date);
        return <article className={styles.postcard} data-active={current === place.id} id={'postal-'+place.id} key={place.id}>
          <VenuePhoto name={place.venue}/>
          <div className={styles.postcardText}>
            <div className={styles.postcardDate}><span>{place.label}</span>{date && <time dateTime={place.date}>{date.weekday} {date.day}</time>}</div>
            <h2>{place.venue || 'Ubicación por confirmar'}</h2>
            {place.address && <p className={styles.address}><MapPin size={15} aria-hidden="true"/>{place.address}</p>}
            {place.menu && <details className={styles.venueMenu}><summary>El menú</summary><p>{place.menu}</p></details>}
            {place.mapUrl && <a className={styles.route} href={place.mapUrl} target="_blank" rel="noreferrer" aria-label={'Cómo llegar a '+place.venue}>
              Cómo llegar <ArrowUpRight size={17} aria-hidden="true"/>
            </a>}
          </div>
        </article>;
      })}
    </div>
    <footer className={styles.paperFoot}><button className={styles.textLink} onClick={onConfirm}>Mis alergias e intolerancias <ArrowUpRight size={15} aria-hidden="true"/></button></footer>
  </section>;
}
