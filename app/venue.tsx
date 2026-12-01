import {MapPin} from 'lucide-react';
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
    ...(pre.venue ? [{label: 'Preboda', ...pre, menu: ''}] : []),
    {label: samePlace ? 'Boda' : 'Ceremonia', date: config.date, venue: config.venue, address: config.address, mapUrl: config.mapUrl, menu: samePlace ? dinner.menu : ''},
    ...(!samePlace ? [{label: 'Cena', date: config.date, ...dinner}] : [])
  ];

  return <section className={styles.chapter} aria-labelledby="places-title">
    <header className={styles.placeHeader}>
      <div><p className={styles.overline}>Cáceres</p><h1 id="places-title">Nos vemos <em>aquí.</em></h1></div>
      <img className={styles.landscape} src="/assets/dehesa-grabado.webp" width="850" height="238" alt="" aria-hidden="true"/>
    </header>
    <div className={styles.postcards}>
      {places.map(place => {
        const date = programmeDate(place.date);
        return <article className={styles.postcard} key={place.label}>
          <VenuePhoto name={place.venue}/>
          <div className={styles.postcardText}>
            <div className={styles.postcardDate}><span>{place.label}</span>{date && <time dateTime={place.date}>{date.weekday} {date.day}</time>}</div>
            <h2>{place.venue || 'Ubicación por confirmar'}</h2>
            {place.address && <p className={styles.address}>{place.address}</p>}
            {place.menu && <details className={styles.venueMenu}><summary>El menú</summary><p>{place.menu}</p></details>}
            {place.mapUrl && <a className={styles.route} href={place.mapUrl} target="_blank" rel="noreferrer" aria-label={'Cómo llegar a '+place.venue}>
              <MapPin size={16} aria-hidden="true"/> Cómo llegar
            </a>}
          </div>
        </article>;
      })}
    </div>
    <footer className={styles.paperFoot}><button className={styles.textLink} onClick={onConfirm}>Mis alergias e intolerancias</button></footer>
  </section>;
}
