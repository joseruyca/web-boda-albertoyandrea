'use client';
import {useEffect,useState} from 'react';
import styles from './folio.module.css';
import {weddingPhase,type WeddingConfig} from './config';
import Portrait from './portrait';
import {ArrowRight} from 'lucide-react';
type Destination='venue'|'day'|'rsvp'|'gallery'|'gift';
export function Countdown({date}:{date:string}) {
 const [now,setNow]=useState<number|null>(null);
 useEffect(()=>{let timer:ReturnType<typeof setInterval>|undefined;const update=()=>setNow(Date.now());const visibility=()=>{if(timer)clearInterval(timer);if(document.visibilityState!=='hidden'){update();timer=setInterval(update,1000);}};visibility();document.addEventListener('visibilitychange',visibility);return()=>{if(timer)clearInterval(timer);document.removeEventListener('visibilitychange',visibility);};},[]);
 const left=now===null?null:Math.max(0,Math.floor((new Date(date+'T00:00:00+02:00').getTime()-now)/1000));
 const values=left===null?['—','—','—','—']:[String(Math.floor(left/86400)),String(Math.floor(left/3600)%24).padStart(2,'0'),String(Math.floor(left/60)%60).padStart(2,'0'),String(left%60).padStart(2,'0')];
 return <div className="countdown" aria-label="Cuenta atrás para el día de la boda">{values.map((v,i)=><div key={i}><strong>{v}</strong><span>{['días','horas','minutos','segundos'][i]}</span></div>)}</div>;
}
export default function Journey({config,guest,responded,onGo}:{config:WeddingConfig;guest?:string;responded:boolean;onGo:(view:Destination)=>void}) {
 const [phase,setPhase]=useState(config.phase==='auto'?'before':config.phase);
 useEffect(()=>{const update=()=>setPhase(weddingPhase(config));update();const timer=setInterval(update,60000);return()=>clearInterval(timer);},[config.phase,config.date]);
 const destination = phase === 'after' ? 'gallery' : phase === 'during' && responded ? 'day' : 'rsvp';
 const action = destination === 'gallery' ? 'Volver a los recuerdos' : destination === 'day' ? 'Ver el programa de hoy' : responded ? 'Ver mi respuesta' : 'Confirmar asistencia';
 const [a,b]=config.names.split('+').map(s=>s.trim());
 const date=new Date(config.date+'T12:00:00');
 const fullDate=date.toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'});
 return <section className={styles.invitation} aria-label={'La invitación de '+config.names.replace('+', 'y')}>
  <div className={styles.spread}>
    <header className={styles.names}>
      <p className={styles.overline}>Nos casamos</p>
      <h1>{a}{' '}<span><i>&amp;</i> {b}</span></h1>
      <div className={styles.dateline}><time dateTime={config.date}>{fullDate}</time><span>Cáceres</span></div>
    </header>
    <div className={styles.portraitBoard}>
      <div className={styles.print}>
        <figure>
          <Portrait src={config.story[0]?.photo || '/assets/herbarium-couple.webp'} alt="Andrea y Alberto juntos"/>
          {config.story[0]?.caption && <figcaption>{config.story[0].caption}</figcaption>}
        </figure>
        
        <img className={styles.chamomile} src="/assets/dried-chamomile.webp" alt="" width="500" height="760"/>
        <span className={styles.linen} aria-hidden="true"/>
      </div>
    </div>
    <div className={styles.greeting}>
      <p className={styles.dedication}>{guest ? 'Para '+guest+', con cariño.' : 'Para ti, con cariño.'}</p>
      <p>{phase==='after' ? 'Gracias por formar parte de un día que siempre recordaremos.' : 'Nos hace ilusión compartir este día contigo.'}</p>
      <button className={styles.primary} onClick={() => onGo(destination)}>
        {action} <ArrowRight size={17} aria-hidden="true"/>
      </button>
      <div className={styles.smallActions}>
        <button className={styles.textLink} onClick={() => onGo(destination === 'day' ? 'rsvp' : 'day')}>{destination === 'day' ? 'Mi respuesta' : 'El programa'}</button>
        <button className={styles.textLink} onClick={() => onGo('gift')}>Un detalle</button>
      </div>
    </div>
  </div>
  {config.story.length>0&&<div className="photo-narrative" aria-label="Nuestra historia">{config.story.map((moment,i)=><article key={i} className={'story-moment moment-'+i%3}><figure><img src={moment.photo} alt={moment.caption||'Un recuerdo de Andrea y Alberto'} loading="lazy"/><figcaption>{moment.caption}</figcaption></figure><div><span>NUESTRA HISTORIA · {String(i+1).padStart(2,'0')}</span><p>{moment.text||moment.caption}</p></div></article>)}</div>}
 </section>;
}

export function PracticalDetails({config}:{config:WeddingConfig}){
 const facts=[['Autobuses',config.practical.bus],['Dónde alojarse',config.practical.accommodation],['Cómo venir vestidos',config.practical.dressCode],['¿Necesitas algo?',config.practical.contact]].filter(([,value])=>value);
 if (!facts.length && !config.faq.length) return null;
 return <div className="practical-details">{facts.length>0&&<div className="practical-grid">{facts.map(([title,text])=><article key={title}><span>LOS DETALLES DEL DÍA</span><h2>{title}</h2><p>{text}</p></article>)}</div>}{config.faq.length>0&&<section className="wedding-faq"><span>LAS PEQUEÑAS DUDAS</span><h2>Antes de vernos.</h2>{config.faq.map((f,i)=><details key={i}><summary>{f.question}</summary><p>{f.answer}</p></details>)}</section>}</div>;
}
