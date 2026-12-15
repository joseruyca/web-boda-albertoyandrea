import {partyEndHour} from './programme.mjs';

// Read only the capture date. Location and device information never go in the album index.
const madrid=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
const parts=ms=>{
 if(!Number.isFinite(ms)||Math.abs(ms)>8640000000000000)return null;
 const p=Object.fromEntries(madrid.formatToParts(ms).map(({type,value})=>[type,value]));
 return {date:p.year+'-'+p.month+'-'+p.day,minute:Number(p.hour)*60+Number(p.minute)};
};
const shift=(date,n)=>new Date(Date.parse(date+'T12:00Z')+n*86400000).toISOString().slice(0,10);
function localTime(value,offset){
 if(value instanceof Date)return parts(value.getTime());
 const match=/^(\d{4})[:-](\d{2})[:-](\d{2})[T ]([01]\d|2[0-3]):([0-5]\d)/.exec(String(value||''));
 if(!match)return null;
 const [,year,month,day,hour,minute]=match,date=[year,month,day].join('-');
 if(/^[+-]\d\d:\d\d$/.test(offset))return parts(Date.parse(date+'T'+hour+':'+minute+offset));
 return {date,minute:Number(hour)*60+Number(minute)};
}
function threshold(entry,fallback){
 const m=/([01]?\d|2[0-3]):([0-5]\d)/.exec(String(entry?.time||''));
 return m?Number(m[1])*60+Number(m[2]):fallback;
}
export function eventMoment(stamp,config){
 if(!stamp||!config?.date||!Number.isFinite(Date.parse(config.date)))return 'other';
 const {date,minute}=stamp,day=config.date;
 if(date===(config.prewedding?.date||shift(day,-1)))return 'prewedding';
 if(date===shift(day,1)&&minute<partyEndHour*60)return 'party';
 if(date!==day)return 'other';
 if(minute<360&&config.prewedding?.date===shift(day,-1))return 'prewedding';
 const agenda=config.timeline||[];
 const cocktail=threshold(agenda[1],19*60+30);
 const dinner=Math.max(cocktail,threshold(agenda[2],21*60+30));
 const dance=threshold(agenda[3],23*60+30);
 if(minute<cocktail)return 'ceremony';
 if(minute<dinner)return 'cocktail';
 return minute<dance||dance<dinner?'dinner':'party';
}
// QuickTime / ISO BMFF: jump over mdat, even on multi-gigabyte movies.
export async function videoTimestamp(file){
 let at=0,end=file.size,inMovie=false;
 for(let i=0;i<96&&at+8<=end;i++){
  const bytes=new DataView(await file.slice(at,Math.min(end,at+36)).arrayBuffer());
  const type=String.fromCharCode(...new Uint8Array(bytes.buffer,4,4));
  let length=bytes.getUint32(0),start=8;
  if(length===1){if(bytes.byteLength<16)return null;length=Number(bytes.getBigUint64(8));start=16;}
  else if(length===0)length=end-at;
  if(!Number.isSafeInteger(length)||length<start||length>end-at)return null;
  if(type==='moov'&&!inMovie){end=at+length;at+=start;inMovie=true;continue;}
  if(type==='mvhd'&&inMovie&&length>=start+8){
   const version=bytes.getUint8(start);
   if(version>1||version===1&&length<start+12)return null;
   const seconds=version===1?Number(bytes.getBigUint64(start+4)):bytes.getUint32(start+4);
   return seconds>2082844800?parts((seconds-2082844800)*1000):null;
  }
  at+=length;
 }
 return null;
}
export async function detectMoment(file,config){
 let stamp=null;
 try{
  if(file.type.startsWith('image/')){
   const exifr=(await import('exifr')).default;
   const data=typeof FileReader==='undefined'?await file.slice(0,1048576).arrayBuffer():file;
   const tags=await exifr.parse(data,{pick:['DateTimeOriginal','CreateDate','OffsetTimeOriginal'],reviveValues:false});
   stamp=localTime(tags?.DateTimeOriginal||tags?.CreateDate,tags?.OffsetTimeOriginal);
  }else if(file.type.startsWith('video/'))stamp=await videoTimestamp(file);
 }catch{/* Some mobile apps strip or truncate EXIF data. */}
 return eventMoment(stamp||parts(file.lastModified),config);
}
export const weddingMoments=['ceremony','cocktail','dinner','party'];
export const matchesMoment=(filter,moment)=>filter==='all'||(filter==='wedding'?weddingMoments.includes(moment):filter===(moment||'other'));
