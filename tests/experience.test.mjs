import {test} from 'node:test';import assert from 'node:assert/strict';import {madridMidnight,weddingPhase,safePhoto} from '../app/config.ts';import {weddingCalendar} from '../lib/calendar.mjs';import {makeMemoryZip,crc32} from '../lib/zip.mjs';
test('Las etapas automáticas usan el día de la boda en España y admiten selección manual',()=>{const c={phase:'auto',date:'2027-09-16'};assert.equal(weddingPhase(c,Date.parse('2027-09-15T21:59:59Z')),'before');assert.equal(weddingPhase(c,Date.parse('2027-09-15T22:00:00Z')),'during');assert.equal(weddingPhase(c,Date.parse('2027-09-16T22:00:00Z')),'after');assert.equal(weddingPhase({...c,phase:'during'},0),'during');});
test('Las fotos de la historia solo admiten rutas locales o HTTPS',()=>{for(const u of ['/assets/foto.png','https://example.com/foto.jpg','/api/file/photo-id'])assert.equal(safePhoto(u),true);for(const u of ['javascript:alert(1)','//example.com/foto','data:text/html,x','http://example.com/foto'])assert.equal(safePhoto(u),false);});
test('El calendario reserva la fecha sin inventar una hora y escapa datos del evento',()=>{const s=weddingCalendar({date:'2027-09-16',names:'Andrea + Alberto',venue:'Finca, campo',address:'Calle; Uno'});assert.ok(s.includes('DTSTART;VALUE=DATE:20270916'));assert.ok(s.includes('DTEND;VALUE=DATE:20270917'));assert.ok(s.includes('Finca\\, campo'));assert.equal(s.includes('T173000'),false);});
test('El ZIP conserva los bytes, checksum, nombres UTF-8 y referencias al directorio central',async()=>{const bytes=new TextEncoder().encode('123456789');assert.equal(crc32(bytes),0xcbf43926);const blob=await makeMemoryZip([{name:'viaje/á.jpg',size:9}],async()=>bytes.buffer);const b=new Uint8Array(await blob.arrayBuffer());const v=new DataView(b.buffer);assert.equal(v.getUint32(0,true),0x04034b50);assert.equal(v.getUint32(14,true),0xcbf43926);const length=v.getUint16(26,true);assert.equal(new TextDecoder().decode(b.slice(30,30+length)),'01-viaje_á.jpg');assert.deepEqual(b.slice(30+length,30+length+9),bytes);const end=b.length-22;assert.equal(v.getUint32(end,true),0x06054b50);const central=v.getUint32(end+16,true);assert.equal(v.getUint32(central,true),0x02014b50);assert.equal(v.getUint32(central+42,true),0);});
test('La descarga agrupada limita número y tamaño antes de cargar archivos',async()=>{let loaded=false;await assert.rejects(makeMemoryZip([{name:'grande',size:101*1024*1024}],async()=>{loaded=true;}));assert.equal(loaded,false);await assert.rejects(makeMemoryZip([],async()=>{}));await assert.rejects(makeMemoryZip(Array.from({length:31},()=>({name:'foto',size:1})),async()=>{}));});

test('El contador cambia de día a medianoche de Madrid, incluidos los cambios de hora',()=>{
 for (const [date,utc,hours] of [
  ['2027-09-18','2027-09-17T22:00:00Z',24],
  ['2027-01-10','2027-01-09T23:00:00Z',24],
  ['2027-03-28','2027-03-27T23:00:00Z',23],
  ['2027-10-31','2027-10-30T22:00:00Z',25],
 ]) {
  const start=madridMidnight(date), end=madridMidnight(date,1);
  assert.equal(start,Date.parse(utc));
  assert.equal(end-start,hours*3600000);
  assert.equal(weddingPhase({date},start-1),'before');
  assert.equal(weddingPhase({date},start),'during');
  assert.equal(weddingPhase({date},end-1),'during');
  assert.equal(weddingPhase({date},end),'after');
 }
});
