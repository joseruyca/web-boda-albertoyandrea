'use client';
import dynamic from 'next/dynamic';
import { useState, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import {ArrowLeft, ArrowUpRight, Check, X, Ticket, Download, QrCode, Copy, Settings2, LockKeyhole, Loader2, RotateCcw, Menu} from 'lucide-react';

import { defaults, type WeddingConfig } from './config';
import Envelope, {useInvitationMotion} from './envelope';
import Journey, {Farewell, AlbumStory, useWeddingPhase} from './journey';
import {ChapterLink, ChapterLinks, Garland, GuestPage, StoryHeader, chapterUrl, visitChapter, type Chapter, type View} from './story-chapters';
const Gallery=dynamic(()=>import('./gallery'),{loading:()=> <div className="album-loading" role="status">Abriendo el álbum…</div>});
import Monogram from './monogram';
import Venue from './venue';
import DayProgramme, {Prewedding} from './day-programme';
import Gift, {Keepsakes} from './gift';
import {InvitationAccess,GuestPass} from './invitation-access';
import RSVP, {type Answer} from './rsvp';
const Admin=dynamic(()=>import('./admin'),{loading:()=> <div className="album-loading" role="status">Preparando el panel…</div>});
import {isAlbumLink} from '../lib/invitation-access.mjs';
import {requestJSON} from '../lib/http.mjs';
import {parseEntry,createEntryLoader,isRejectedInvitation} from '../lib/entry-session.mjs';
import NetworkStatus from './network-status';
import InvitationStart from './invitation-start';

type Invitation={id:string;label:string;guests:string[];response:Answer|null;};
type Person={invitation:Invitation|null;albumAccess:boolean;albumGuest?:boolean;albumVideoLimit?:number;admin:boolean;preview?:boolean;setupPending?:boolean};
const EMPTY:Person={invitation:null,albumAccess:false,admin:false};
const sampleInvite:Invitation={id:'example',label:'Ana y Luis',guests:['Ana','Luis'],response:null};
async function api(path:string,method='GET',data?:unknown):Promise<any> {return requestJSON('/api/'+path,{method,headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined});}
function Modal({children,onClose,label}:{children:ReactNode;onClose:()=>void;label:string}) {const ref=useRef<HTMLDialogElement>(null);useEffect(()=>{ref.current?.showModal();const d=ref.current;const cb=()=>onClose();d?.addEventListener('cancel',cb);return()=>d?.removeEventListener('cancel',cb);},[onClose]);return <dialog ref={ref} className="modal" aria-label={label} onClick={e=>{if(e.target===e.currentTarget)onClose();}}><button className="close icon-btn" onClick={onClose} aria-label="Cerrar"><X/></button>{children}</dialog>;}
export default function Wedding() {
 const [view,setView]=useState<View>('invitation');const [config,setConfig]=useState<WeddingConfig>(defaults);const [person,setPerson]=useState<Person>(EMPTY);const [ready,setReady]=useState(false);const [toast,setToast]=useState('');const [qr,setQr]=useState<{url:string;title:string}|null>(null);const [qrImg,setQrImg]=useState('');const [manual,setManual]=useState(false);
 const albumBusy=useRef(false);const rsvpDirty=useRef(false);
 const pendingChapter=useRef<Chapter|null>(null);
 const returnOffset=useRef<number|null>(null);
 const separatePage=view==='gallery'||view==='gift'?view:undefined;
 const hasPrewedding=!!config.prewedding.venue;
 const isAdmin=view==='admin';
 const phase=useWeddingPhase(config);
 const entryLoader=useRef<ReturnType<typeof createEntryLoader>|null>(null);const entryPersonal=useRef(false);const starting=useRef(false);
 const [presentationReady,setPresentationReady]=useState(false);
 const [startupError,setStartupError]=useState(''),[qrError,setQrError]=useState(''),[qrAttempt,setQrAttempt]=useState(0),[qrSource,setQrSource]=useState('');
 const validQrImg=qrSource===qr?.url?qrImg:'';
 const [menuOpen,setMenuOpen]=useState(false);const [passOpen,setPassOpen]=useState(false);const [entryError,setEntryError]=useState('');
 const [unsealed,setUnsealed]=useState(false);const [openingLetter,setOpeningLetter]=useState(false);const [privacy,setPrivacy]=useState(false);
 const motionRoot=useInvitationMotion(unsealed);
 const demo=!!person.preview||(!person.invitation&&config.example);const inv=person.invitation||(demo?sampleInvite:null);
 function notify(s:string){setToast(s);}
 function canExitStory(){
  if(albumBusy.current)return window.confirm('Hay recuerdos pendientes de subir. Si sales, se detendrán. ¿Quieres salir?');
  if(rsvpDirty.current)return window.confirm('Tu respuesta tiene cambios sin guardar. ¿Quieres salir y descartarlos?');
  return true;
 }
 function go(v:View){
  if(v==='admin'&&!isAdmin&&!canExitStory())return;
  const target=chapterUrl(v);
  if(location.pathname+location.hash!==target){
   if(!isAdmin&&!separatePage&&(v==='gallery'||v==='gift')){
    history.replaceState({invitationY:window.scrollY},'',location.href);
   }
   history.pushState(null,'',target);
  }
  if(v==='admin'){setView(v);window.scrollTo({top:0,behavior:'instant'});return;}
  const nextPage=v==='gallery'||v==='gift'?v:undefined;
  if(isAdmin||!presentationReady||!unsealed||nextPage!==separatePage)pendingChapter.current=v;
  else visitChapter(v,true);
  setView(v);
 }
 useLayoutEffect(()=>{
  if(!presentationReady||!unsealed||isAdmin||!pendingChapter.current)return;
  const chapter=pendingChapter.current;
  pendingChapter.current=null;
  const offset=returnOffset.current;
  returnOffset.current=null;
  if(offset===null){visitChapter(chapter,false);return;}
  // Native fragment restoration happens after popstate. Restore the reading position before paint.
  const frame=requestAnimationFrame(()=>{
    const target=Array.from(document.querySelectorAll<HTMLElement>('.story-book > section')).reverse()
      .find(section=>section.offsetTop<=offset+100);
    target?.focus({preventScroll:true});
    window.scrollTo({top:offset,behavior:'instant'});
  });
  return()=>cancelAnimationFrame(frame);
 },[presentationReady,unsealed,isAdmin,view]);
 useEffect(()=>{
  function followLocation(){
    const entry=parseEntry(location.hash,location.pathname);
    if(entry.session){location.reload();return;}
    const v=entry.view as View;
    if(v==='admin'&&!isAdmin&&!canExitStory()){history.replaceState(null,'',chapterUrl(view));return;}
    setMenuOpen(false);
    setManual(false);
    setQr(null);
    if(v!=='admin'){
      const nextPage=v==='gallery'||v==='gift'?v:undefined;
      if(isAdmin||!presentationReady||!unsealed||nextPage!==separatePage){
       pendingChapter.current=v;
       returnOffset.current=separatePage&&!nextPage ? history.state?.invitationY??null : null;
      }else if(v!==view)visitChapter(v,false);
      setUnsealed(true);
    }else window.scrollTo({top:0,behavior:'instant'});
    setView(v);
  }
  window.addEventListener('popstate',followLocation);
  window.addEventListener('hashchange',followLocation);
  return()=>{
   window.removeEventListener('popstate',followLocation);
   window.removeEventListener('hashchange',followLocation);
  };
 },[isAdmin,view,unsealed,presentationReady,separatePage]);
 async function refresh(){const [c,p]=await Promise.all([api('config'),api('me')]);setConfig({...defaults,...c,story:c.story||[],dinner:{...defaults.dinner,...c.dinner},prewedding:{...defaults.prewedding,...c.prewedding},practical:{...defaults.practical,...c.practical},faq:c.faq||[]});setPerson(p);return p as Person;}
 async function loadEntry(){
  if(starting.current||!entryLoader.current)return;starting.current=true;setStartupError('');setReady(false);
  try{await entryLoader.current.load();setPresentationReady(true);}
  catch(e){if(entryPersonal.current&&entryLoader.current.needsSession&&isRejectedInvitation(e)){history.replaceState(null,'',location.pathname);setUnsealed(true);setEntryError((e as Error).message);setManual(true);setPresentationReady(true);}else setStartupError((e as Error).message||'No hemos podido cargar la invitación.');}
  finally{starting.current=false;setReady(true);}
 }
 useEffect(()=>{
  if(entryLoader.current)return;
  const entry=parseEntry(location.hash,location.pathname);entryPersonal.current=entry.personal;setView(entry.view as View);
  if(entry.view!=='invitation'&&entry.view!=='admin')pendingChapter.current=entry.view as Chapter;
  let opened=false;try{opened=sessionStorage.getItem('aa-envelope-open')==='yes';}catch{}
  setUnsealed(entry.view!=='invitation'||(!entry.personal&&opened));
  entryLoader.current=createEntryLoader({entry,exchange:async(path:string,data:unknown)=>{try{return await api(path,'POST',data);}catch(e){if(path==='album-session'&&isRejectedInvitation(e)){setEntryError('Este QR ya no está activo. Pide a los novios el nuevo o abre tu invitación.');return;}throw e;}},refresh,onAuthenticated:(destination:string)=>{history.replaceState(null,'',destination==='invitation'?'/':chapterUrl(destination as View));}});
  void loadEntry();
 },[]);
 useEffect(()=>{document.title=config.names+' · '+(view==='gallery'?'Álbum':view==='gift'?'Un detalle':'Nos casamos');},[config.names,view]);
 useEffect(()=>{
  if(!toast)return;
  const timer=setTimeout(()=>setToast(''),4500);
  // A notice from the previous action must not cover the next screen.
  const dismiss=(e:Event)=>{if(!(e.target instanceof Element && e.target.closest('.toast')))setToast('');};
  document.addEventListener('pointerdown',dismiss,true);
  document.addEventListener('keydown',dismiss,true);
  return()=>{
   clearTimeout(timer);
   document.removeEventListener('pointerdown',dismiss,true);
   document.removeEventListener('keydown',dismiss,true);
  };
 },[toast]);
 useEffect(()=>{
  let cancelled=false;setQrImg('');setQrError('');if(!qr)return;
  import('qrcode').then(m=>m.default.toDataURL(qr.url,{width:600,margin:3,color:{dark:'#465640',light:'#ffffff'}})).then(value=>{if(!cancelled){setQrSource(qr.url);setQrImg(value);}}).catch(()=>{if(!cancelled)setQrError('No se ha podido preparar el QR. Puedes copiar el enlace o volver a intentarlo.');});
  return()=>{cancelled=true;};
 },[qr,qrAttempt]);
 async function invitationOpened(){await refresh();setEntryError('');setManual(false);setPassOpen(false);if(view==='gift'||view==='gallery')return;try{sessionStorage.removeItem('aa-envelope-open');}catch{}go('invitation');setUnsealed(false);notify('Tu invitación está lista. Toca el sello para abrirla.');}

 function openEnvelope(){setOpeningLetter(false);try{sessionStorage.setItem('aa-envelope-open','yes');}catch{}setUnsealed(true);window.scrollTo({top:0});requestAnimationFrame(()=>{const heading=motionRoot.current?.querySelector('h1');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}});}
 return <><NetworkStatus/>{!presentationReady&&<InvitationStart error={startupError} busy={!ready} onRetry={()=>void loadEntry()}/>}<div ref={motionRoot} className={'wedding envelope-edition natural-edition stationery-edition herbarium-edition '+(isAdmin?'view-admin':'scroll-edition')+(!unsealed&&!openingLetter?' invitation-concealed':'')+(openingLetter?' is-unfolding':'')+(!presentationReady?' boot-concealed':'')} inert={!unsealed||!presentationReady}>
  <a className="skip-link" href="#main-content" onClick={e=>{e.preventDefault();document.getElementById('main-content')?.focus();}}>Ir al contenido</a>{isAdmin?<header className="masthead"><button onClick={()=>go('invitation')} className="brand" aria-label="Volver a la invitación"><Monogram className="brand-mark"/></button><button className="icon-btn site-menu-trigger" onClick={()=>setMenuOpen(true)} aria-label="Abrir menú" aria-haspopup="dialog"><Menu size={22}/></button></header>:
   <StoryHeader hasPrewedding={hasPrewedding} hasGift={config.giftEnabled} page={separatePage} date={config.date} enabled={unsealed&&presentationReady} onGo={go} onMenu={()=>setMenuOpen(true)}/>}
  {startupError&&<div className="startup-notice" role="alert"><div><strong>No hemos podido cargar todos los detalles.</strong><p>{startupError}</p></div><button className="outline-btn" onClick={()=>void loadEntry()} disabled={!ready}>{ready?'Volver a intentarlo':'Conectando…'}<RotateCcw size={15}/></button></div>}{person.preview&&<div className="preview-ribbon"><span>VISTA PREVIA · respuestas y archivos solo de prueba</span><button onClick={async()=>{try{await api('preview','DELETE');await refresh();go('invitation');}catch(e){notify((e as Error).message);}}}>Salir <X size={12}/></button></div>}<main className={isAdmin?'scene':'story-main'} id="main-content" tabIndex={-1}>
  {isAdmin ? <Admin person={person} config={config} onRefresh={refresh} notify={notify} showQr={setQr} onGo={go}/> : presentationReady&&(unsealed||openingLetter)&&<>
    <GuestPage visible={!separatePage}>
     <div className="story-book">
      <section id="invitation" tabIndex={-1} aria-label="La invitación">
        <Journey phase={phase} config={config} guest={inv?.label} group={(inv?.guests.length ?? 0) > 1} responded={!!inv?.response} onGo={go}/>
      </section>
      {hasPrewedding&&<section id="prewedding" tabIndex={-1} aria-label="La preboda">
        <Prewedding config={config}/>
      </section>}
      <section id="day" tabIndex={-1} aria-label="La boda"><DayProgramme config={config}/></section>
      <section id="venue" tabIndex={-1} aria-label="Los lugares"><Venue config={config} notify={notify}/></section>
      <section id="rsvp" tabIndex={-1} aria-label="Confirmación de asistencia"><RSVP key={inv?.id||'locked'} invitation={inv} demo={demo} config={config} onSaved={async()=>{await refresh();}} openInvite={()=>setManual(true)} onGo={go} onDirtyChange={dirty=>{rsvpDirty.current=dirty;}}/></section>
      <section id="details" tabIndex={-1} aria-label={config.giftEnabled?'Regalo y álbum':'El álbum'}><Keepsakes hasGift={config.giftEnabled} onGo={go}/></section>
      <div className="story-night">
        <Garland/>
        <Farewell phase={phase} config={config} onTop={()=>go('invitation')}/>
      </div>
     </div>
    </GuestPage>
    {separatePage&&<div className="story-return">
     <ChapterLink className="story-next" id="invitation" onGo={go}><ArrowLeft size={16}/> Volver a la invitación</ChapterLink>
    </div>}
    {view==='gift'&&<section id="gift" tabIndex={-1} aria-label="La cuenta regalo">
     <Gift config={config} canSee={!!person.invitation&&!person.preview||person.admin} openInvite={()=>setManual(true)} notify={notify}/>
    </section>}
    <GuestPage visible={view==='gallery'}>
     <section id="gallery" tabIndex={-1} aria-label="El álbum de la boda" className="story-album-slot">
      {(demo||person.invitation||person.admin||person.albumAccess)?<><Gallery config={config} active={view==='gallery'} key={(demo?'preview:':'live:')+(person.invitation?.id||'visitor')} person={person} demo={demo} notify={notify} showQr={setQr} onBusyChange={busy=>{albumBusy.current=busy;}}/>
      <AlbumStory moments={config.story}/></>:<div className="album-locked">
       <img src="/assets/papel/camara.webp" width="328" height="328" alt=""/>
       <h1 className="story-heading">Nuestros recuerdos</h1>
       <p>{entryError||'Abre tu invitación o escanea el QR de la celebración para ver y compartir fotos y vídeos.'}</p>
       <button className="story-action" onClick={()=>{setEntryError('');setManual(true);}}>Abrir mi invitación <Ticket size={17}/></button>
      </div>}
     </section>
    </GuestPage>
  </>}
  </main>
  {toast&&<div className="toast" role="status"><span>{toast}</span><button onClick={()=>setToast('')} aria-label="Cerrar aviso"><X size={16}/></button></div>}
  {!ready&&<span className="loading-dot" aria-label="Cargando invitación"/>}
  {menuOpen&&<Modal label="Menú" onClose={()=>setMenuOpen(false)}><div className="modal-content site-menu"><Monogram/>{!isAdmin&&<nav className="story-menu-index" aria-label="Índice de secciones"><ChapterLinks hasPrewedding={hasPrewedding} hasGift={config.giftEnabled} onGo={id=>{setMenuOpen(false);go(id);}}/></nav>}<nav aria-label="Opciones de la invitación">{person.invitation&&<button onClick={()=>{setMenuOpen(false);setPassOpen(true);}}>Mi invitación<Ticket size={18}/></button>}<button onClick={()=>{setMenuOpen(false);if(albumBusy.current||rsvpDirty.current){notify('Guarda tu respuesta o termina las subidas antes de volver al sobre.');return;}try{sessionStorage.removeItem('aa-envelope-open');}catch{}setUnsealed(false);go('invitation');}}>Volver al sobre<ArrowUpRight size={18}/></button><button onClick={()=>{setMenuOpen(false);setPrivacy(true);}}>Privacidad<LockKeyhole size={18}/></button>{!config.example&&<button onClick={()=>{setMenuOpen(false);go('admin');}}>Panel de los novios<Settings2 size={18}/></button>}</nav></div></Modal>}
  {privacy&&<Modal label="Tus datos y el álbum" onClose={()=>setPrivacy(false)}><div className="modal-content privacy-content"><Monogram/><h2>Tu invitación.<br/><em>Tus recuerdos.</em></h2><h3>La invitación personal</h3><p>Los novios y quienes tengan el enlace de tu invitación pueden ver las respuestas, las indicaciones de menú y los mensajes. Comparte el enlace solo con las personas incluidas en tu invitación.</p><h3>El álbum compartido</h3><p>Con una invitación o el QR activo se pueden compartir recuerdos, descargar copias de las fotos y buscar álbumes por nombre. Los novios conservan los originales. Quienes abran su invitación también podrán ver y descargar los vídeos compartidos, que pueden incluir datos de grabación. Los votos se reservan para los retos. Comparte solo fotos y vídeos que tengas permiso para publicar.</p><h3>¿Quieres retirar algo?</h3><p>Puedes avisar a los novios desde cada recuerdo. También puedes pedirles que corrijan tus datos o retiren tus respuestas y archivos.</p><p>La web utiliza cookies necesarias para recordar tu invitación y las subidas. No incorpora publicidad ni seguimiento comercial.</p><button className="solid-btn" onClick={()=>setPrivacy(false)}>Entendido <Check size={17}/></button></div></Modal>}
  {manual&&<Modal label="Encontrar tu invitación" onClose={()=>setManual(false)}><InvitationAccess initialError={entryError} onOpened={invitationOpened}/></Modal>}
  {passOpen&&<Modal label="Tu pase personal" onClose={()=>setPassOpen(false)}><GuestPass notify={notify} onQr={(url,title)=>{setPassOpen(false);setQr({url,title});}}/></Modal>}

  {qr&&<Modal label={qr.title} onClose={()=>setQr(null)}><div className="modal-content qr-content"><QrCode/><h2>{qr.title}</h2>{validQrImg?<img src={validQrImg} alt={'Código QR de '+qr.title}/>:qrError?<div className="qr-failure" role="alert"><p>{qrError}</p><button className="outline-btn" onClick={()=>setQrAttempt(n=>n+1)}>Reintentar QR<RotateCcw size={15}/></button></div>:<Loader2 className="spin" aria-label="Preparando el QR"/>}<p>Escanea con la cámara del móvil.</p><button className="outline-btn" disabled={!validQrImg} onClick={async()=>{try{const {decoratedQrCard}=await import('../lib/qr-card.mjs');const u=URL.createObjectURL(new Blob([await decoratedQrCard(validQrImg,qr.title,config.names,isAlbumLink(qr.url)?'album':'invitation',config.date)],{type:'image/svg+xml'}));const a=document.createElement('a');a.href=u;a.download=isAlbumLink(qr.url)?'tarjeta-album-andrea-alberto.svg':'invitacion-personal-andrea-alberto.svg';a.click();setTimeout(()=>URL.revokeObjectURL(u),10000);}catch(e){notify((e as Error).message);}}}><Download size={17}/> Tarjeta para imprimir</button>{validQrImg&&<a className="solid-btn" href={validQrImg} download={isAlbumLink(qr.url)?'qr-album-boda.png':'qr-invitacion-personal.png'}><Download size={18}/> Descargar QR</a>}<button className="underline-link" onClick={()=>navigator.clipboard.writeText(qr.url).then(()=>notify('Enlace copiado.')).catch(()=>notify('No se pudo copiar. Usa el enlace mostrado.'))}>Copiar enlace <Copy size={15}/></button><input className="share-input" readOnly value={qr.url} onFocus={e=>e.target.select()}/></div></Modal>}
 </div>{presentationReady&&!unsealed&&<Envelope names={config.names} date={config.date} guest={inv?.label} loading={!ready} onStart={()=>setOpeningLetter(true)} onOpen={openEnvelope} error={startupError} onRetry={()=>void loadEntry()}/>}</>;
}
