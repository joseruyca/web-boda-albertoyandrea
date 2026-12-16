import {test} from 'node:test';
import assert from 'node:assert/strict';
import {displayProgramme,eventHours,preweddingHours,programmeDate} from '../lib/programme.mjs';
import {endOfParty,foldCalendarLine,weddingCalendar} from '../lib/calendar.mjs';

test('El programa elimina los avisos repetidos y conserva las indicaciones concretas',()=>{
 const entries=displayProgramme([{title:'Ceremonia',time:'18:30–19:00',detail:'Hora orientativa, según el tiempo. Confirmaremos la hora exacta.'},{title:'Cóctel',time:'',detail:'Cóctel · horario por confirmar'},{title:'Cena',time:'21:15',detail:'Menú y celebración en el jardín'}]);
 assert.equal(entries[0].time,'18:30 — 19:00');assert.equal(entries[0].detail,'');assert.equal(entries[1].detail,'Cóctel');assert.equal(entries[2].detail,'Menú y celebración en el jardín');assert.deepEqual(entries.map(e=>e.number),['01','02','03']);
});
test('Una fecha ausente o imposible no rompe el programa; el día de la boda es sábado',()=>{
 for(const date of ['',null,'no-es-fecha','2027-02-30','2027-13-18'])assert.equal(programmeDate(date),null);
 const date=programmeDate('2027-09-18');assert.equal(date.weekday,'sábado');assert.equal(date.day,'18');assert.equal(date.month,'septiembre');
});
test('El calendario divide líneas largas sin cortar acentos o perder enlaces',()=>{
 const original='SUMMARY:'+('Ángeles, José y celebración 🎉 ').repeat(20),folded=foldCalendarLine(original);
 assert.ok(folded.includes('\r\n '));assert.equal(folded.replace(/\r\n /g,''),original);for(const line of folded.split('\r\n'))assert.ok(new TextEncoder().encode(line).length<=75);
 const map='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent('Huerta del Conde, Cáceres '.repeat(10));
 const calendar=weddingCalendar({date:'2027-09-18',names:'Andrea + Alberto',venue:'Huerta del Conde',address:'Cáceres',mapUrl:map});
 for(const line of calendar.split('\r\n'))assert.ok(new TextEncoder().encode(line).length<=75);
 assert.ok(calendar.replace(/\r\n /g,'').includes(map));assert.ok(calendar.includes('DTSTART;VALUE=DATE:20270918'));
});

const eve={venue:'El Corral de las Cigüeñas',address:'Cuesta de Aldana, 6',date:'2027-09-17',mapUrl:'https://example.org/pre',startTime:'20:30',endTime:'23:00'};
const calendarFor=patch=>weddingCalendar({names:'Andrea + Alberto',date:'2027-09-18',venue:'Palacio',prewedding:{...eve,...patch}},'prewedding');
test('Programa y postales presentan la misma hora sin duplicar la unidad',()=>{
 for(const range of ['18:30–19:00','18:30 - 19:00 h','18:30 h — 19:00 h.'])assert.equal(eventHours(range),'18:30 – 19:00 h');
 assert.equal(eventHours('20:30'),'20:30 h');
 assert.equal(eventHours('Por confirmar'),'Por confirmar');
 assert.equal(eventHours(null),'');
 assert.equal(preweddingHours(eve),'20:30 – 23:00 h');
 assert.equal(preweddingHours({startTime:'20:30'}),'Desde las 20:30 h');
 assert.equal(preweddingHours({endTime:'01:00'}),'Hasta las 01:00 h');
 assert.equal(preweddingHours({}),'');
});
test('Dos citas independientes con el horario de Cáceres y la ruta de cada evento',()=>{
 const pre=calendarFor({}).replace(/\r\n /g,'');
 for(const field of ['UID:prewedding-20270917@', 'DTSTART:20270917T183000Z','DTEND:20270917T210000Z','SUMMARY:Preboda de Andrea + Alberto','El Corral de las Cigüeñas','Cuesta de Aldana\\, 6',eve.mapUrl])assert.ok(pre.includes(field),field);
 assert.ok(!pre.includes('Palacio'));
 assert.equal((pre.match(/BEGIN:VEVENT/g)||[]).length,1);
});
test('La cita respeta el horario de invierno, el cambio de día y una fecha pendiente',()=>{
 const winter=calendarFor({date:'2027-12-31',endTime:'01:30'});
 assert.ok(winter.includes('DTSTART:20271231T193000Z'));
 assert.ok(winter.includes('DTEND:20280101T003000Z'));
 assert.equal(calendarFor({date:''}),'');
 assert.equal(calendarFor({date:'2027-02-30'}),'');
 assert.ok(calendarFor({startTime:''}).includes('DTSTART;VALUE=DATE:20270917'));
 assert.ok(!calendarFor({endTime:''}).includes('DTEND:'));
 assert.ok(calendarFor({date:'2027-03-28',startTime:'02:10'}).includes('DTSTART;VALUE=DATE:20270328'));
});
test('La fiesta se cierra a las ocho en Madrid, incluso si cambia la hora',()=>{
 for(const [date,utc] of [['2027-09-18','2027-09-19T06:00:00Z'],['2027-10-30','2027-10-31T07:00:00Z'],['2027-03-27','2027-03-28T06:00:00Z']])assert.equal(endOfParty(date),Date.parse(utc));
});
