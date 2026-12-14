import {test} from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {defaults} from '../app/config.ts';
import {detectMoment,eventMoment,matchesMoment,videoTimestamp} from '../lib/capture.mjs';
import {guestPhoto} from '../lib/guest-photo.mjs';
import {folderBackup,archivePath} from '../lib/folder-backup.mjs';
import {digestBytes,fetchOriginal} from '../lib/original-download.mjs';
import {mediaFileInfo} from '../lib/media-files.mjs';

test('La madrugada, los horarios personalizados y los archivos ajenos al fin de semana quedan separados',async()=>{
 const when=(date,hour)=>eventMoment({date,minute:hour*60},defaults);
 assert.equal(when('2027-09-17',21),'prewedding');
 assert.equal(when('2027-09-18',1),'prewedding');
 assert.equal(when('2027-09-18',19),'ceremony');
 assert.equal(when('2027-09-18',20),'cocktail');
 assert.equal(when('2027-09-18',22),'dinner');
 assert.equal(when('2027-09-18',23.5),'party');
 assert.equal(when('2027-09-19',5),'party');
 assert.equal(when('2027-09-19',10),'other');
 assert.equal(eventMoment({date:defaults.date,minute:1190},{...defaults,timeline:[{}, {time:'20:15'}]}),'ceremony');
 assert.ok(matchesMoment('wedding','party'));assert.ok(!matchesMoment('wedding','prewedding'));
 assert.equal(await detectMoment(new File(['x'],'old.jpg',{type:'image/jpeg',lastModified:1}),defaults),'other');
});
test('La hora de captura tiene prioridad sobre la fecha de envío y la copia no conserva los datos EXIF',async t=>{
 const input=await sharp({create:{width:2400,height:1200,channels:3,background:'#496440'}})
  .withExif({IFD0:{Make:'Private'},IFD2:{DateTimeOriginal:'2027:09:17 21:45:00'}}).jpeg().toBuffer();
 const original=new File([input],'recuerdo.jpg',{type:'image/jpeg',lastModified:1});
 assert.equal(await detectMoment(original,defaults),'prewedding');
 t.mock.method(globalThis,'fetch',async()=>new Response(input));
 const resp=await guestPhoto('https://example.test/secret',false,true);
 assert.equal(resp.status,200);assert.equal(resp.headers.get('location'),null);
 const meta=await sharp(await resp.arrayBuffer()).metadata();
 assert.equal(meta.width,2048);assert.equal(meta.height,1024);assert.equal(meta.exif,undefined);
 const preview=await guestPhoto('https://example.test/secret',true,false);
 assert.equal((await sharp(await preview.arrayBuffer()).metadata()).width,480);
});
test('Un MOV con mdat antes de moov y mvhd de 64 bits usa la hora de Cáceres',async()=>{
 const data=Buffer.alloc(64);
 data.writeUInt32BE(24,0);data.write('mdat',4);
 data.writeUInt32BE(40,24);data.write('moov',28);
 data.writeUInt32BE(32,32);data.write('mvhd',36);
 data[40]=1;data.writeBigUInt64BE(BigInt(Date.parse('2027-09-18T23:15:00Z')/1000+2082844800),44);
 const file=new File([data],'baile.mov',{type:'video/quicktime',lastModified:1});
 assert.deepEqual(await videoTimestamp(file),{date:'2027-09-19',minute:75});
 assert.equal(await detectMoment(file,defaults),'party');
 assert.equal(await videoTimestamp(file.slice(0,40)),null);
});
test('El límite de un vídeo se amplía solo con almacenamiento configurado y las fotos mantienen su límite',()=>{
 const video={name:'baile.mp4',type:'video/mp4',size:900000000};
 assert.equal(mediaFileInfo(video).valid,false);assert.equal(mediaFileInfo(video,2*1024**3).valid,true);
 assert.equal(mediaFileInfo({...video,size:3*1024**3},2*1024**3).valid,false);
 assert.equal(mediaFileInfo({...video,type:'image/jpeg'},2*1024**3).valid,false);
});
test('Copia local por carpetas, verificación de disco, continuación y rechazo de bytes corruptos',async t=>{
 const file={id:'abc',name:'../foto.jpg',size:3,moment:'dinner',sha256:await digestBytes(new TextEncoder().encode('abc'))};
 assert.deepEqual(archivePath(file),['02 Boda','03 Cena','abc-_foto.jpg']);
 const objects=new Map();
 function folder(base){
  return {
   getDirectoryHandle:async name=>folder(base+'/'+name),
   getFileHandle:async(name,options)=>{
    const key=base+'/'+name;
    if(!options?.create&&!objects.has(key))throw new DOMException('missing','NotFoundError');
    return {getFile:async()=>objects.get(key),createWritable:async()=>{const parts=[];return {
     write:async x=>parts.push(x),close:async()=>objects.set(key,new Blob(parts)),abort:async()=>{}
    };}};
   }
  };
 }
 const req=t.mock.method(globalThis,'fetch',async()=>new Response('abc'));
 const signal=new AbortController().signal;
 for(let i=0;i<2;i++)assert.equal(await folderBackup(folder(''),[file],signal,()=>{}),1);
 assert.equal(req.mock.callCount(),1);
 assert.equal(await folderBackup(folder(''),[{...file,sha256:null}],signal,()=>{}),1);
 assert.equal(req.mock.callCount(),2);
 assert.equal(await objects.get('/Andrea y Alberto/02 Boda/03 Cena/abc-_foto.jpg').text(),'abc');
 req.mock.mockImplementation(async()=>new Response('bad'));
 await assert.rejects(fetchOriginal(file,signal),/comprobación/);
 await assert.rejects(folderBackup(folder('otra'),[file],signal,()=>{}),/no coincide/);
 assert.equal(objects.has('otra/Andrea y Alberto/02 Boda/03 Cena/abc-_foto.jpg'),false);
});
