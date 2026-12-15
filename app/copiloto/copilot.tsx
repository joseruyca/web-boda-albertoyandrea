'use client';
import {useEffect, useRef, useState} from 'react';
import {ArrowLeft, ArrowRight, Camera, Check, Download, PawPrint, RefreshCw} from 'lucide-react';
import Monogram from '../monogram';
import {CoupleInk} from '../story-ink';
import {missions} from './missions';
import {makePostcard} from './postcard';
import s from './copilot.module.css';

function Car(){
  return <span className={s.car} aria-hidden="true">
    <img width="880" height="880" src="/assets/papel/despedida.webp" alt="" fetchPriority="high"/>
    <CoupleInk scene="car"/>
    <span className={s.sign}>Con cariño,<span>Andrea &amp; Alberto</span></span>
    <i/><i/>
  </span>;
}

export default function Copilot(){
  const [stage,setStage]=useState<'cover'|'mission'|'souvenir'>('cover');
  const [chapter,setChapter]=useState(2);
  const [indices,setIndices]=useState([0,0,0]);
  const [working,setWorking]=useState(false);
  const [error,setError]=useState('');
  const [postcard,setPostcard]=useState('');
  const [sample,setSample]=useState(false);
  const input=useRef<HTMLInputElement>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  const previous=useRef(stage);
  const entry=missions[chapter], index=indices[chapter], card=entry.cards[index];
  const cover=stage==='cover', finished=stage==='souvenir';

  useEffect(()=>{
    if(previous.current!==stage){
      previous.current=stage;
      heading.current?.focus({preventScroll:true});
      window.scrollTo({top:0,behavior:'instant'});
    }
  },[stage]);
  useEffect(()=>{
    if(postcard)return ()=>URL.revokeObjectURL(postcard);
  },[postcard]);

  function open(){
    setError('');
    setStage('mission');
  }
  function another(){
    setIndices(list=>list.map((i,n)=>n===chapter?(i+1)%entry.cards.length:i));
    setPostcard('');
    open();
  }
  async function reveal(file?: File){
    if(working)return;
    setError('');
    if(file && file.size>50*1024*1024){
      setError('Elige una imagen de hasta 50 MB para hacer la postal.');
      return;
    }
    setWorking(true);
    try{
      const blob=await makePostcard(file,card,entry);
      setPostcard(URL.createObjectURL(blob));
      setSample(!file);
      setStage('souvenir');
    }catch{
      setError('No he podido revelar esa foto. Prueba con un JPG o un PNG.');
    }finally{
      setWorking(false);
    }
  }

  return <main className={s.page} data-step={stage}>
    <header className={s.bar}>
      <Monogram/>
      <span>Cáceres <b>·</b> {cover?'18.09.2027':entry.date}</span>
      {cover ? <span>Prueba</span> : <button type="button" className={s.back} disabled={working} onClick={()=>{
        setError('');setPostcard('');setStage(finished?'mission':'cover');
      }}><ArrowLeft size={15}/> Atrás</button>}
    </header>
    <div className={s.spread}>
      {cover ? <button className={s.illustration} aria-label="Descubrir la misión del bulldog blanco del coche" onClick={open}>
        <Car/>
      </button> : finished ? <figure className={s.print}>
        <img src={postcard} alt={'Postal de la misión «'+card.title+'». '+card.caption+' Firma del copiloto.'}/>
      </figure> :
      <div key={entry.drawing} className={s.mascot}>
        {entry.drawing==='despedida' ? <Car/> : entry.drawing==='brindis' ?
          <span className={s.toast}><img src="/assets/papel/brindis.webp" alt="Dos copas brindando en la preboda"/></span> :
          <span className={s.car}>
            <img src="/assets/papel/novios.webp" alt="Andrea y Alberto se abrazan de espaldas en un banco"/>
            <span className="story-card-day" aria-hidden="true">18</span>
            <span className="story-card-month" aria-hidden="true">09</span>
            <CoupleInk scene="bench"/>
          </span>}
        <span className={s.aside}>{['«Yo brindo con agua»','«¡Guardadme un sitio!»','«Yo vigilo desde aquí»'][chapter]}</span>
      </div>}

      <section className={s.story}>
        {cover ? <>
          <div className={s.eyebrow}>Andrea &amp; Alberto</div>
          <h1 ref={heading} tabIndex={-1}>El carrete <em>secreto</em></h1>
          <p>Soy el del asiento de atrás. Tengo cuatro patas, cero pulgares y una boda que fotografiar.</p>
          <p className={s.line}>¿Me echas una pata?</p>
          <button type="button" className={s.major} onClick={open}><PawPrint size={18}/> Dame una misión <ArrowRight size={17}/></button>
        </> : finished ? <>
          <div className={s.eyebrow}><Check size={16}/> Misión cumplida</div>
          <h1 ref={heading} tabIndex={-1}>Doy <em>fe.</em></h1>
          <p>{sample?'Así quedaría la postal con el dibujo de la invitación.':'He puesto mi huella. Guarda la postal antes de ir a por otra misión.'}</p>
          <a className={s.major} href={postcard} download={'AndreayAlberto-'+entry.label+'-'+(index+1)+'.jpg'}><Download size={18}/> Guardar postal</a>
          <div className={s.tools}>
            <button type="button" onClick={()=>{setPostcard('');open();}}>{sample?'Usar mi foto':'Cambiar foto'}</button>
            <button type="button" onClick={another}><RefreshCw size={14}/> Otra misión</button>
          </div>
        </> : <>
          <h1 ref={heading} tabIndex={-1} className={s.missionTitle}>El carrete <em>secreto</em></h1>
          <div className={s.tabs} role="group" aria-label="Momento de la celebración">
            {missions.map((m,i)=><button type="button" key={m.label} aria-pressed={i===chapter} disabled={working} onClick={()=>{setError('');setChapter(i);}}>{m.label}</button>)}
          </div>
          <div aria-live="polite" aria-atomic="true">
            <article key={card.title} className={s.ticket}>
              <div className={s.number}>Misión 0{chapter*3+index+1} <b>·</b> {entry.label}</div>
              <h2>{card.title}</h2>
              <p>{card.prompt}</p>
            </article>
          </div>
          <input ref={input} type="file" accept="image/*" aria-label="Elegir una foto para la postal" hidden
            onChange={event=>{
              const file=event.target.files?.[0];
              event.target.value='';
              if(file)void reveal(file);
            }}/>
          <button type="button" className={s.major} disabled={working} onClick={()=>input.current?.click()}><Camera size={18}/>{working?'Revelando…':'Hacer o elegir foto'}</button>
          <div className={s.tools}>
            <button type="button" disabled={working} onClick={()=>void reveal()}>Probar con un dibujo</button>
            <button type="button" disabled={working} onClick={another}><RefreshCw size={14}/> Otra misión</button>
          </div>
          {error&&<p role="alert" className={s.error}>{error}</p>}
        </>}
      </section>
    </div>
    <footer><PawPrint size={14}/><span>Prueba sin publicar fotos en el álbum.</span></footer>
  </main>;
}
