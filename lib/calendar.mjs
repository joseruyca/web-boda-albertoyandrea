import {partyEndHour} from './programme.mjs';

const escape=value=>String(value||'').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
export function foldCalendarLine(value){
 const encoder=new TextEncoder(),lines=[];let current='',bytes=0;
 for(const character of value){const size=encoder.encode(character).length;if(bytes+size>75){lines.push(current);current=' ';bytes=1;}current+=character;bytes+=size;}
 lines.push(current);return lines.join('\r\n');
}

const stamp=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});

// Export absolute instants, even for an invitation opened abroad. A skipped
// hour on the spring clock change must never silently become a different time.
export function madridInstant(date,time){
 if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time))return NaN;
 const guess=Date.parse(date+'T'+time+':00Z');
 if(!Number.isFinite(guess))return NaN;
 for(const offset of [2,1]){
  const instant=guess-offset*3600000;
  if(clock.format(instant)===time)return instant;
 }
 return NaN;
}

export function endOfParty(date){
 const noon=Date.parse(date+'T12:00Z');
 if(!Number.isFinite(noon))return NaN;
 const tomorrow=new Date(noon+86400000).toISOString().slice(0,10);
 return madridInstant(tomorrow,String(partyEndHour).padStart(2,'0')+':00');
}

export function weddingCalendar(config,kind='wedding'){
 const eve=kind==='prewedding';
 const event=eve?config.prewedding:config;
 if(!event?.date||!/^\d{4}-\d{2}-\d{2}$/.test(event.date))return '';
 const day=Date.parse(event.date+'T12:00Z');
 if(!Number.isFinite(day)||new Date(day).toISOString().slice(0,10)!==event.date)return '';
 const date=event.date.replaceAll('-','');
 const next=new Date(day+86400000).toISOString().slice(0,10);
 let schedule=['DTSTART;VALUE=DATE:'+date,'DTEND;VALUE=DATE:'+next.replaceAll('-','')];
 let timing='';
 if(eve){
  const start=madridInstant(event.date,event.startTime);
  const end=madridInstant(event.endTime<event.startTime?next:event.date,event.endTime);
  if(Number.isFinite(start)&&end>start){
   schedule=['DTSTART:'+stamp(start),'DTEND:'+stamp(end)];
  }else if(Number.isFinite(start)&&!event.endTime){
   schedule=['DTSTART:'+stamp(start)];
  }else{
   timing='Consulta el horario de la preboda en la invitación.';
  }
 }else if(config.timeline?.[0]?.time){
  timing=(config.scheduleConfirmed?'Ceremonia: ':'Hora orientativa de la ceremonia: ')+config.timeline[0].time+' h.';
 }
 const description=[!eve&&'Consulta tu invitación para los horarios y detalles definitivos.',timing,event.mapUrl?'Cómo llegar: '+event.mapUrl:''].filter(Boolean).join('\n');
 return [
  'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Andrea Alberto//Wedding//ES','CALSCALE:GREGORIAN',
  'BEGIN:VEVENT','UID:'+(eve?'prewedding':'wedding')+'-'+date+'@andrea-alberto',
  'DTSTAMP:'+stamp(Date.now()),...schedule,
  'SUMMARY:'+escape((eve?'Preboda de ':'Boda de ')+config.names),
  'LOCATION:'+escape([event.venue,event.address].filter(Boolean).join(' · ')),
  'DESCRIPTION:'+escape(description),'END:VEVENT','END:VCALENDAR',''
 ].map(foldCalendarLine).join('\r\n');
}
