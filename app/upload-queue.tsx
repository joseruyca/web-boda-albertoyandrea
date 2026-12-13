'use client';
import {Check,Pause,Play,Plus,RotateCcw,X} from 'lucide-react';
import UploadPreview from './upload-preview';
import {uploadQueueSummary} from '../lib/upload-queue.mjs';
export type UploadJob={memberId?:string;moment:string;id:string;file:File;author:string;caption:string;status:'queued'|'uploading'|'done'|'error'|'cancelled'|'paused'|'duplicate';progress:number;message:string;validationError:string;previewHint:string};
function queueTitle(s:ReturnType<typeof uploadQueueSummary>,demo:boolean){
 if(s.complete){
  if(demo)return 'Prueba completada.';
  if(!s.done)return s.total===1?'Este recuerdo ya estaba en el álbum.':'Estos recuerdos ya estaban en el álbum.';
  return s.total===1?'Tu recuerdo ya está en el álbum.':'Tus recuerdos ya están en el álbum.';
 }
 if(s.active||s.waiting)return s.total===1?'Tu recuerdo, en camino.':'Tus recuerdos, en camino.';
 if(s.failed)return s.failed===1?'Hay un archivo por revisar.':'Hay archivos por revisar.';
 if(s.paused)return 'Subida en pausa.';
 return s.cancelled===s.total?'Subida cancelada.':'Subida finalizada.';
}
export default function UploadQueue({jobs,online,demo=false,onAdd,onPause,onContinue,onRetry,onClear,onCancel,onResume,onPauseFile,onRemove}:{jobs:UploadJob[];online:boolean;demo?:boolean;onAdd:()=>void;onPause:()=>void;onContinue:()=>void;onRetry:()=>void;onClear:()=>void;onCancel:(job:UploadJob)=>void;onResume:(job:UploadJob)=>void;onPauseFile:()=>void;onRemove:(id:string)=>void}){
 const summary=uploadQueueSummary(jobs);
 return <section className={'upload-queue'+(summary.complete?' queue-complete':'')} aria-label="Estado de tus subidas">
  <div className="queue-heading"><div><span className="queue-eyebrow">TUS FOTOS Y VÍDEOS</span><h2>{queueTitle(summary,demo)}</h2></div><button className="small-link" onClick={onAdd}><Plus size={15}/> Añadir más</button></div>
  <div className="queue-overview"><p className="queue-summary" role="status">{summary.done+summary.duplicates} de {summary.total} {summary.total===1?'terminado':'terminados'}{summary.waiting?' · '+summary.waiting+' en espera':''}{summary.paused?' · '+summary.paused+' en pausa':''}{summary.failed?' · '+summary.failed+' por revisar':''}{summary.cancelled?' · '+summary.cancelled+(summary.cancelled===1?' cancelado':' cancelados'):''}</p>{summary.complete?<span className="queue-success"><Check size={16}/> {demo?'Prueba local · sin subir':!summary.done?'Sin duplicados':summary.done===1?'Original guardado':'Originales guardados'}</span>:<span className="queue-total-progress">{summary.percent}%</span>}</div>
  {!summary.complete&&<progress className="queue-progress" aria-label="Progreso total de los archivos" max={100} value={summary.percent}/>}
  <div className="queue-batch-actions">{(summary.active>0||summary.waiting>0)&&<button className="outline-btn" onClick={onPause}><Pause size={14}/> Pausar todo</button>}{summary.paused>0&&<button className="outline-btn" onClick={onContinue} disabled={!online}><Play size={14}/> Continuar ({summary.paused})</button>}{summary.retryable>0&&<button className="outline-btn" disabled={!online} onClick={onRetry}><RotateCcw size={14}/> Reintentar pendientes ({summary.retryable})</button>}{summary.done+summary.duplicates+summary.cancelled>0&&<button className="small-link" onClick={onClear}>Limpiar terminados</button>}</div>
  {(summary.active>0||summary.waiting>0||summary.paused>0)&&<p className="queue-keep-open">{!online?'Sin conexión. La cola seguirá cuando vuelva la red.':'Mantén esta pestaña abierta hasta terminar. Puedes seguir viendo el álbum.'}</p>}
  <details className="queue-file-details" open={!summary.complete}><summary>{summary.total===1?'Ver el archivo':`Ver los ${summary.total} archivos`}</summary>{jobs.map(j=><article key={j.id} className={'upload-job job-'+j.status}><UploadPreview file={j.file}/><div className="upload-job-info"><strong>{j.file.name}</strong><small className="upload-job-size">{(j.file.size/1048576).toLocaleString('es-ES',{maximumFractionDigits:1})} MB · {j.file.name.split('.').pop()?.toUpperCase()}</small><small>{j.status==='queued'?'En espera':j.message}</small>{j.previewHint&&!j.validationError&&<small className="upload-preview-hint">{j.previewHint}</small>}{j.status==='uploading'&&<progress aria-label={'Progreso de '+j.file.name} value={j.progress} max={100}/>}</div><span>{j.status==='uploading'?j.progress+'%':j.status==='done'?'✓':j.status==='duplicate'?'Ya compartido':''}</span>{j.status==='uploading'&&<button className="small-link" onClick={onPauseFile}>Pausar</button>}{['error','paused','cancelled'].includes(j.status)&&!j.validationError&&<button className="small-link" disabled={!online} onClick={()=>onResume(j)}>{j.status==='paused'?'Continuar':'Reintentar'}</button>}{(j.status==='queued'||j.status==='uploading'||j.status==='paused')&&<button className="small-link" onClick={()=>onCancel(j)}>Cancelar</button>}{!['queued','uploading','paused'].includes(j.status)&&<button className="icon-btn queue-remove" aria-label={'Quitar de la lista '+j.file.name} onClick={()=>onRemove(j.id)}><X size={14}/></button>}</article>)}</details>
 </section>;
}
