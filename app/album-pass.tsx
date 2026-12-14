'use client';
import {useEffect,useState} from 'react';
import {QrCode,RefreshCw,LockKeyhole} from 'lucide-react';
import {madridMidnight} from './config';
import {requestJSON} from '../lib/http.mjs';

type Pass={configured:boolean;enabled:boolean;expiresAt?:string;token?:string};
const madridDay=(d:Date)=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid'}).format(d);
export default function AlbumPassPanel({date,showQr}:{date:string;showQr:(v:{url:string;title:string})=>void}){
 const [pass,setPass]=useState<Pass|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [end,setEnd]=useState(()=>madridDay(new Date(Math.max(Date.now(),Date.parse(date+'T12:00Z'))+90*86400000)));
 async function update(method='GET',enabled=true,signal?:AbortSignal){
  if(method==='POST'&&pass?.configured&&!confirm('El QR impreso y los accesos anteriores por QR dejarán de funcionar. ¿Crear uno nuevo?'))return;
  setBusy(true);setError('');
  try{
   const next=await requestJSON('/api/admin/album-pass',{method,signal,headers:{'Content-Type':'application/json'},
    body:method==='GET'?undefined:JSON.stringify({enabled,rotate:!!pass?.configured,expiresAt:enabled?new Date(madridMidnight(end,1)-1).toISOString():pass?.expiresAt})});
   if(signal?.aborted)return;
   setPass(next);if(next.expiresAt)setEnd(madridDay(new Date(next.expiresAt)));
  }catch(e){if(!signal?.aborted)setError((e as Error).message);}
  finally{if(!signal?.aborted)setBusy(false);}
 }
 useEffect(()=>{const c=new AbortController();void update('GET',true,c.signal);return()=>c.abort();},[]);
 const valid=pass?.enabled&&pass?.token&&(!pass.expiresAt||Date.parse(pass.expiresAt)>Date.now());
 const changed=pass?.expiresAt&&madridDay(new Date(pass.expiresAt))!==end;
 const unavailable=busy||!end||madridMidnight(end,1)<=Date.now();
 return <div className="admin-card share-card table-pass">
  <QrCode size={28}/><h2>El QR de las mesas</h2>
  <p>Permite subir recuerdos y ver fotos sin abrir la invitación. Para votar o ver vídeos de otras personas hace falta la invitación personal.</p>
  {error&&<p role="alert">{error}</p>}
  {!pass?<button className="outline-btn" disabled={busy} onClick={()=>update()}>{busy?'Consultando…':'Volver a consultar'}</button>:<>
   <strong role="status">{!pass.configured?'Sin crear':!pass.enabled?'Desactivado':valid?'Activo hasta el '+new Date(pass.expiresAt!).toLocaleDateString('es-ES',{timeZone:'Europe/Madrid'}):'Caducado'}</strong>
   <label>Último día de acceso por QR<input type="date" value={end} onChange={e=>setEnd(e.target.value)}/></label>
   {valid&&<button type="button" className="outline-btn" disabled={busy} onClick={()=>showQr({url:location.origin+'/album#album='+encodeURIComponent(pass.token!),title:'Recuerdos de la boda'})}><QrCode size={18}/> Ver / descargar QR del álbum</button>}
   {(!pass.configured||!valid||changed)&&<button className="solid-btn" disabled={unavailable} onClick={()=>update(pass.configured?'PATCH':'POST')}>{!pass.configured?'Crear QR del álbum':valid?'Guardar fecha':'Activar QR'}</button>}
   {valid&&<button className="small-link" disabled={busy} onClick={()=>update('PATCH',false)}><LockKeyhole size={14}/> Desactivar acceso por QR</button>}
   {pass.configured&&<button className="small-link" disabled={unavailable} onClick={()=>update('POST')}><RefreshCw size={14}/> Sustituir por otro QR</button>}
  </>}
 </div>;
}
