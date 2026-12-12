import {ArrowUpRight, MapPin} from 'lucide-react';
import type {WeddingConfig} from './config';
import VenuePhoto from './venue-photo';
import {programmeDate} from '../lib/programme.mjs';
import {PracticalDetails} from './journey';

export default function Venue({config}: {config: WeddingConfig}) {
  const {dinner, prewedding: pre} = config;
  const samePlace = !dinner.venue || (
    dinner.venue.trim().toLocaleLowerCase('es') === config.venue.trim().toLocaleLowerCase('es') &&
    (!dinner.address || dinner.address === config.address)
  );
  const places = [
    ...(pre.venue ? [{id:'pre', label:'La preboda', ...pre, menu:''}] : []),
    {id:'wedding', label:samePlace ? 'La boda' : 'La ceremonia', date:config.date, venue:config.venue, address:config.address, mapUrl:config.mapUrl, menu:samePlace ? dinner.menu : ''},
    ...(!samePlace ? [{id:'dinner', label:'La cena', date:config.date, ...dinner}] : [])
  ];
  return <div className="story-places"><div className="story-chapter">
    <header className="story-center-head" data-reveal="title">
      <p className="story-kicker">Cáceres</p><h2 className="story-heading">Cómo llegar</h2>
    </header>
    <div className="story-places-grid">{places.map(place => {
      const date = programmeDate(place.date);
      return <article className="story-place" tabIndex={-1} id={'postal-'+place.id} key={place.id} data-reveal="postcard">
        <VenuePhoto name={place.venue}/>
        <div className="story-place-body">
          <p className="story-kicker">{place.label}{date && <> <span>·</span> <time dateTime={place.date}>{date.weekday} {date.day}</time></>}</p>
          <h3>{place.venue || 'Ubicación por confirmar'}</h3>
          {place.address && <p className="story-address"><MapPin size={14} aria-hidden="true"/>{place.address}</p>}
          {place.menu && <details><summary>El menú</summary><p>{place.menu}</p></details>}
          {place.mapUrl && <a className="story-action story-action-light" href={place.mapUrl} target="_blank" rel="noreferrer" aria-label={'Cómo llegar a '+place.venue}>
            Cómo llegar <ArrowUpRight size={16} aria-hidden="true"/>
          </a>}
        </div>
      </article>;
    })}</div>
    <PracticalDetails config={config}/>
  </div></div>;
}
