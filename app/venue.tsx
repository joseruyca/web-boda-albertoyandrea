import {ArrowUpRight, Copy, MapPin} from 'lucide-react';
import {useRef} from 'react';
import type {WeddingConfig} from './config';
import VenuePhoto from './venue-photo';
import {eventHours, preweddingHours, programmeDate} from '../lib/programme.mjs';
import {PracticalDetails} from './journey';

type Notice=(message:string)=>void;

function Address({address,venue,route,notify}:{address:string;venue:string;route:string;notify:Notice}) {
  const field=useRef<HTMLSpanElement>(null);
  async function copy(){
    try {
      await navigator.clipboard.writeText(address);
      notify('Dirección copiada.');
    } catch {
      const selection=window.getSelection();
      if(selection&&field.current){
        const range=document.createRange();
        range.selectNodeContents(field.current);
        selection.removeAllRanges();
        selection.addRange(range);
        notify('Usa el menú de tu dispositivo para copiar la dirección seleccionada.');
      }else notify('Mantén pulsada la dirección para copiarla.');
    }
  }
  return <>
    {address&&<p className="story-address"><MapPin size={14} aria-hidden="true"/><span ref={field}>{address}</span></p>}
    <div className="story-place-actions">
      {route&&<a className="story-action" href={route} target="_blank" rel="noreferrer" aria-label={'Cómo llegar a '+venue}>
        Cómo llegar <ArrowUpRight size={16} aria-hidden="true"/>
      </a>}
      {address&&<button type="button" className="story-next" onClick={copy} aria-label={'Copiar dirección de '+venue}>
        <Copy size={14} aria-hidden="true"/> Copiar dirección
      </button>}
    </div>
  </>;
}

export default function Venue({config,notify}: {config: WeddingConfig;notify:Notice}) {
  const {dinner, prewedding: pre} = config;
  const samePlace = !dinner.venue || (
    dinner.venue.trim().toLocaleLowerCase('es') === config.venue.trim().toLocaleLowerCase('es') &&
    (!dinner.address || dinner.address === config.address)
  );
  const firstTime=eventHours(config.timeline[0]?.time);
  const preTime=preweddingHours(pre);
  const places = [
    ...(pre.venue ? [{id:'pre', label:'La preboda', ...pre, menu:'', hour:preTime}] : []),
    {id:'wedding', label:samePlace ? 'La boda' : 'La ceremonia', date:config.date, venue:config.venue, address:config.address, mapUrl:config.mapUrl, menu:samePlace ? dinner.menu : '', hour:firstTime},
    ...(!samePlace ? [{id:'dinner', label:'La cena', date:config.date, ...dinner, hour:''}] : [])
  ];
  return <div className="story-places"><div className="story-chapter">
    <header className="story-center-head" data-reveal="title">
      <p className="story-kicker">Cáceres</p><h2 className="story-heading">Cómo llegar</h2>
    </header>
    <div className="story-places-grid">{places.map(place => {
      const date = programmeDate(place.date);
      return <article className="story-place" tabIndex={-1} id={'postal-'+place.id} key={place.id} data-reveal="postcard">
        <div className="story-place-print">
          <VenuePhoto name={place.venue}/>
          {date&&<div className="place-postmark" aria-hidden="true">
            <span>{date.month.slice(0,3)}</span>
            <strong>{date.day}</strong>
            <span>{date.year}</span>
          </div>}
        </div>
        <div className="story-place-body">
          <p className="story-kicker">{place.label}{date && <> <span>·</span> <time dateTime={place.date} aria-label={date.full}>{date.weekday} {date.day}</time></>}{place.hour&&<> <span>·</span> <span className="place-hour">{place.hour}{place.id==='wedding'&&!config.scheduleConfirmed&&/\d h$/.test(place.hour)?' aprox.':''}</span></>}</p>
          <h3>{place.venue || 'Ubicación por confirmar'}</h3>
          {place.menu && <details><summary>El menú</summary><p>{place.menu}</p></details>}
          <Address address={place.address} venue={place.venue} route={place.mapUrl} notify={notify}/>
        </div>
      </article>;
    })}</div>
    <PracticalDetails config={config}/>
  </div></div>;
}
