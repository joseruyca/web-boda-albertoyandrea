import {test} from 'node:test';import assert from 'node:assert/strict';
import {invitationFields,parseInvitationsCSV,invitationMessage} from '../lib/invitations.mjs';
test('Importa familias, nombres con acentos y números internacionales',()=>{assert.deepEqual(parseInvitationsCSV('\ufeffinvitacion;personas;telefono\r\nAna y Luis;Ana García|Luis Pérez;+34 612 345 678'),[{label:'Ana y Luis',guests:['Ana García','Luis Pérez'],phone:'+34612345678'}]);});
test('Respeta delimitadores y saltos dentro de comillas',()=>{assert.equal(parseInvitationsCSV('"Familia; García";"Ana|Luis";')[0].label,'Familia; García');assert.equal(parseInvitationsCSV('"Familia\nGarcía";Ana;')[0].label,'Familia\nGarcía');});
test('Rechaza filas ambiguas o sin invitados',()=>{assert.throws(()=>parseInvitationsCSV('Familia;;'));assert.throws(()=>parseInvitationsCSV('"Familia;Ana;'));assert.throws(()=>parseInvitationsCSV('Familia;Ana;tel;sobra'));});
test('El mensaje contiene el enlace personal y la fecha real',()=>{const s=invitationMessage('Familia García','https://boda.example/#i=abc','Andrea + Alberto','2027-09-16');assert.match(s,/16 de septiembre de 2027/);assert.match(s,/Andrea y Alberto/);assert.match(s,/#i=abc/);});

test('Una cabecera de Excel con acentos no crea una invitación fantasma',()=>{
 assert.deepEqual(parseInvitationsCSV('\ufeffInvitación;Personas;Teléfono\nCarmen y José;Carmen|José;0034 611 222 333'),[
  {label:'Carmen y José',guests:['Carmen','José'],phone:'0034611222333'}
 ]);
 assert.equal(parseInvitationsCSV('Invitación;Carmen;')[0].guests[0],'Carmen');
});
test('Crear una invitación nunca descarta personas ni corta nombres en silencio',()=>{
 assert.deepEqual(invitationFields({guests:[' Ana ',' ','Lucía']}),{label:'Ana + Lucía',guests:['Ana','Lucía'],phone:''});
 assert.throws(()=>invitationFields({guests:Array(16).fill('Ana')}),/15 personas/);
 assert.throws(()=>invitationFields({guests:['  ']}),/personas/);
 assert.throws(()=>invitationFields({guests:['a'.repeat(65),'b'.repeat(65)]}),/sobre/);
 assert.equal(invitationFields({label:'Familia',guests:['a'.repeat(65),'b'.repeat(65)]}).guests.length,2);
 assert.throws(()=>parseInvitationsCSV('Pérez;Ana;\nGarcía;'+ 'a'.repeat(81)+';'),/Fila 2.*80/);
 assert.throws(()=>parseInvitationsCSV('a'.repeat(121)+';Carmen;'),/Fila 1.*120/);
 assert.throws(()=>invitationFields({guests:['Lola'],phone:'sin teléfono'}),/teléfono/);
});
