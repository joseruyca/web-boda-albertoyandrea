/** The same field limits apply to single invitations, edits and CSV batches. */
export function invitationFields({label='',guests,phone=''}) {
 const names=Array.isArray(guests)?guests.map(g=>typeof g==='string'?g.trim():'').filter(Boolean):[];
 if(!names.length||names.length>15)throw Error('Añade entre 1 y 15 personas por invitación.');
 if(names.some(g=>g.length>80))throw Error('Cada nombre de invitado puede tener hasta 80 caracteres.');
 const title=String(label||'').trim()||names.join(' + ');
 if(title.length>120)throw Error('Escribe un nombre de invitación de hasta 120 caracteres para el sobre.');
 const number=String(phone||'').trim();
 if(number&&!/^(?:\+|00)?[\d ().-]+$/.test(number))throw Error('Revisa el teléfono o déjalo vacío.');
 const digits=number.replace(/[^\d+]/g,'');
 if(number&&!/^\+?\d{6,17}$/.test(digits))throw Error('Revisa el teléfono o déjalo vacío.');
 return {label:title,guests:names,phone:digits};
}

/** Parse a small invitation CSV. Header: invitacion;personas;telefono. Guests separated by |. */
export function parseInvitationsCSV(source) {
 const lines=[];let row=[],cell='',quoted=false;
 for(let i=0;i<source.length;i++){const c=source[i];if(c==='"'){if(quoted&&source[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(c===';'&&!quoted){row.push(cell.trim());cell='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&source[i+1]==='\n')i++;row.push(cell.trim());if(row.some(Boolean))lines.push(row);row=[];cell='';}else cell+=c;}
 if(quoted)throw Error('Hay comillas sin cerrar en el CSV.');row.push(cell.trim());if(row.some(Boolean))lines.push(row);
 const header=lines[0]?.map(v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase());
 if(header?.[0]==='invitacion'&&['personas','invitados'].includes(header[1]))lines.shift();
 if(!lines.length)throw Error('Añade al menos una invitación.');if(lines.length>300)throw Error('Máximo 300 invitaciones por tanda.');
 return lines.map((r,i)=>{if(r.length>3)throw Error(`Revisa los separadores de la fila ${i+1}.`);const guests=(r[1]||'').split('|').map(s=>s.trim()).filter(Boolean);if(!r[0]||!guests.length||guests.length>15)throw Error(`Fila ${i+1}: añade un nombre de invitación y entre 1 y 15 personas.`);try{return invitationFields({label:r[0],guests,phone:r[2]||''});}catch(error){throw Error(`Fila ${i+1}: ${error.message}`);}});
}
export function invitationMessage(label,url,names,date,guestCount=1){const when=new Date(date+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'});return `Hola, ${label}:\n\nNos casamos el ${when} y nos encantará compartir ese día ${guestCount>1?'con vosotros':'contigo'}.\n\nToca este enlace para abrir ${guestCount>1?'vuestra':'tu'} invitación personal:\n${url}\n\n${guestCount>1?'No necesitáis registraros ni introducir códigos.':'No necesitas registrarte ni introducir un código.'} Dentro ${guestCount>1?'podéis':'puedes'} confirmar quién viene e indicar las necesidades de alimentación de cada persona, además de consultar los detalles del día.\n\nCon mucho cariño,\n${names.replace(/\s*\+\s*/g,' y ')}`;}
