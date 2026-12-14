'use client';
import {requestJSON} from './http.mjs';
type Plan={id:string;remote?:boolean;chunks?:{number:number;url:string}[];chunkSize?:number;received?:number;token?:string;path?:string;bucket?:string;resumable?:boolean;uploadUrl?:string;thumbnailUploadUrl?:string;duplicate?:boolean;stored?:boolean};
type Options={memberId?:string;moment?:string;signal?:AbortSignal;onStage?:(message:string)=>void};
const prefix='wedding-upload:v3:';
const aborted=()=>new DOMException('Subida interrumpida.','AbortError');
const preserved=(signal?:AbortSignal)=>signal?.reason==='pause'||signal?.reason==='navigation';
async function request(path:string,body:unknown,signal?:AbortSignal){return requestJSON('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal},20000);}
const chunk=6*1024*1024;
async function fingerprint(file:File,signal?:AbortSignal,onStage?:Options['onStage']){
 if(file.size<=chunk)return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer()))).map(b=>b.toString(16).padStart(2,'0')).join('');
 const {sha256}=await import('@noble/hashes/sha2.js');const hash=sha256.create();
 for(let offset=0;offset<file.size;offset+=chunk){
  if(signal?.aborted)throw aborted();
  hash.update(new Uint8Array(await file.slice(offset,offset+chunk).arrayBuffer()));
  if(file.size>50*1024**2)onStage?.('Comprobando el archivo · '+Math.min(100,Math.floor((offset+chunk)*100/file.size))+' %');
 }
 return Array.from(hash.digest()).map(b=>b.toString(16).padStart(2,'0')).join('');
}
const recoveryKey=(digest:string,member?:string)=>prefix+(member?member+':':'')+digest;
function forget(key:string){try{localStorage.removeItem(key);}catch{}}
export function unfinishedUploads(){try{return Object.keys(localStorage).filter(k=>k.startsWith(prefix)).length;}catch{return 0;}}
export async function discardUpload(file:File,memberId?:string){const key=recoveryKey(await fingerprint(file),memberId);let id:string|null=null;try{id=localStorage.getItem(key);}catch{}if(id)await request('media/cancel',{id});forget(key);}
async function delay(ms:number,signal?:AbortSignal){if(signal?.aborted)throw aborted();await new Promise<void>((resolve,reject)=>{const finish=()=>{signal?.removeEventListener('abort',cancel);resolve();};const timer=setTimeout(finish,ms);const cancel=()=>{clearTimeout(timer);signal?.removeEventListener('abort',cancel);reject(aborted());};signal?.addEventListener('abort',cancel,{once:true});});}
async function connected(signal?:AbortSignal,onStage?:Options['onStage']){
 if(signal?.aborted)throw aborted();if(typeof navigator==='undefined'||navigator.onLine!==false)return;
 onStage?.('Sin conexión. Esperando para continuar…');
 await new Promise<void>((resolve,reject)=>{const cleanup=()=>{clearTimeout(timer);window.removeEventListener('online',online);signal?.removeEventListener('abort',cancel);};const online=()=>{cleanup();resolve();};const cancel=()=>{cleanup();reject(aborted());};const timer=setTimeout(()=>{cleanup();reject(Error('Sigue sin haber conexión. Pulsa Reintentar cuando vuelva.'));},120000);window.addEventListener('online',online,{once:true});signal?.addEventListener('abort',cancel,{once:true});if(navigator.onLine)online();});
}
async function put(url:string,body:Blob,onProgress:(percent:number)=>void,signal?:AbortSignal){
 if(signal?.aborted)throw aborted();
 await new Promise<void>((resolve,reject)=>{
  const xhr=new XMLHttpRequest();let settled=false;let stall:ReturnType<typeof setTimeout>;let maximum:ReturnType<typeof setTimeout>;
  const finish=(error?:Error)=>{if(settled)return;settled=true;clearTimeout(stall);clearTimeout(maximum);signal?.removeEventListener('abort',cancel);error?reject(error):resolve();};
  const cancel=()=>{finish(aborted());xhr.abort();};
  const inactive=()=>{finish(Error('La transferencia se ha detenido. Puedes reintentar el archivo.'));xhr.abort();};
  const active=()=>{clearTimeout(stall);stall=setTimeout(inactive,120000);};
  xhr.open('PUT',url);xhr.setRequestHeader('Content-Type',body.type);xhr.timeout=0;
  xhr.upload.onprogress=e=>{active();if(e.lengthComputable)onProgress(Math.min(99,Math.round(e.loaded/e.total*100)));};
  xhr.onload=()=>xhr.status>=200&&xhr.status<300?finish():finish(Object.assign(Error(xhr.status===402?'El álbum ha alcanzado su capacidad. Avisa a los novios.':'No se pudo guardar el archivo ('+xhr.status+').'),{status:xhr.status}));
  xhr.onerror=()=>finish(Error('Se ha interrumpido la conexión.'));xhr.onabort=()=>finish(aborted());
  signal?.addEventListener('abort',cancel,{once:true});active();maximum=setTimeout(inactive,1800000);xhr.send(body);
 });
}
async function transfer(plan:Plan,file:File,onProgress:(percent:number)=>void,signal?:AbortSignal){
 if(plan.remote){
  if(!plan.chunks||!plan.chunkSize)throw Error('Faltan datos de la transferencia.');
  const size=plan.chunkSize;
  let received=Number(plan.received||0);
  for(const part of plan.chunks){
   if(signal?.aborted)throw aborted();
   const start=(part.number-1)*size;
   const body=file.slice(start,start+size,file.type);
   await put(part.url,body,p=>onProgress(Math.min(99,Math.floor((received+body.size*p/100)*100/file.size))),signal);
   received+=body.size;
  }
  if(received!==file.size)throw Error('La suma de los fragmentos no coincide.');
  return;
 }
 const direct=()=>put(plan.uploadUrl!,file,onProgress,signal);
 if(!plan.resumable||!plan.token||!plan.bucket||!plan.path)return direct();
 const {Upload}=await import('tus-js-client');
 const host=new URL(plan.uploadUrl!);
 if(/^[a-z0-9-]+\.supabase\.co$/.test(host.hostname))host.hostname=host.hostname.replace('.supabase.co','.storage.supabase.co');
 const endpoint=host.origin+'/storage/v1/upload/resumable/sign';
 const signature=plan.token,bucketName=plan.bucket,objectName=plan.path;
 let accepted=false;
 try{
  await new Promise<void>((resolve,reject)=>{
   let finished=false,timer:ReturnType<typeof setTimeout>;
   const finish=(error?:Error)=>{if(finished)return;finished=true;clearTimeout(timer);signal?.removeEventListener('abort',cancel);error?reject(error):resolve();};
   const stop=(error:Error)=>{finish(error);void uploader.abort(false).catch(()=>{});};
   const cancel=()=>stop(aborted());
   const touch=()=>{clearTimeout(timer);timer=setTimeout(()=>stop(Error('Subida detenida. Puedes continuar más tarde.')),120000);};
   const uploader=new Upload(file,{
    endpoint,chunkSize:chunk,retryDelays:[0,1200,3500,7500],uploadDataDuringCreation:true,
    removeFingerprintOnSuccess:true,fingerprint:async()=>prefix+plan.id,
    metadata:{bucketName,objectName,contentType:file.type,cacheControl:'3600'},
    headers:{'x-signature':signature},
    onProgress:(sent,total)=>{if(!finished){touch();onProgress(Math.min(99,Math.round(sent/total*100)));}},
    onChunkComplete:()=>{accepted=true;},
    onError:error=>finish(Object.assign(Error('No se pudo completar la subida por partes.'),{status:'originalResponse' in error?error.originalResponse?.getStatus():0})),
    onSuccess:()=>finish()
   });
   if(signal?.aborted){cancel();return;}
   signal?.addEventListener('abort',cancel,{once:true});touch();
   void uploader.findPreviousUploads().catch(()=>[]).then(previous=>{
    if(finished)return;
    const saved=previous.find(p=>p.uploadUrl?.startsWith(endpoint+'/')&&p.size===file.size&&p.metadata?.objectName===objectName);
    if(saved){accepted=true;uploader.resumeFromPreviousUpload(saved);}
    uploader.start();
   }).catch(finish);
  });
 }catch(error){
  if(signal?.aborted)throw aborted();
  const status=Number((error as {status?:number}).status||0);
  if(!accepted&&[400,401,403,404,405,501].includes(status))return direct();
  throw error;
 }
}
async function confirmStored(id:string,signal?:AbortSignal,onStage?:Options['onStage']){
 for(let attempt=0;attempt<3;attempt++){
  await connected(signal,onStage);
  if(attempt){onStage?.('El original ha llegado. Confirmando que está guardado…');await delay(attempt*1000,signal);}
  try{return await request('media/complete',{id},signal);}catch(error){
   if(signal?.aborted)throw aborted();
   const status=(error as {status?:number}).status||0;
   // The storage listing can briefly lag behind a successful upload.
   if(attempt===2||(status>=400&&status<500&&![408,409,429].includes(status)))throw error;
  }
 }
}
export async function uploadMemory(file:File,author:string,onProgress:(percent:number)=>void,caption='',options:Options={}){
 const {signal,onStage}=options;const check=()=>{if(signal?.aborted)throw aborted();};check();await connected(signal,onStage);onStage?.('Comprobando el archivo…');const contentHash=await fingerprint(file,signal,onStage);check();
 const storeKey=recoveryKey(contentHash,options.memberId);let id:string|null=null;let plan:Plan|undefined;try{id=localStorage.getItem(storeKey);}catch{}
 try{
  if(id){try{await request('media/complete',{id},signal);forget(storeKey);onProgress(100);return {id,duplicate:false};}catch(e){check();if([403,404].includes((e as {status?:number}).status||0))id=null;}if(id)try{plan=await request('media/resume',{id},signal);}catch(error){check();if([403,404].includes((error as {status?:number}).status||0))id=null;else throw error;}}
  if(!plan)plan=await request('media/prepare',{name:file.name,size:file.size,mime:file.type,author,caption,contentHash,memberId:options.memberId,moment:options.moment},signal);let target=plan!;id=target.id;
  if(target.duplicate){forget(storeKey);onProgress(100);return {id,duplicate:true};}
  if(!target.remote&&!target.uploadUrl&&!target.stored)throw Error('Actualiza la página antes de volver a subir.');try{localStorage.setItem(storeKey,id!);}catch{}
  let saved=!!target.stored;
  for(let attempt=0;attempt<3&&!saved;attempt++){
   check();await connected(signal,onStage);
   if(attempt){onStage?.('Recuperando la subida…');await delay(attempt*1000,signal);target=await request('media/resume',{id},signal);if(target.stored){saved=true;break;}}
   onStage?.(attempt?'Reenviando el original si es necesario…':'Subiendo el original…');
   try{await transfer(target,file,onProgress,signal);saved=true;break;}catch(error){check();try{await request('media/complete',{id},signal);saved=true;break;}catch{check();}if([400,402,413,415].includes((error as {status?:number}).status||0))throw error;}
  }
  if(!saved)throw Error('No se ha podido terminar. Puedes reintentar este archivo cuando mejore la conexión.');
  onProgress(99);
  if(target.remote||target.thumbnailUploadUrl){onStage?.('Preparando la vista previa…');try{const {memoryThumbnail}=await import('./thumbnail');const thumbnail=await memoryThumbnail(file,signal);check();if(thumbnail){
    const link=target.remote?(await request('media/thumbnail',{id,size:thumbnail.size},signal)).url:target.thumbnailUploadUrl;
    if(link)await put(link,thumbnail,()=>{},signal);
   }}catch{check();}}
  check();onStage?.('Guardando el recuerdo…');await confirmStored(id!,signal,onStage);forget(storeKey);onProgress(100);return {id,duplicate:false};
 }catch(error){
  if(signal?.aborted){if(!preserved(signal)){if(id)try{await request('media/cancel',{id});}catch{}forget(storeKey);}throw aborted();}
  throw error;
 }
}
