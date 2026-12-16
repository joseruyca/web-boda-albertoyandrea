// The wedding night ends at the same Madrid hour in the album and invitation.
export const partyEndHour=8;

export function displayProgramme(timeline=[]){
 return timeline.map((moment,index)=>({
  number:String(index+1).padStart(2,'0'),
  title:String(moment.title||''),
  time:String(moment.time||'').trim().replace(/\s*[–—]\s*/g,' — '),
  detail:String(moment.detail||'').replace(/\s*[·—-]\s*horario por confirmar[.!]?$/iu,'').replace(/^Hora orientativa, según el tiempo\. Confirmaremos la hora exacta\.?$/u,'').trim()
 }));
}

// Use the same times on the programme and on the two venue cards.
export function eventHours(value=''){
 const time=String(value||'').trim().replace(/(\d)\s*h\.?(?=\s*[-–—]|\s*$)/gi,'$1').replace(/(\d)\s*[-–—]\s*(?=\d)/g,'$1 – ');
 return /\d$/.test(time) ? time+' h' : time;
}

export function preweddingHours({startTime='',endTime=''}={}){
 const start=startTime?.trim(), end=endTime?.trim();
 return eventHours(start&&end ? start+' – '+end : start ? 'Desde las '+start : end ? 'Hasta las '+end : '');
}

export function programmeDate(value){
 const date=/^\d{4}-\d{2}-\d{2}$/.test(value||'')?new Date(value+'T12:00:00Z'):null;
 if(!date||Number.isNaN(date.getTime())||date.toISOString().slice(0,10)!==value)return null;
 const format=options=>new Intl.DateTimeFormat('es-ES',{...options,timeZone:'Europe/Madrid'}).format(date);
 return {day:format({day:'numeric'}),month:format({month:'long'}),year:format({year:'numeric'}),weekday:format({weekday:'long'}),full:format({weekday:'long',day:'numeric',month:'long',year:'numeric'})};
}
