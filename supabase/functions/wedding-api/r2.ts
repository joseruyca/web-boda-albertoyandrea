import {AwsClient} from 'npm:aws4fetch@1.0.20';

// Rows keep a provider prefix so enabling a second store never migrates or
// invalidates existing files. The browser only sees scoped, time-limited URLs.
const CHUNK=8*1024*1024;
type Entry={id:string;object_key:string;thumbnail_key:string;mime:string;size:number;remote_upload_id?:string};
type Part={number:number;size:number;etag:string};
const tag=(s:string,key:string)=>s.match(new RegExp('<'+key+'>([^<]*)</'+key+'>'))?.[1]||'';
function fail(){return Error('No se pudo verificar el almacenamiento del álbum.');}

export function r2Storage(env:(name:string)=>string|undefined){
 const account=env('WEDDING_R2_ACCOUNT_ID'),bucket=env('WEDDING_R2_BUCKET');
 const accessKeyId=env('WEDDING_R2_ACCESS_KEY_ID'),secretAccessKey=env('WEDDING_R2_SECRET_ACCESS_KEY');
 if(!account||!bucket||!accessKeyId||!secretAccessKey||!/^[a-f0-9]{32}$/.test(account)||!/^[a-z0-9-]{3,63}$/.test(bucket))return null;
 const client=new AwsClient({accessKeyId,secretAccessKey,region:'auto',service:'s3',retries:1});
 const jurisdiction=env('WEDDING_R2_EU')==='true'?'.eu':'';
 const base='https://'+account+jurisdiction+'.r2.cloudflarestorage.com/'+bucket+'/';
 function url(key:string,query:Record<string,string>={}){
  if(!/^r2\/album\/[a-zA-Z0-9-]+\/[a-f0-9-]+(\.thumb\.webp)?$/.test(key))throw fail();
  const target=new URL(base+key);
  for(const [k,v] of Object.entries(query))target.searchParams.set(k,v);
  return target.toString();
 }
 async function action(key:string,method:string,query:Record<string,string>={},headers:Record<string,string>={},body?:string){
  const res=await client.fetch(url(key,query),{method,headers,body,redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!res.ok&&res.status!==404)throw fail();
  return res;
 }
 async function sign(key:string,method:string,query:Record<string,string>,headers:Record<string,string>={}){
  const req=await client.sign(url(key,query),{method,headers,aws:{allHeaders:true,signQuery:true}});
  return req.url;
 }
 async function head(key:string){
  const r=await action(key,'HEAD');
  return r.ok?{size:Number(r.headers.get('content-length')),mime:r.headers.get('content-type')?.split(';')[0]}:null;
 }
 const partSize=(row:Entry,n:number)=>Math.min(CHUNK,Number(row.size)-(n-1)*CHUNK);
 async function parts(row:Entry,id:string){
  const r=await action(row.object_key,'GET',{uploadId:id});
  if(!r.ok)return null;
  const xml=await r.text();
  if(!xml.includes('ListPartsResult')||tag(xml,'IsTruncated')==='true')throw fail();
  const values:Part[]=[];
  for(const match of xml.matchAll(/<Part>([\s\S]*?)<\/Part>/g)){
   const number=Number(tag(match[1],'PartNumber')),size=Number(tag(match[1],'Size'));
   const etag=tag(match[1],'ETag').replace(/&quot;|"/g,'');
   if(!Number.isInteger(number)||number<1||size<1||size!==partSize(row,number)||!/^[0-9a-f-]{16,80}$/i.test(etag))throw fail();
   values.push({number,size,etag});
  }
  return values.sort((a,b)=>a.number-b.number);
 }
 async function prepare(row:Entry,db:any,recover:boolean){
  if(recover&&await head(row.object_key))return {id:row.id,stored:true,remote:true};
  let id=row.remote_upload_id;
  let completed=id?await parts(row,id):null;
  if(!completed||!id){
   const r=await action(row.object_key,'POST',{uploads:''},{'Content-Type':row.mime});
   const fresh=tag(await r.text(),'UploadId').replaceAll('&amp;','&');
   if(!r.ok||!fresh)throw fail();
   const q=db.from('wedding_media').update({remote_upload_id:fresh}).eq('id',row.id).eq('status','reserved');
   const saved=await (id?q.eq('remote_upload_id',id):q.is('remote_upload_id',null)).select('id').maybeSingle();
   if(saved.error||!saved.data){await action(row.object_key,'DELETE',{uploadId:fresh});throw fail();}
   id=fresh;completed=[];
  }
  const done=new Set(completed.map(p=>p.number));
  const pending=Array.from({length:Math.ceil(row.size/CHUNK)},(_,i)=>i+1).filter(n=>!done.has(n));
  const uploadId=id;
  const chunks=await Promise.all(pending.map(async number=>({number,url:await sign(row.object_key,'PUT',
   {partNumber:String(number),uploadId,'X-Amz-Expires':'7200'},
   {'Content-Type':row.mime,'Content-Length':String(partSize(row,number))})})));
  return {ok:true,id:row.id,remote:true,chunkSize:CHUNK,chunks,received:completed.reduce((sum,p)=>sum+p.size,0)};
 }
 async function complete(row:Entry){
  let object=await head(row.object_key);
  if(!object&&row.remote_upload_id){
   const id=row.remote_upload_id;
   const uploaded=await parts(row,id);
   if(!uploaded||uploaded.length!==Math.ceil(row.size/CHUNK)||uploaded.some((p,i)=>p.number!==i+1))return null;
   const body='<CompleteMultipartUpload>'+uploaded.map(p=>'<Part><PartNumber>'+p.number+'</PartNumber><ETag>"'+p.etag+'"</ETag></Part>').join('')+'</CompleteMultipartUpload>';
   const r=await action(row.object_key,'POST',{uploadId:id},{'Content-Type':'application/xml'},body);
   if(!r.ok||!(await r.text()).includes('CompleteMultipartUploadResult'))throw fail();
   object=await head(row.object_key);
  }
  if(!object)return null;
  if(object.size!==Number(row.size)||object.mime!==row.mime)throw fail();
  const thumb=await head(row.thumbnail_key).catch(()=>null);
  return {thumbnail:!!thumb&&thumb.size>0&&thumb.size<=400000&&thumb.mime==='image/webp'};
 }
 async function remove(row:Entry){
  if(row.remote_upload_id&&await parts(row,row.remote_upload_id))await action(row.object_key,'DELETE',{uploadId:row.remote_upload_id});
  await action(row.object_key,'DELETE');await action(row.thumbnail_key,'DELETE');
 }
 return {prepare,complete,remove,
  thumbnail:(row:Entry,size:number)=>sign(row.thumbnail_key,'PUT',{'X-Amz-Expires':'600'},{'Content-Type':'image/webp','Content-Length':String(size)}),
  read:(key:string,download:boolean)=>sign(key,'GET',{'X-Amz-Expires':key.endsWith('.thumb.webp')?'120':'3600',...(download?{'response-content-disposition':'attachment'}:{})})
 };
}
