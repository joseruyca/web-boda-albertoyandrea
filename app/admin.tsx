"use client";
import {useState,useEffect,useRef,type FormEvent} from 'react';
import {ArrowLeft,ArrowRight,ArrowUpRight,Check,Copy,Download,Eye,Loader2,LockKeyhole,LogOut,Plus,QrCode,RotateCcw,X} from 'lucide-react';
import Reminder from './reminder';
import AlbumChallengesAdmin from './album-challenges-admin';
import {selectInvitations,invitationActivity,deliveryStage} from '../lib/invitation-workflow.mjs';
import type {WeddingConfig} from './config';
import type {Answer} from './rsvp';
import {InvitationEditor,BackupPanel,ReportsPanel} from './admin-care';
import ExperienceSettings from './experience-settings';
import GiftSettings from './gift-settings';
import {OrganizerOverview,CateringPanel,DietarySummary,downloadText} from './organizer';
import {csvDocument,guestRows} from '../lib/guests.mjs';
import {MENU_LABELS} from '../lib/rsvp.mjs';
import {parseInvitationsCSV,invitationFields,invitationMessage} from '../lib/invitations.mjs';
import {requestJSON} from '../lib/http.mjs';
type Person={admin:boolean};
type View='invitation';
type Media={hidden?:boolean;thumbnail_ready?:boolean;id:string;name:string;mime:string;size:number;author:string;approved:number;created:string;src?:string;sample?:boolean};
const mediaUrl=(m:Media)=>m.src||'/api/file/'+m.id;
async function api(path:string,method='GET',data?:unknown):Promise<any>{return requestJSON('/api/'+path,{method,headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined});}
type AdminInv={id:string;label:string;guests:string[];response:Answer|null;revoked:boolean;token?:string;phone?:string;sent_at?:string;opened_at?:string;updated_at?:string;created_at?:string};
export default function Admin({person,config,onRefresh,notify,showQr,onGo}:{person:Person;config:WeddingConfig;onRefresh:()=>Promise<Person>;notify:(s:string)=>void;showQr:(q:{url:string;title:string})=>void;onGo:(v:View)=>void}) {
 const [mediaMore,setMediaMore]=useState(false),[loadingMore,setLoadingMore]=useState(false);
 const [mediaError,setMediaError]=useState(''),[inviteError,setInviteError]=useState('');
 const loadId=useRef(0);
 const [adminLoading,setAdminLoading]=useState(true),[adminError,setAdminError]=useState('');
 const [reminder,setReminder]=useState<(AdminInv&{token:string;initial?:boolean})|null>(null),[guestSort,setGuestSort]=useState('updated');
 const [editing,setEditing]=useState<AdminInv|null>(null),[guestFilter,setGuestFilter]=useState('active');
 const [key,setKey]=useState('');const [tab,setTab]=useState('overview');const [invitations,setInvitations]=useState<AdminInv[]>([]);const [media,setMedia]=useState<Media[]>([]);const [draft,setDraft]=useState(config);const [names,setNames]=useState('');const [label,setLabel]=useState('');const [share,setShare]=useState('');const [busy,setBusy]=useState(false);const [search,setSearch]=useState('');const [phone,setPhone]=useState('');const [bulk,setBulk]=useState('');const [showImport,setShowImport]=useState(false);
 async function load(){
  const id=++loadId.current;
  setAdminLoading(true);setAdminError('');setMediaError('');setLoadingMore(false);
  const [list,feed]=await Promise.allSettled([api('admin/invitations'),api('album/feed?scope=admin')]);
  if(id!==loadId.current)return;
  if(list.status==='fulfilled'){
   const rows:AdminInv[]=list.value.items;
   setInvitations(rows);
   // A previous link can become invalid in this or another organizer session.
   setShare(link=>rows.some(i=>!i.revoked&&i.token&&link===location.origin+'/#i='+i.token)?link:'');
  }else{
   setShare('');setInvitations([]);
   setAdminError('No se pudieron cargar las invitaciones. '+list.reason.message);
  }
  if(feed.status==='fulfilled'){
   setMedia(feed.value.items);setMediaMore(!!feed.value.hasMore);
  }else{
   setMedia([]);setMediaMore(false);
   setMediaError('No se pudo actualizar el álbum. '+feed.reason.message);
  }
  setAdminLoading(false);
 }
 async function loadMoreMedia(){
  if(loadingMore||adminLoading)return;
  const id=loadId.current;setLoadingMore(true);
  try{
   const next=await api('album/feed?scope=admin&offset='+media.length);
   if(id!==loadId.current)return;
   setMedia(rows=>[...new Map([...rows,...next.items].map(m=>[m.id,m])).values()]);
   setMediaMore(!!next.hasMore);
  }catch(e){if(id===loadId.current)notify((e as Error).message);}
  finally{if(id===loadId.current)setLoadingMore(false);}
 }
 useEffect(()=>{
  if(person.admin)void load();
  else{setShare('');setInvitations([]);setMedia([]);setEditing(null);setReminder(null);}
  return()=>{loadId.current++;};
 },[person.admin]);useEffect(()=>{setDraft(config);},[config]);
 async function signIn(e:FormEvent){e.preventDefault();setBusy(true);try{await api('admin/session','POST',{key});setKey('');await onRefresh();}catch(e){notify((e as Error).message);}finally{setBusy(false);}}
 function showActiveList(){
  setGuestFilter('active');setSearch('');setGuestSort('updated');
 }
 async function create(e:FormEvent){
  e.preventDefault();if(busy)return;
  setBusy(true);setInviteError('');setShare('');
  try{
   const fields=invitationFields({label,phone,guests:names.split(/[\n,]/)});
   const r=await api('admin/invitations','POST',fields);
   setShare(location.origin+'/#i='+r.token);
   setNames('');setLabel('');setPhone('');showActiveList();await load();
   notify('Invitación creada. Tienes el enlace en la lista.');
  }catch(e){setInviteError((e as Error).message);}
  finally{setBusy(false);}
 }
 async function update(i:AdminInv,data:Record<string,unknown>){
  if(busy)return;
  setBusy(true);
  if(data.rotate||data.revoked)setShare('');
  try{
   const r=await api('admin/invitations/'+i.id,'PATCH',data);
   if(r.token)setShare(location.origin+'/#i='+r.token);
   await load();
   if(r.token)notify('Enlace renovado. El anterior ya no es válido.');
   if('revoked' in data)notify(data.revoked?'Invitación desactivada. Se conserva la respuesta.':'Invitación reactivada.');
  }catch(e){notify((e as Error).message);}
  finally{setBusy(false);}
 }
 async function save(e:FormEvent){e.preventDefault();setBusy(true);try{await api('admin/config','PUT',draft);await onRefresh();notify('Información de la boda guardada.');}catch(e){notify((e as Error).message);}finally{setBusy(false);}}
 function exportCSV(){const rows=[['Invitación','Invitado','Enlace personal','Teléfono','Enviada','Abierta','Asistencia','Autobús','Menú','Alergias','Intolerancias','Otras indicaciones','Indicaciones anteriores','Mensaje'],...guestRows(invitations).map(r=>{const i=invitations.find(i=>i.id===r.invitationId)!;return [r.label,r.name,i.token?location.origin+'/#i='+i.token:'',r.phone,r.sent?'Sí':'No',r.opened?'Sí':'No',r.attending===null?'Pendiente':r.attending?'Sí':'No',r.bus?'Sí':'No',r.attending?MENU_LABELS[r.diet.menu as keyof typeof MENU_LABELS]:'',r.attending?r.diet.allergies:'',r.attending?r.diet.intolerances:'',r.attending?r.diet.other:'',r.attending?r.legacy:'',i.response?.note||''];})];downloadText(csvDocument(rows),'invitados-boda.csv');}

 const visibleInvitations=selectInvitations(invitations,{filter:guestFilter,query:search,sort:guestSort}) as AdminInv[];
 const active=invitations.filter(i=>!i.revoked);
 const shareOwner=share?active.find(i=>i.token&&share.endsWith('#i='+i.token)):null;
 if(!person.admin)return <section className="admin-scene content-scene"><button className="underline-link" onClick={()=>onGo('invitation')}><ArrowLeft size={16}/> Volver a la invitación</button><div className="admin-login"><LockKeyhole size={35}/><h1>El espacio<br/><em>de los novios.</em></h1><p>El espacio de los novios: invitados, confirmaciones, alimentación y recuerdos.</p><form onSubmit={signIn}><label>Clave privada de organización<input type="password" autoComplete="current-password" value={key} onChange={e=>setKey(e.target.value)} required placeholder="Solo para los novios"/></label><button className="solid-btn" disabled={busy}>{busy?<Loader2 className="spin"/>:'Entrar al panel'}<ArrowUpRight size={18}/></button></form><p className="privacy-note">Los invitados acceden a su invitación mediante su enlace personal.</p></div></section>;
 return <section className="admin-scene content-scene"><div className="admin-title"><div><span className="scene-label">SOLO PARA LOS NOVIOS</span><h1>Los <em>preparativos.</em></h1></div><div><button className="outline-btn" onClick={()=>onGo('invitation')}><Eye size={17}/> Ver invitación</button><button className="small-link" onClick={load}><RotateCcw size={15}/> Actualizar</button><button className="small-link" onClick={async()=>{try{await api('admin/session','DELETE');await onRefresh();}catch(e){notify((e as Error).message);}}}><LogOut size={15}/> Salir</button></div></div><div className="admin-tabs">{[['overview','Resumen'],['guests','Invitados'],['catering','Alimentación'],['settings','La web y el día'],['media','Fotos y vídeos'],['challenges','Retos y premios'],['backup','Copias y recuperación']].map(([id,name])=><button className={tab===id?'active':''} onClick={()=>setTab(id)} key={id}>{name}</button>)}</div>
 {adminLoading&&<p className="admin-loading" role="status"><Loader2 size={17} className="spin"/> Actualizando la organización…</p>}
 {(adminError||mediaError)&&<div className="access-error" role="alert"><p>{[adminError,mediaError].filter(Boolean).join(' ')}</p><button className="outline-btn" onClick={load}>Volver a cargar</button></div>}
 {tab==='overview'&&!adminLoading&&!adminError&&<OrganizerOverview mediaCount={mediaError?null:media.length} mediaHasMore={mediaMore} invitations={invitations} config={config} onGuests={filter=>{setSearch('');setGuestFilter(filter);setTab('guests');}} onCatering={()=>setTab('catering')} onAlbum={()=>setTab('media')}/>}
 {tab==='challenges'&&<AlbumChallengesAdmin notify={notify}/>}
 {tab==='catering'&&!adminLoading&&!adminError&&<CateringPanel invitations={invitations}/>}
 {tab==='guests'&&<><div className="admin-columns"><form className="admin-card" onSubmit={create}><h2>Una invitación, su gente.</h2><p>Crea un enlace por pareja o familia. Solo podrán confirmar las personas que añadas aquí.</p><label>Nombre de la invitación<input value={label} onChange={e=>setLabel(e.target.value)} placeholder="Ej.: Ana + Luis" maxLength={120}/></label><label>Invitados, uno por línea<textarea value={names} onChange={e=>setNames(e.target.value)} placeholder={'Ana García\nLuis Pérez'} required rows={3}/></label><label>Teléfono para WhatsApp (opcional)<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+34 612 345 678" type="tel" maxLength={30}/></label>{inviteError&&<p role="alert" className="access-error">{inviteError}</p>}<button className="solid-btn" disabled={busy}><Plus size={18}/> Crear invitación</button><button type="button" className="underline-link" onClick={()=>setShowImport(!showImport)}>Importar varias invitaciones de una vez <Plus size={14}/></button></form><div className="admin-card share-card"><QrCode size={32}/><h2>Un QR para todos los recuerdos.</h2><p>Para imprimir y colocar en la celebración. Da acceso al álbum y a subir archivos, sin mostrar confirmaciones ni datos personales de los invitados.</p><p className="privacy-note">El álbum es compartido: cualquiera puede ver, subir y descargar recuerdos. El nombre de quien sube no está verificado.</p><button className="outline-btn" onClick={()=>showQr({url:location.origin+'/album',title:'Recuerdos de la boda'})}><QrCode size={18}/> Ver / descargar QR del álbum</button></div></div>{showImport&&<div className="admin-card import-card"><h2>Toda vuestra gente, de una vez.</h2><p>Cread una invitación por persona, pareja o familia. Incluid todos sus nombres: podrán confirmar a cada asistente desde un mismo enlace. El QR del álbum es independiente.</p><p>Pega un CSV con tres columnas separadas por punto y coma: invitación; personas separadas por |; teléfono opcional.</p><textarea rows={6} value={bulk} onChange={e=>setBulk(e.target.value)} placeholder={'invitacion;personas;telefono\nAna y Luis;Ana García|Luis Pérez;+34612345678'}/><button className="solid-btn" disabled={busy||!bulk.trim()} onClick={async()=>{setBusy(true);setShare('');try{const items=parseInvitationsCSV(bulk);await api('admin/invitations','POST',{items});setBulk('');setShowImport(false);showActiveList();await load();notify(items.length+' invitaciones creadas, cada una con su enlace.');}catch(e){notify((e as Error).message);}finally{setBusy(false);}}}>Crear invitaciones de la lista <ArrowUpRight size={17}/></button></div>}{share&&<div className="share-result"><div><strong>{shareOwner?.label} · Enlace personal</strong><input readOnly value={share} onFocus={e=>e.target.select()} aria-label="Enlace personal creado"/></div><button className="outline-btn" onClick={async()=>{try{await navigator.clipboard.writeText(share);notify('Enlace copiado.');}catch{notify('Selecciona el enlace y cópialo.');}}}><Copy size={17}/> Copiar</button><button className="icon-btn" onClick={()=>showQr({url:share,title:'Tu invitación personal'})} aria-label="Generar QR de la invitación"><QrCode/></button></div>}<div className="admin-list-heading"><h2>Lista de invitados <small>{active.length} {active.length===1?'invitación activa':'invitaciones activas'}</small></h2><button className="outline-btn" disabled={adminLoading||!!adminError} onClick={exportCSV}><Download size={16}/> Exportar CSV</button></div><div className="invitation-filters"><label>Mostrar<select value={guestFilter} onChange={e=>setGuestFilter(e.target.value)}><option value="active">Invitaciones activas</option><option value="unsent">Pendientes de enviar</option><option value="awaiting">Enviadas o abiertas sin respuesta</option><option value="answered">Respondidas</option><option value="pending">Todas las pendientes de respuesta</option><option value="yes">Con asistentes confirmados</option><option value="no">No asistirán</option><option value="revoked">Desactivadas</option><option value="all">Todas</option></select></label><label>Ordenar<select value={guestSort} onChange={e=>setGuestSort(e.target.value)}><option value="updated">Última actualización</option><option value="oldest">Sin actividad desde hace más tiempo</option><option value="name">Nombre · A–Z</option><option value="created">Creadas recientemente</option></select></label><label>Buscar<input type="search" placeholder="Nombre, invitación o teléfono…" value={search} onChange={e=>setSearch(e.target.value)}/></label></div><p className="invitation-filter-help">Pendientes de enviar: sin envío marcado, apertura ni respuesta. Abrir WhatsApp no marca una invitación como enviada.</p><p className="invitation-results" role="status">{visibleInvitations.length} {visibleInvitations.length===1?'invitación':'invitaciones'} en esta vista</p>{adminError||adminLoading?null:!invitations.length?<div className="admin-empty">Tu lista empieza aquí. Crea la primera invitación arriba.</div>:!visibleInvitations.length?<div className="admin-empty">No hay invitaciones que coincidan con estos filtros.</div>:<div className="invitation-list">{visibleInvitations.map(i=><article key={i.id} className={'invite-row '+(i.revoked?'revoked':'')}><div><h3>{i.label}{!!i.revoked&&<small> DESACTIVADA</small>}</h3><p>{i.guests.join(' · ')}</p><p className="invitation-updated">{invitationActivity(i)?'Última actualización: '+new Date(invitationActivity(i)).toLocaleString('es-ES',{timeZone:'Europe/Madrid',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'Sin actividad registrada'}</p><div className="delivery-status"><span>{i.sent_at?'Marcada como enviada':deliveryStage(i)==='unsent'?'Pendiente de enviar':'Envío sin marcar'}</span><span>{i.opened_at?'Enlace abierto':'Aún sin abrir'}</span></div><span className={'status-label '+(i.response?'answered':'')}>{i.response?i.guests.length===1?(i.response.attending[0]?'Asistirá':'No asistirá'):`Asistentes · ${i.response.attending.filter(Boolean).length} de ${i.guests.length}`:'Por confirmar'}</span>{i.response&&<details><summary>Ver respuesta completa</summary><p>{i.guests.map((g,n)=>`${g}: ${i.response!.attending[n]?'Sí':'No'}`).join(' · ')}</p><DietarySummary response={i.response} guests={i.guests}/><p>Autobús: {i.response.bus?'Interés indicado':'No solicitado'}</p><p>Mensaje: {i.response.note||'—'}</p></details>}</div><div className="invite-actions"><button className="outline-btn" onClick={()=>setEditing(i)}>Editar nombres y contacto</button>{i.token&&!i.revoked&&<><button className="solid-btn copy-invite" disabled={busy} onClick={async()=>{
 const link=location.origin+'/#i='+i.token;
 try{await navigator.clipboard.writeText(invitationMessage(i.label,link,config.names,config.date,i.guests.length));notify('Mensaje de invitación copiado, con su enlace personal.');}
 catch{setReminder({...i,token:i.token!,initial:true});}
}}><Copy size={14}/> Copiar invitación</button><button className="outline-btn" onClick={()=>setReminder({...i,token:i.token!,initial:true})}><ArrowUpRight size={14}/> Preparar WhatsApp</button><button className="small-link" onClick={()=>showQr({url:location.origin+'/#i='+i.token,title:'Invitación de '+i.label})}><QrCode size={14}/> QR personal</button></>}{i.token&&!i.revoked&&deliveryStage(i)==='awaiting'&&<button className="outline-btn reminder-trigger" onClick={()=>setReminder({...i,token:i.token!})}><ArrowUpRight size={15}/> Preparar recordatorio</button>}{!i.revoked&&<><button className="small-link" disabled={busy} onClick={()=>update(i,{sent:!i.sent_at})}>{i.sent_at?'Marcar como no enviada':'Marcar como enviada'}</button><button className="small-link advanced-link" disabled={busy} onClick={()=>{if(confirm('El enlace anterior dejará de funcionar. ¿Crear uno nuevo para esta invitación?'))update(i,{rotate:true});}}><RotateCcw size={14}/> Invalidar y renovar enlace</button></>}<button className="small-link" disabled={busy} onClick={()=>{if(confirm(i.revoked?'¿Reactivar esta invitación?':'¿Desactivar esta invitación? Se conservará su respuesta.'))update(i,{revoked:!i.revoked});}}>{i.revoked?'Reactivar':'Desactivar'}</button></div></article>)}</div>}</>}
 {reminder&&<Reminder initial={reminder.initial} invitation={reminder} config={config} onClose={()=>setReminder(null)}/>}
 {editing&&<InvitationEditor invitation={editing} onDone={load} onClose={()=>setEditing(null)} notify={notify}/>}
 {tab==='backup'&&<BackupPanel notify={notify} onRefresh={()=>{load();onRefresh();}}/>}
 {tab==='settings'&&<form onSubmit={save} className="settings-form"><ExperienceSettings draft={draft} setDraft={setDraft} photos={media}/><div className="admin-card"><h2>Los datos del gran día.</h2><div className="form-grid"><label>Nombres, separados por +<input maxLength={80} value={draft.names} required onChange={e=>setDraft({...draft,names:e.target.value})}/></label><label>Fecha de la boda<input type="date" value={draft.date} required onChange={e=>setDraft({...draft,date:e.target.value})}/></label><label>Fecha límite para confirmar<input type="date" value={draft.deadline} onChange={e=>setDraft({...draft,deadline:e.target.value})}/></label><label>Lugar de la ceremonia<input value={draft.venue} onChange={e=>setDraft({...draft,venue:e.target.value})}/></label><label>Dirección<input value={draft.address} onChange={e=>setDraft({...draft,address:e.target.value})}/></label><label>Enlace de Google Maps<input type="url" pattern="https://.*" maxLength={1000} value={draft.mapUrl} placeholder="https://…" onChange={e=>setDraft({...draft,mapUrl:e.target.value})}/></label></div><label className="check-row"><input type="checkbox" checked={draft.example} onChange={e=>setDraft({...draft,example:e.target.checked})}/><span>Mostrar modo de muestra y datos de ejemplo<small>Desactívalo antes de repartir las invitaciones reales.</small></span></label></div><GiftSettings draft={draft} setDraft={setDraft}/><div className="admin-card"><h2>El ritmo de la celebración.</h2><label className="check-row"><input type="checkbox" checked={draft.scheduleConfirmed} onChange={e=>setDraft({...draft,scheduleConfirmed:e.target.checked})}/><span>Los horarios ya son definitivos</span></label>{draft.timeline.map((t,i)=><div className="timeline-edit" key={i}><label>Hora<input maxLength={20} value={t.time} onChange={e=>setDraft({...draft,timeline:draft.timeline.map((x,j)=>j===i?{...x,time:e.target.value}:x)})}/></label><label>Título<input maxLength={80} value={t.title} onChange={e=>setDraft({...draft,timeline:draft.timeline.map((x,j)=>j===i?{...x,title:e.target.value}:x)})}/></label><label>Detalle<input maxLength={200} value={t.detail} onChange={e=>setDraft({...draft,timeline:draft.timeline.map((x,j)=>j===i?{...x,detail:e.target.value}:x)})}/></label></div>)}</div><button className="solid-btn save-config" disabled={busy}>{busy?<Loader2 className="spin"/>:<Check size={18}/>} Guardar todos los cambios</button></form>}
 {tab==='media'&&<><ReportsPanel notify={notify} onChange={load}/><div className="admin-list-heading"><div><h2>Vuestras mil miradas.</h2><p>Los recuerdos se comparten automáticamente. Aquí podéis descargar originales o retirar un archivo.</p></div><button className="outline-btn" onClick={load}><RotateCcw size={16}/> Actualizar</button></div>{mediaError||adminLoading?null:!media.length?<div className="admin-empty">Aquí aparecerán las fotos y los vídeos cuando los invitados los suban.</div>:<div className="moderation-grid">{media.map(m=><article key={m.id}>{m.mime.startsWith('video/')?<video src={mediaUrl(m)} poster={m.thumbnail_ready?mediaUrl(m)+'?thumb=1':undefined} controls preload="none"/>:<img src={mediaUrl(m)+(m.thumbnail_ready?'?thumb=1':'')} alt={m.name} loading="lazy" decoding="async" onError={e=>{if(e.currentTarget.src.includes('?thumb=1'))e.currentTarget.src=mediaUrl(m);}}/>}<div><strong>{m.author}</strong><p>{m.name} · {(m.size/1024/1024).toFixed(1)} MB</p><small>{m.hidden?'OCULTO · ORIGINAL CONSERVADO':'COMPARTIDO'}</small><div className="moderation-actions"><button className="outline-btn" onClick={async()=>{try{await api('admin/media/'+m.id,'PATCH',{hidden:!m.hidden});setMedia(rows=>rows.map(row=>row.id===m.id?{...row,hidden:!m.hidden}:row));notify(m.hidden?'Recuerdo visible de nuevo.':'Recuerdo oculto. El original se conserva.');}catch(e){notify((e as Error).message);}}}>{m.hidden?'Mostrar de nuevo':'Ocultar'}</button>{!m.approved&&<button className="outline-btn" onClick={async()=>{try{await api('admin/media/'+m.id,'PATCH',{});await load();}catch(e){notify((e as Error).message);}}}><Check size={16}/> Publicar</button>}<a className="icon-btn" href={'/api/file/'+m.id+'?download=1'} download aria-label={'Descargar '+m.name}><Download size={18}/></a><button className="icon-btn" onClick={async()=>{if(!confirm('¿Eliminar definitivamente este archivo?'))return;try{await api('admin/media/'+m.id,'DELETE');await load();}catch(e){notify((e as Error).message);}}} aria-label={'Eliminar '+m.name}><X size={18}/></button></div></div></article>)} </div>}{mediaMore&&!adminLoading&&<button className="outline-btn" disabled={loadingMore} onClick={loadMoreMedia}>{loadingMore?'Cargando…':'Cargar más recuerdos'}</button>}</>}
 </section>;
}
