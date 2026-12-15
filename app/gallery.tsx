'use client';
import type {WeddingConfig} from './config';
import {detectMoment,matchesMoment,weddingMoments} from '../lib/capture.mjs';
import {momentLabel} from '../lib/album-social.mjs';
import styles from './folio.module.css';
import AlbumThumbnail from './album-thumbnail';
import {AlbumIdentityControl,PeopleAlbums,AlbumChallenges,EditAlbumMemory,useAlbumIdentity,albumRequest,type AlbumMemory} from './album-social';
import {ALBUM_MOMENTS,albumQuery,groupedMemoryName,desktopAlbumPageSize,desktopAlbumColumns,needsAlbumBatch,albumPage} from '../lib/album-social.mjs';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,ArrowUpRight,Camera,Check,Copy,Download,SlidersHorizontal,PenLine,Loader2,Plus,Play,QrCode,RotateCcw,X} from 'lucide-react';
import {requestJSON} from '../lib/http.mjs';
import {mergeMemories,toggleMemorySelection,MAX_SELECTION,albumEmptyMessage} from '../lib/album-state.mjs';
import UploadQueue,{type UploadJob} from './upload-queue';
import {mergeUploadJobs} from '../lib/upload-queue.mjs';
import MemoryViewer from './memory-viewer';
import {fetchOriginal} from '../lib/original-download.mjs';
import {mediaFileInfo} from '../lib/media-files.mjs';
import {uploadMemory,discardUpload,unfinishedUploads} from '../lib/upload';
type Memory=AlbumMemory&{previewSrc?:string;sample?:boolean};
type Person={albumVideoLimit?:number;admin?:boolean;albumGuest?:boolean;invitation:{label:string;guests?:string[]}|null;preview?:boolean};
const url=(m:Memory)=>m.src||'/api/file/'+m.id;
async function api(path:string){return requestJSON('/api/'+path);}
export default function Gallery({config,active,person,demo,notify,showQr,onBusyChange}:{config:WeddingConfig;active:boolean;person:Person;demo:boolean;notify:(s:string)=>void;showQr:(q:{url:string;title:string})=>void;onBusyChange?:(busy:boolean)=>void}){
 const longVideos=Number(person.albumVideoLimit)>50*1024*1024;
 const identity=useAlbumIdentity(person,demo,notify);
 const [scope,setScope]=useState('all'),[personAlbum,setPersonAlbum]=useState<{id:string;name:string}|null>(null),[moment,setMoment]=useState('all'),[uploadMoment,setUploadMoment]=useState('auto'),[editing,setEditing]=useState<Memory|null>(null),[zipGrouping,setZipGrouping]=useState('person'),[filtersOpen,setFiltersOpen]=useState(false);
 const [pageIndex,setPageIndex]=useState(0),[pageSize,setPageSize]=useState(0),[columns,setColumns]=useState(0);
 useEffect(()=>{const resize=()=>{setColumns(desktopAlbumColumns(innerWidth));setPageSize(desktopAlbumPageSize(innerWidth,innerHeight));};resize();window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize);},[]);
 const [albumVersion,setAlbumVersion]=useState(0),[online,setOnline]=useState(true),[recoverable,setRecoverable]=useState(0);
 useEffect(()=>{const update=()=>{setOnline(navigator.onLine);setRecoverable(unfinishedUploads());};update();window.addEventListener('online',update);window.addEventListener('offline',update);return()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update);};},[]);
 const [jobs,setJobs]=useState<UploadJob[]>([]);const processing=useRef(false),activeUpload=useRef<AbortController|null>(null),mounted=useRef(true);
 const [items,setItems]=useState<Memory[]>([]),[hasMore,setHasMore]=useState(false),[loading,setLoading]=useState(false),[loadError,setLoadError]=useState(''),[filter,setFilter]=useState('all'),[viewId,setViewId]=useState<string|null>(null),[selected,setSelected]=useState<string[]>([]),[selecting,setSelecting]=useState(false),[zipping,setZipping]=useState(false),[uploading,setUploading]=useState(false),[progress,setProgress]=useState(''),[caption,setCaption]=useState(''),[details,setDetails]=useState(false);
 const overview=scope==='all'&&moment==='wedding'&&!selecting;
 const [claiming,setClaiming]=useState(false);
 const loadRequest=useRef<AbortController|null>(null);
 const file=useRef<HTMLInputElement>(null),form=useRef<HTMLDialogElement>(null),localUrls=useRef<string[]>([]);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;activeUpload.current?.abort('navigation');loadRequest.current?.abort();localUrls.current.forEach(u=>URL.revokeObjectURL(u));};},[]);
 useEffect(()=>{
  if(!active){setDetails(false);setViewId(null);setEditing(null);}
  else if(details)form.current?.showModal();
 },[active,details]);
 useEffect(()=>{
  setPageIndex(0);
  setSelected([]);
  setViewId(null);
  if(scope!=='all' && scope!=='mine')return;
  if(!demo){setItems([]);setHasMore(false);setTotal(null);advance.current=false;}
  void load();
  return ()=>{loadRequest.current?.abort();setLoading(false);};
 },[scope,personAlbum?.id,moment,filter,identity.current?.id,demo,overview]);
 function changeScope(next:string, album:{id:string;name:string}|null=null) {
  setScope(next);
  setPersonAlbum(album);
  setSelecting(false);
  setSelected([]);
  setMoment('all');
  setFilter('all');
  setFiltersOpen(false);
 }
 const [total,setTotal]=useState<number|null>(null);
 const changed=useRef(false),advance=useRef(false);
 const loadLatest=useRef<(more?:boolean)=>Promise<boolean|undefined>>(async()=>false);
 loadLatest.current=load;
 async function load(more=false){if(demo){loadRequest.current?.abort();setLoadError('');setLoading(false);setHasMore(false);return true;}if(scope!=='all'&&scope!=='mine')return false;loadRequest.current?.abort();const controller=new AbortController();loadRequest.current=controller;setLoading(true);setLoadError('');try{const r=await requestJSON(albumQuery({offset:more?items.length:0,scope:overview?'chapters':scope==='mine'?'mine':'all',member:personAlbum?.id||'',moment,kind:filter}),{signal:controller.signal});if(controller.signal.aborted||!mounted.current)return false;setTotal(Number.isInteger(r.total)?r.total:null);setItems(a=>more?mergeMemories(a,r.items||[]):r.items||[]);setHasMore(!!r.hasMore);return true;}catch(e){if(!controller.signal.aborted&&mounted.current)setLoadError((e as Error).message);return false;}finally{if(!controller.signal.aborted&&mounted.current)setLoading(false);}}
 const pending=jobs.some(j=>j.status==='queued'||j.status==='uploading'||j.status==='paused');
 useEffect(()=>{onBusyChange?.(pending);const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue='';};if(pending)window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[pending,onBusyChange]);
 useEffect(()=>()=>{onBusyChange?.(false);},[]);

 const filtered=items.filter(m=>(filter==='all'||m.mime.startsWith(filter+'/'))&&matchesMoment(moment,m.moment)&&(scope!=='mine'||m.member_id===identity.current?.id)&&(!personAlbum||m.member_id===personAlbum.id)&&(scope==='mine'||!m.hidden));const page=albumPage(filtered,pageIndex,overview?0:pageSize),displayed=page.items as Memory[];const viewable=filtered.filter(m=>!m.requiresInvitation);
 const index=viewable.findIndex(m=>m.id===viewId),viewing=viewable[index];
 const count=total??filtered.length;
 const isWedding=moment==='wedding'||weddingMoments.includes(moment);
 const shortDate=(date:string)=>date&&Number.isFinite(Date.parse(date))?new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'short',timeZone:'Europe/Madrid'}).format(new Date(date+'T12:00Z')).replace('.',''):'';
 useEffect(()=>{if(advance.current&&!loading){advance.current=false;if(viewable[index+1])setViewId(viewable[index+1].id);}},[loading,items]);

 async function nextPage(){
  if(needsAlbumBatch(page.page,pageSize,filtered.length,hasMore) && !await load(true))return;
  setPageIndex(page.page+1);
 }
 function step(direction:number){
  if(direction>0&&index===viewable.length-1&&hasMore){if(!loading){advance.current=true;void load(true);}return;}
  if(viewable.length)setViewId(viewable[(index+direction+viewable.length)%viewable.length].id);
 }
 function toggle(id:string){if(!selected.includes(id)&&selected.length>=MAX_SELECTION){notify('Puedes descargar hasta 30 recuerdos por tanda. Abre los vídeos largos por separado.');return;}setSelected(a=>toggleMemorySelection(a,id));}
 async function downloadSelection(){const memories=items.filter(m=>selected.includes(m.id)&&!m.requiresInvitation).map(m=>m.copyOnly?{...m,size:0,name:m.name.replace(/\.[^.]*$/,'')+'.jpg'}:m).map(m=>({...m,zipPath:zipGrouping==='flat'?undefined:groupedMemoryName(m,zipGrouping)}));setZipping(true);try{const {makeMemoryZip}=await import('../lib/zip.mjs');const zip=await makeMemoryZip(memories,(m:Memory)=>fetchOriginal(m),(n:number,total:number)=>setProgress('Preparando '+n+' de '+total));const blob=URL.createObjectURL(zip);const a=document.createElement('a');a.href=blob;a.download='recuerdos-andrea-alberto.zip';a.click();setTimeout(()=>URL.revokeObjectURL(blob),60000);notify('Descarga preparada.');}catch(e){notify((e as Error).message);}finally{setZipping(false);setProgress('');}}
 function patchJob(id:string,patch:Partial<UploadJob>){if(mounted.current)setJobs(a=>a.map(j=>j.id===id?{...j,...patch}:j));}
 useEffect(()=>{if(processing.current||!online)return;const job=jobs.find(j=>j.status==='queued');if(!job){setUploading(false);if(changed.current){changed.current=false;setAlbumVersion(v=>v+1);void loadLatest.current();}return;}processing.current=true;setUploading(true);const controller=new AbortController();activeUpload.current=controller;patchJob(job.id,{status:'uploading'});(async()=>{try{
   const slot=job.moment==='auto'?await detectMoment(job.file,config):job.moment;
   if(controller.signal.aborted)throw new DOMException('Cancelada','AbortError');
   patchJob(job.id,{moment:slot});
   if(demo){const src=URL.createObjectURL(job.file);localUrls.current.push(src);setItems(a=>[{id:crypto.randomUUID(),name:job.file.name,mime:job.file.type,size:job.file.size,author:job.author||'Tu recuerdo',member_id:job.memberId,moment:slot,own:job.memberId===identity.current?.id,likes:0,liked:false,caption:job.caption,approved:1,created:new Date().toISOString(),src,sample:true},...a]);patchJob(job.id,{status:'done',progress:100,message:'Prueba local · no se ha subido'});}else{const result=await uploadMemory(job.file,job.author,p=>patchJob(job.id,{progress:p}),job.caption,{signal:controller.signal,memberId:job.memberId,moment:slot,onStage:message=>patchJob(job.id,{message})});patchJob(job.id,{status:result.duplicate?'duplicate':'done',progress:100,message:result.duplicate?'Ya estaba en el álbum':'Compartido · '+momentLabel(slot)});changed.current=true;}}catch(e){patchJob(job.id,{status:controller.signal.aborted?(controller.signal.reason==='pause'?'paused':'cancelled'):'error',message:controller.signal.aborted?(controller.signal.reason==='pause'?'En pausa. Puedes continuar cuando quieras.':'Cancelado'):(e as Error).message});}finally{processing.current=false;activeUpload.current=null;if(mounted.current){setJobs(a=>[...a]);setRecoverable(unfinishedUploads());}}})();},[jobs,online]);
 function upload(files:FileList|null){if(!files)return;if(!identity.current){setDetails(true);notify('Abre tu álbum para añadir recuerdos.');return;}const batch=person.invitation?100:60;if(files.length>batch)notify('Se han añadido los primeros '+batch+' archivos. Puedes elegir el resto después.');const incoming=Array.from(files).slice(0,batch).map(original=>{const info=mediaFileInfo(original,person.albumVideoLimit);const f=info.valid&&original.type!==info.mime?new File([original],original.name,{type:info.mime,lastModified:original.lastModified}):original;return {id:crypto.randomUUID(),file:f,author:identity.current!.name,memberId:identity.current!.id,moment:uploadMoment,caption,status:info.error?'error' as const:'queued' as const,progress:0,message:info.error,validationError:info.error,previewHint:info.hint};});setJobs(a=>mergeUploadJobs(a,incoming));setCaption('');setUploadMoment('auto');if(file.current)file.current.value='';}

 async function saveMemory(changes:{moment:string;caption:string;hidden:boolean}){
  if(!editing)return;
  if(!demo)await albumRequest('album/media/'+editing.id,'PATCH',changes);
  if(!mounted.current)return;
  const moved=!matchesMoment(moment,changes.moment);
  // A filtered server page must lose this row as well as its thumbnail.
  // The next page is requested using the remaining row count as its offset.
  if(moved&&!demo){
   setItems(rows=>rows.filter(m=>m.id!==editing.id));
   setTotal(n=>n===null?null:Math.max(0,n-1));
   setSelected(ids=>ids.filter(id=>id!==editing.id));
   if(hasMore&&items.length===1)void loadLatest.current();
  }else{
   setItems(rows=>rows.map(m=>m.id===editing.id?{...m,...changes}:m));
  }
  setAlbumVersion(v=>v+1);
  notify(moved?'Recuerdo movido a «'+momentLabel(changes.moment)+'».':'Recuerdo actualizado. El original se conserva.');
 }
 async function report(id:string,reason:string){if(demo){notify('Aviso de prueba: no se ha enviado.');return;}try{await requestJSON('/api/media/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,reason})});}catch(error){notify((error as Error).message);throw error;}notify('Aviso enviado a los novios.');}
 async function claim(){
  const target=identity.current;
  if(!target||!confirm('¿Pasar a '+target.name+' los recuerdos que subiste con el QR en este navegador? Se conservarán también los ocultos.'))return;
  setClaiming(true);
  try{
   const r=await albumRequest('album/claim','POST',{memberId:target.id});
   await identity.reload();setAlbumVersion(v=>v+1);await loadLatest.current();notify('Recuerdos trasladados a tu álbum: '+r.count+'.');
  }catch(e){notify((e as Error).message);}finally{setClaiming(false);}
 }
 const tile=(m:Memory,i:number)=><article key={m.id} className={'memory memory-'+i%5+(selected.includes(m.id)?' memory-selected':'')}><button className="memory-preview" aria-pressed={selecting?selected.includes(m.id):undefined} aria-label={(selecting?'Seleccionar ':'Ver ')+m.name} onClick={()=>m.requiresInvitation?notify('Abre tu invitación personal para ver este vídeo.'):selecting?toggle(m.id):setViewId(m.id)}>{m.mime.startsWith('video/')?<div className="video-tile">{m.requiresInvitation?<div className="video-placeholder"><Play size={22}/><span>Con invitación</span></div>:m.thumbnail_ready?<><img decoding="async" src={url(m)+'?thumb=1'} alt={m.caption||m.name} loading="lazy"/><Play size={40}/></>:<div className="video-placeholder"><Play size={28}/><span>Vídeo<br/>{m.size<1048576?Math.max(1,Math.round(m.size/1024))+' kB':(m.size/1048576).toLocaleString('es-ES',{maximumFractionDigits:1})+' MB'}</span></div>}</div>:<div className="memory-image"><AlbumThumbnail src={!m.src?url(m)+'?thumb=1':url(m)} alt={m.caption||'Recuerdo de la boda'}/></div>}</button>{scope==='mine'&&m.member_id===identity.current?.id&&<div className="memory-owner-actions">{m.hidden&&<small>Oculto</small>}<button className="icon-btn" aria-label={'Editar mi recuerdo '+m.name} onClick={()=>setEditing(m)}><PenLine size={16}/></button></div>}{selecting&&!m.requiresInvitation&&<label className="memory-check"><input type="checkbox" aria-label={'Seleccionar '+m.name} checked={selected.includes(m.id)} onChange={()=>toggle(m.id)}/><Check size={15}/></label>}</article>;
 return <section className={'gallery-scene content-scene hb-gallery album-simple '+styles.albumPage}>
  <header className="story-album-lead" data-reveal="letter">
    <img src="/assets/papel/camara.webp" width="328" height="328" alt="" loading="lazy" decoding="async"/>
    <div><h1 className="story-heading">Nuestros recuerdos</h1><p>La boda a través de vuestros ojos.</p></div>
    <div className="story-album-actions">
      <button className="story-action" onClick={()=>setDetails(true)}><Plus size={16}/>{pending?'Añadir más recuerdos':'Subir fotos y vídeos'}</button>
      {person.admin&&!demo&&<button className="story-next" aria-label="Compartir QR" onClick={async()=>{try{
       const p=await api('admin/album-pass');
       if(!p.enabled||!p.token||p.expiresAt&&Date.parse(p.expiresAt)<=Date.now()){notify('Activa el QR en el panel de invitados.');return;}
       showQr({url:location.origin+'/album#album='+encodeURIComponent(p.token),title:'El álbum de Andrea y Alberto'});
      }catch(e){notify((e as Error).message);}}}><QrCode size={16}/> QR</button>}
    </div>
  </header>
  {person.preview&&<button className="underline-link" onClick={async()=>{try{const r=await api('preview');showQr({url:location.origin+'/#preview='+encodeURIComponent(r.token)+'&view=gallery',title:'QR de prueba del álbum'});}catch(e){notify((e as Error).message);}}}>Probar el QR en otro móvil <QrCode size={15}/></button>}
  <div className={styles.albumBand}>
    <nav className={styles.albumNav} aria-label="Organizar los recuerdos">
      {[['all','Galería'],['mine','Mi álbum'],['people','Personas'],['challenges','Retos']].map(([id,label])=><button key={id}
        aria-current={scope===id?'page':undefined} onClick={()=>changeScope(id)}>{label}</button>)}
    </nav>
    <button className={styles.refreshButton} aria-label="Actualizar álbum" disabled={loading||uploading} onClick={()=>{setSelected([]);setPageIndex(0);setAlbumVersion(v=>v+1);void load();}}><RotateCcw size={16}/></button>
  </div>
  <div hidden={scope!=='people'}><PeopleAlbums refresh={albumVersion} active={active&&scope==='people'} demo={demo} localItems={items.filter(m=>!m.hidden)} onPick={(id,name)=>changeScope('all',{id,name})}/></div><div hidden={scope!=='challenges'}>{person.invitation&&!identity.current&&<AlbumIdentityControl identity={identity} disabled={pending}/>}<AlbumChallenges visible={active&&scope==='challenges'} refresh={albumVersion} invited={!!person.invitation} demo={demo} member={identity.current} canVote={!!person.invitation&&!!identity.current?.verified} localItems={items} notify={notify}/></div>{!online&&<p className="album-connection-note" role="status">Sin conexión. Los archivos elegidos esperan en esta pestaña.</p>}{recoverable>0&&jobs.length===0&&<p className="album-recovery-note">Hay subidas sin terminar en este navegador. Vuelve a elegir los mismos archivos para recuperarlas.</p>}{jobs.length>0&&<UploadQueue jobs={jobs} online={online} demo={demo} onAdd={()=>setDetails(true)} onPause={()=>{setJobs(rows=>rows.map(j=>j.status==='queued'?{...j,status:'paused',message:'En pausa.'}:j));activeUpload.current?.abort('pause');}} onContinue={()=>setJobs(rows=>rows.map(j=>j.status==='paused'?{...j,status:'queued',progress:0,message:''}:j))} onRetry={()=>setJobs(rows=>rows.map(j=>j.status==='error'&&!j.validationError?{...j,status:'queued',progress:0,message:''}:j))} onClear={()=>setJobs(rows=>rows.filter(j=>!['done','duplicate','cancelled'].includes(j.status)))} onCancel={async j=>{if(j.status==='uploading'){activeUpload.current?.abort();return;}if(j.status==='paused'){try{await discardUpload(j.file,j.memberId);}catch(e){notify((e as Error).message);return;}}patchJob(j.id,{status:'cancelled',message:'Cancelado'});setRecoverable(unfinishedUploads());}} onResume={j=>patchJob(j.id,{status:'queued',progress:0,message:''})} onPauseFile={()=>activeUpload.current?.abort('pause')} onRemove={id=>setJobs(rows=>rows.filter(j=>j.id!==id))}/>}<div hidden={scope!=='all'&&scope!=='mine'}>{personAlbum&&<div className="album-person-heading"><button className="underline-link" onClick={()=>changeScope('people')}><ArrowLeft size={15}/> Todos los álbumes</button><h2>{personAlbum.name}</h2></div>}{scope==='mine'&&<div className="album-mine-heading"><div><p>Tus fotos y vídeos se ven en la galería salvo que los ocultes.</p><h2>Mi álbum</h2></div>{(!identity.current||identity.choices.length>1)?<AlbumIdentityControl identity={identity} disabled={pending}/>:identity.ready&&<span className="album-invitation-linked"><Check size={14}/>{identity.current?.verified?'Vinculado a tu invitación':'Tu álbum está preparado'}</span>}</div>}
  {scope==='mine'&&identity.canClaim&&identity.current?.verified&&<button type="button" className="outline-btn" disabled={claiming||pending} onClick={claim}>Reunir mis subidas del QR en este álbum</button>}
  <nav className="album-dates" aria-label="Días de la celebración">
   {[[ 'all','Todos',''],['prewedding','Preboda',shortDate(config.prewedding?.date)],['wedding','La boda',shortDate(config.date)],['other','Otros','']].map(([value,label,date])=>
    <button key={value} aria-pressed={value==='wedding'?isWedding:moment===value} aria-label={value==='all'?'Todos los días':label} onClick={()=>setMoment(value)}>{label}{date&&<small>{date}</small>}</button>)}
  </nav>
  {isWedding&&!overview&&<div className="album-moments" role="group" aria-label="Momentos de la boda">
   {['wedding',...weddingMoments].map(id=><button key={id} aria-pressed={id===moment} onClick={()=>setMoment(id)}>{id==='wedding'?'Resumen':momentLabel(id)}</button>)}
  </div>}
  {person.albumGuest&&<p className="album-access-note">Entra con tu invitación para votar en los retos y ver los vídeos de otros invitados.</p>}
  <div className={styles.galleryControls}>
    <div className={styles.typeFilter} role="group" aria-label="Filtrar recuerdos">
      {[['all','Todo'],['image','Fotos'],['video','Vídeos']].map(([value,label])=><button key={value} aria-pressed={filter===value} onClick={()=>{setFilter(value);setViewId(null);}}>{label}</button>)}
    </div>
    <span className={styles.memoryCount} aria-live="polite">{demo?'Archivos de prueba':loading?'Cargando…':count+' '+(count===1?'recuerdo':'recuerdos')+(hasMore&&total===null?' o más':'')}</span>
    <button hidden={selecting} className={styles.galleryOptions} aria-label="Opciones de la galería" data-filtered={moment!=='all'} aria-expanded={filtersOpen} aria-controls={filtersOpen?'gallery-options':undefined} onClick={()=>setFiltersOpen(v=>!v)}><SlidersHorizontal size={16}/> <span>Opciones</span></button>
  </div>
  {filtersOpen&&!selecting&&<div className={styles.optionsPanel} id="gallery-options">
    <label>Momento <select aria-label="Filtrar por momento de la boda" value={moment} onChange={e=>setMoment(e.target.value)}><option value="wedding">Toda la boda</option>{ALBUM_MOMENTS.map(([id,label]:string[])=><option key={id} value={id}>{label}</option>)}</select></label>
    <button className={styles.textLink} disabled={!displayed.length&&!selecting} onClick={()=>{setSelecting(!selecting);setSelected([]);setFiltersOpen(false);}}>Seleccionar recuerdos <Check size={15}/></button>
    {scope==='mine'&&<small>Los recuerdos ocultos solo los podéis gestionar tú y los novios.</small>}
  </div>}
  {selecting&&<div className="selection-bar" role="group" aria-label="Descarga de recuerdos"><button onClick={()=>setSelected(displayed.filter(m=>!m.requiresInvitation).slice(0,30).map(m=>m.id))}>Seleccionar esta página</button><span>{selected.length} {selected.length===1?'seleccionado':'seleccionados'}</span><button className="solid-btn" disabled={!selected.length||zipping} onClick={downloadSelection}><Download size={16}/>{zipping?progress:'Descargar ZIP'}</button><label>Organizar ZIP<select aria-label="Organizar descarga ZIP" value={zipGrouping} onChange={e=>setZipGrouping(e.target.value)}><option value="person">Por persona</option><option value="moment">Por momento</option><option value="flat">Sin carpetas</option></select></label><small>Hasta 100 MB por tanda. Descarga los vídeos más grandes desde el visor.</small><button className="small-link" onClick={()=>{setSelected([]);setSelecting(false);}}>Cancelar selección</button></div>}
 {loadError&&<div className="album-error" role="alert"><p>{loadError}</p><button className="outline-btn" onClick={()=>load()}>Volver a intentarlo <RotateCcw size={16}/></button></div>}{loading&&!filtered.length?<div className="album-loading-state" role="status"><Loader2 className="spin" size={20}/><span>Abriendo los recuerdos…</span></div>:loadError&&!filtered.length?null:filtered.length?overview?<div className="album-chapters">
  {weddingMoments.map(id=>{
   const cover=filtered.filter(row=>row.moment===id).slice(0,3);
   if(!cover.length)return null;
   return <section key={id}><header><h2>{({ceremony:'La ceremonia',cocktail:'El cóctel',dinner:'La cena',party:'La fiesta'} as Record<string,string>)[id]}</h2>
    <button onClick={()=>setMoment(id)} aria-label={'Ver todo · '+momentLabel(id)}>Ver todo <ArrowUpRight size={14}/></button></header>
    <div className="photo-wall chapter-cover" data-items={cover.length}>{cover.map(tile)}</div>
   </section>;
  })}
 </div>:<div className="photo-wall" aria-busy={loading} style={columns?{gridTemplateColumns:'repeat('+columns+',minmax(0,1fr))'}:undefined}>{displayed.map(tile)}</div>:<div className="empty-album"><Camera size={45}/><h2>{moment!=='all'?'Todavía no hay recuerdos de este momento.':scope==='mine'?'Aquí estarán tus recuerdos.':albumEmptyMessage(filter)}</h2><p>{moment!=='all'||filter!=='all'?'Prueba con otro filtro o comparte un recuerdo.':scope==='mine'?'Aquí puedes organizar tus fotos y vídeos.':'Las fotos y los vídeos que compartas aparecerán aquí y en tu álbum.'}</p><button className="outline-btn" onClick={()=>setDetails(true)}><Plus size={17}/> Añadir un recuerdo</button></div>}{!overview&&pageSize>0&&filtered.length>0&&(page.count>1||hasMore)&&<nav className="album-pagination" aria-label="Páginas del álbum"><button className="outline-btn" disabled={loading||page.page===0} onClick={()=>setPageIndex(page.page-1)}><ArrowLeft size={15}/> Anterior</button><span aria-live="polite">Página {page.page+1}{!hasMore?' de '+page.count:''}</span><button className="outline-btn" disabled={loading||page.page===page.count-1&&!hasMore} onClick={()=>void nextPage()}>Siguiente <ArrowRight size={15}/></button></nav>}{!pageSize&&hasMore&&<button className="outline-btn album-load-more" disabled={loading} onClick={()=>load(true)}>{loading?'Cargando…':'Cargar más recuerdos'}<Plus size={16}/></button>}</div>{editing&&<EditAlbumMemory item={editing} onClose={()=>setEditing(null)} onSave={saveMemory}/>}<input ref={file} className="album-file-input" type="file" hidden multiple accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/heic,image/heif,video/mp4,video/webm,video/quicktime,.jpg,.jpeg,.png,.webp,.gif,.avif,.heic,.heif,.mp4,.mov,.webm" onChange={e=>upload(e.target.files)}/>{viewing&&<MemoryViewer item={viewing} items={viewable} index={index} onPick={setViewId} onStep={step} onClose={()=>setViewId(null)} onReport={report}/>}{details&&<dialog ref={form} className="modal" aria-label="Compartir recuerdos" onCancel={e=>{e.preventDefault();setDetails(false);}}><button className="close icon-btn" aria-label="Cerrar" onClick={()=>setDetails(false)}><X/></button><div className="modal-content"><Camera/><h2>Compartir<br/><em>recuerdos.</em></h2><p>Los novios recibirán tus originales. Comparte solo recuerdos que puedan ver y descargar los demás invitados.</p><form onSubmit={e=>{e.preventDefault();if(!identity.current){notify('Espera a que se abra tu álbum o indica quién comparte las fotos.');return;}setDetails(false);file.current?.click();}}><AlbumIdentityControl identity={identity} disabled={pending}/><label>¿En qué momento se hicieron?<select value={uploadMoment} onChange={e=>setUploadMoment(e.target.value)}><option value="auto">Automático · por fecha y hora</option>{ALBUM_MOMENTS.slice(1).map(([id,label]:string[])=><option key={id} value={id}>{label}</option>)}</select></label>{uploadMoment==='auto'&&<small>Si la fecha no coincide, irá a «Otros». Puedes cambiar el momento en Mi álbum.</small>}<details className="upload-caption-details"><summary>Añadir un pie de foto (opcional)</summary><label>Pie de foto para estos archivos<textarea rows={3} maxLength={300} value={caption} onChange={e=>setCaption(e.target.value)} placeholder="Ese momento que no queremos olvidar…"/></label></details><p className="upload-hint">{longVideos?'Fotos de hasta 50 MB y vídeos de hasta 2 GB.':'Hasta 50 MB por archivo.'} Puedes añadir más fotos o vídeos mientras se suben los anteriores.</p><details className="upload-format-guide"><summary>Formatos admitidos y ayuda</summary><p>Fotos: JPG, PNG, WebP, GIF, AVIF y HEIC/HEIF. Vídeos: MP4, MOV y WebM.</p><p>HEIC y algunos vídeos MOV pueden subirse aunque tu navegador no muestre una miniatura. El archivo original se conserva.</p><p>Si el formato no está admitido, exporta una copia como JPG/PNG o MP4/MOV. Si supera el límite, conserva el original y contacta con los novios. Mantén esta página abierta hasta que termine la cola. Si la cierras, vuelve a seleccionar los mismos archivos. Una transferencia interrumpida puede tener que reenviarse desde el principio.</p></details><button className="solid-btn" type="submit" disabled={!identity.ready||identity.busy||!identity.current}>Elegir fotos y vídeos <Plus size={18}/></button></form></div></dialog>}</section>;
}
