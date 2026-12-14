import {sha256} from '@noble/hashes/sha2.js';
const folders={
 prewedding:['01 Preboda'],ceremony:['02 Boda','01 Ceremonia'],cocktail:['02 Boda','02 Cóctel'],
 dinner:['02 Boda','03 Cena'],party:['02 Boda','04 Fiesta'],other:['03 Otros']
};
function safeName(value){
 const s=String(value||'recuerdo').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').replace(/^[. ]+|[. ]+$/g,'');
 return s.slice(0,100).trim()||'recuerdo';
}
export function archivePath(file){
 const dates=Object.hasOwn(folders,file.moment)?folders[file.moment]:folders.other;
 const name=safeName(file.name);
 const end=name.match(/\.[a-z0-9]{2,5}$/i)?.[0]||'';
 const base=end?name.slice(0,-end.length):name;
 return [...dates,safeName(file.id).slice(0,36)+'-'+base.slice(0,60)+end];
}
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
async function streamHash(stream,signal,output,reset){
 const hash=sha256.create(),reader=stream.getReader();let size=0;
 try{
  for(;;){
   signal.throwIfAborted();
   const {done,value}=await reader.read();
   if(done)break;
   reset?.();size+=value.byteLength;hash.update(value);
   if(output)await output.write(value);
  }
  return {size,sha256:hex(hash.digest())};
 }finally{reader.releaseLock();}
}
async function saveOne(root,file,signal){
 let folder=root;const path=archivePath(file),name=path.at(-1);
 for(const d of path.slice(0,-1))folder=await folder.getDirectoryHandle(d,{create:true});
 const record={...file,path:path.join('/')};
 let target;
 try{
  target=await folder.getFileHandle(name);
  const local=await target.getFile();
  if(local.size>0){
   if(local.size===file.size){
    const checked=await streamHash(local.stream(),signal);
    if(file.sha256&&checked.sha256===file.sha256)return record;
    if(!file.sha256){
     // Legacy rows predate the digest column. Compare both streams again instead
     // of trusting the filename, replacing the file or rejecting a valid backup.
     const remote=await fetch('/api/file/'+file.id,{cache:'no-store',signal:AbortSignal.any([signal,AbortSignal.timeout(120000)])});
     if(remote.ok&&remote.body&&(await streamHash(remote.body,signal)).sha256===checked.sha256)return {...record,sha256:checked.sha256};
    }
   }
   throw Error('Ya hay otra copia de '+name+'. Elige una carpeta vacía para conservar las dos.');
  }
 }catch(e){if(e.name!=='NotFoundError')throw e;}
 const controller=new AbortController(),abort=()=>controller.abort();
 signal.addEventListener('abort',abort,{once:true});
 let timer,writable;
 const reset=()=>{clearTimeout(timer);timer=setTimeout(abort,120000);};
 try{
  signal.throwIfAborted();reset();
  const response=await fetch('/api/file/'+file.id,{cache:'no-store',signal:controller.signal});
  if(!response.ok||!response.body)throw Error('No se pudo leer '+file.name+'.');
  if(!target)target=await folder.getFileHandle(name,{create:true});
  writable=await target.createWritable();
  const check=await streamHash(response.body,signal,writable,reset);
  if(check.size!==file.size||file.sha256&&check.sha256!==file.sha256)throw Error('El original de '+file.name+' no coincide con su registro.');
  signal.throwIfAborted();
  await writable.close();writable=null;clearTimeout(timer);
  const saved=await target.getFile();
  if(saved.size!==check.size||(await streamHash(saved.stream(),signal)).sha256!==check.sha256)throw Error('La verificación en disco de '+file.name+' ha fallado.');
  return {...record,sha256:check.sha256};
 }catch(e){if(writable)await writable.abort().catch(()=>{});throw e;}
 finally{clearTimeout(timer);signal.removeEventListener('abort',abort);}
}
export async function folderBackup(directory,files,signal,onProgress){
 const target=await directory.getDirectoryHandle('Andrea y Alberto',{create:true});
 const written=[];
 for(const file of files){
  signal.throwIfAborted();onProgress(written.length+1,files.length);
  written.push(await saveOne(target,file,signal));
 }
 signal.throwIfAborted();
 const manifest=await target.getFileHandle('inventario-'+Date.now()+'-'+crypto.randomUUID().slice(0,8)+'.json',{create:true});
 const out=await manifest.createWritable();
 try{
  await out.write(JSON.stringify({version:1,exportedAt:new Date().toISOString(),files:written},null,2));
  await out.close();
 }catch(e){await out.abort().catch(()=>{});throw e;}
 return written.length;
}
