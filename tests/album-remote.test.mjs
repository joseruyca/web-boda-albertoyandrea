import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {AwsClient} from 'aws4fetch';

const code=readFileSync(new URL('../supabase/functions/wedding-api/r2.ts',import.meta.url),'utf8')
 .replace(/^import .*;$/gm,'').replace('export function r2Storage','function r2Storage');
const remote=Function('AwsClient',stripTypeScriptTypes(code)+'\nreturn r2Storage;')(AwsClient);
const secrets={WEDDING_R2_ACCOUNT_ID:'c'.repeat(32),WEDDING_R2_ACCESS_KEY_ID:'example',WEDDING_R2_SECRET_ACCESS_KEY:'test-only',WEDDING_R2_BUCKET:'in-memory-test'};
const key='r2/album/compartido/abcdef';
const sample={id:'abcdef',object_key:key,thumbnail_key:key+'.thumb.webp',mime:'video/mp4',size:900000000};
const store=remote(name=>secrets[name]);
test('Sin credenciales completas no se activa la segunda ubicación',()=>{
 assert.equal(remote(()=>undefined),null);
 assert.equal(remote(name=>name==='WEDDING_R2_BUCKET'?undefined:secrets[name]),null);
});
test('Una grabación de 900 MB requiere 108 partes firmadas, con recuperación de las ya aceptadas',async t=>{
 const db={from(){return this;},update(){return this;},eq(){return this;},is(){return this;},select(){return this;},maybeSingle(){return {data:{id:'abcdef'}};}};
 const first='<Part><PartNumber>1</PartNumber><ETag>&quot;'+('f'.repeat(32))+'&quot;</ETag><Size>8388608</Size></Part>';
 let closed=false;
 t.mock.method(globalThis,'fetch',async req=>{
  const u=new URL(req.url);
  assert.equal(u.host,'c'.repeat(32)+'.r2.cloudflarestorage.com');
  if(req.method==='POST'&&u.searchParams.has('uploads'))return new Response('<InitiateMultipartUploadResult><UploadId>upload-1</UploadId></InitiateMultipartUploadResult>');
  if(req.method==='HEAD'){
   if(!closed||u.pathname.endsWith('.webp'))return new Response(null,{status:404});
   return new Response(null,{headers:{'Content-Length':String(8388608),'Content-Type':'video/mp4'}});
  }
  if(req.method==='GET')return new Response('<ListPartsResult><IsTruncated>false</IsTruncated>'+first+'</ListPartsResult>');
  if(req.method==='POST'&&u.searchParams.get('uploadId')==='upload-1'){
   assert.match(await req.text(),/<PartNumber>1<\/PartNumber>/);
   closed=true;return new Response('<CompleteMultipartUploadResult></CompleteMultipartUploadResult>');
  }
  throw Error('Solicitud no esperada.');
 });
 const plan=await store.prepare(sample,db,false);
 assert.equal(plan.chunks.length,108);
 const url=new URL(plan.chunks.at(-1).url);
 assert.equal(url.searchParams.get('partNumber'),'108');
 assert.equal(url.searchParams.get('uploadId'),'upload-1');
 assert.equal(url.searchParams.get('X-Amz-SignedHeaders'),'content-length;content-type;host');
 assert.equal(url.searchParams.get('X-Amz-Signature').length,64);
 const partial={...sample,remote_upload_id:'upload-1'};
 const resumed=await store.prepare(partial,db,true);
 assert.equal(resumed.chunks.length,107);assert.equal(resumed.chunks[0].number,2);
 assert.equal(resumed.received,8388608);
 assert.equal(await store.complete(partial),null);
 assert.equal(closed,false);
 const done=await store.complete({...partial,size:8388608});
 assert.equal(done.thumbnail,false);assert.equal(closed,true);
 await assert.rejects(store.complete(partial),/verificar/);
 await assert.rejects(store.read('../otra-carpeta',true),/verificar/);
});
