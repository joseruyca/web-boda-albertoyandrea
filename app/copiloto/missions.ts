export const missions = [
  {
    label:'Preboda', date:'17.09.2027', drawing:'brindis',
    cards:[
      {title:'El infiltrado', prompt:'Busca a alguien que hoy te hayan presentado. Posad como si llevarais veinte años de amistad y un secreto en común.', caption:'Amigos de toda la vida. Desde hoy.'},
      {title:'Un brindis bajito', prompt:'Quiero ver el brindis desde mi altura. Agáchate un poquito y fotografía las copas con las luces del patio al fondo.', caption:'Un brindis a cuatro patas.'},
      {title:'La gran promesa', prompt:'Retrata a quien prometa que esta noche se recoge pronto. Mañana contrastaremos su versión.', caption:'Solo una y a casa.'}
    ]
  },
  {
    label:'Boda', date:'18.09.2027', drawing:'novios',
    cards:[
      {title:'El banco de los novios', prompt:'Buscad un banco y abrazaos de espaldas, como en la invitación. Pedidle a alguien que inmortalice vuestra versión.', caption:'Nos suena este abrazo…'},
      {title:'El club del pañuelo', prompt:'Hay quien dice que le ha entrado algo en el ojo. Reunid a los más sentimentales y posad con pañuelo en mano.', caption:'Era alergia. A las bodas.'},
      {title:'La mirada cómplice', prompt:'Cuando todos miren a quien brinda, mira a Andrea y Alberto. Busca esa sonrisa que solo entienden ellos dos.', caption:'Aquí sobraban las palabras.'}
    ]
  },
  {
    label:'Fiesta', date:'18.09.2027', drawing:'despedida',
    cards:[
      {title:'Falso testimonio', prompt:'Busca a quien dijo «yo me voy después de cenar» y sigue en la pista. Necesito pruebas.', caption:'Dijo que se iba pronto.'},
      {title:'Se buscan dos zapatos', prompt:'Si encuentras unos zapatos descansando bajo una silla, hazles un retrato. Sus dueños han salido a bailar.', caption:'Ellos sí se retiraron a tiempo.'},
      {title:'Gira internacional', prompt:'Reúne a tres personas que se sepan el estribillo. Que posen para la portada de su primer disco.', caption:'Una sola noche en Cáceres.'}
    ]
  }
] as const;

export type Chapter = typeof missions[number];
export type Mission = typeof missions[number]['cards'][number];
