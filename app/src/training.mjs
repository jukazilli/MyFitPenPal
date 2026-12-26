// Routine (container) -> training (template) -> exercises/series -> independent session.
import {validSeries} from './workout-records.mjs';
import {validDate} from './recurrence.mjs';
const uid=()=>crypto.randomUUID(),clone=x=>structuredClone(x);
const nameOf=x=>{const name=String(x??'').trim().slice(0,160);if(!name)throw Error('Informe um nome.');return name};
export const exerciseCatalog=[
 ['chair','Sentar e levantar','bw'],['arms','Elevação de braços','bw'],['mobility','Mobilidade de ombros','bw'],
 ['row','Remada na máquina','kg'],['leg','Leg press','kg'],['press','Supino na máquina','kg']
].map(([id,name,type])=>({id,name,type,gif:null}));
export const newSet=()=>({id:uid(),load:'',reps:'',rest:0});
export function newExercise(id){const c=exerciseCatalog.find(x=>x.id===id);if(!c)throw Error('Exercício indisponível.');return {id:uid(),catalogId:c.id,name:c.name,type:c.type,gif:c.gif,sets:[newSet(),newSet()]}}
export const newTraining=()=>({id:uid(),name:'',days:[],time:'',revision:0,exercises:[]});
export const newRoutine=name=>({id:uid(),name:nameOf(name),trainings:[]});
const suggestion=(id,name,desc,image,groups)=>({id,name,desc,image,trainings:groups.map((ids,i)=>({id:id+'-'+i,name:'Treino '+String.fromCharCode(65+i),days:[],time:'',revision:0,exercises:ids.map((c,j)=>({...newExercise(c),id:id+'-'+i+'-'+j,sets:[0,1].map(k=>({...newSet(),id:id+'-'+i+'-'+j+'-'+k}))}))}))});
export const suggestions=[
 suggestion('home','Treino em casa','Movimentos sem equipamentos','home-workout',[['chair','arms'],['mobility','chair']]),
 suggestion('gym','Treino na academia','Exercícios com equipamentos','gym',[['row','leg'],['press','row']]),
 suggestion('muscle','Saúde muscular','Força e mobilidade','',[['chair','row','mobility']])
];
export function copyRoutine(g){return {...clone(g),id:uid(),trainings:g.trainings.map(t=>({...clone(t),id:uid(),revision:0,exercises:t.exercises.map(e=>({...clone(e),id:uid(),sets:e.sets.map(s=>({...s,id:uid()}))}))}))}}
const restValue=v=>{const n=Number(v);if(!Number.isInteger(n)||n<0||n>3600)throw Error('Informe um descanso de 0 a 3600 segundos.');return n};
const normalizeTarget=(s,type)=>{const load=String(s.load??'').trim().replace(',','.'),reps=String(s.reps??'').trim();if(reps)validSeries({load:type==='kg'?load:'',reps});else if(type==='kg'&&load)validSeries({load,reps:'1'});return {...s,load:type==='kg'?load:'',reps,rest:restValue(s.rest)}};
export function validateTraining(t){
 const name=nameOf(t.name);if(!t.exercises.length)throw Error('Adicione pelo menos um exercício.');
 if(t.exercises.length>40)throw Error('Limite de 40 exercícios por treino.');
 const days=[...new Set(t.days)];if(days.some(x=>!Number.isInteger(x)||x<0||x>6))throw Error('Dias inválidos.');
 if(t.time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(t.time))throw Error('Horário inválido.');
 return {...t,name,days:days.sort(),exercises:t.exercises.map(e=>{if(!e.sets.length||e.sets.length>40)throw Error('Mantenha de 1 a 40 séries por exercício.');return {...e,name:nameOf(e.name),sets:e.sets.map(s=>normalizeTarget(s,e.type))}})};
}
export function saveTraining(routines,gid,t){const group=routines.find(g=>g.id===gid);if(!group)throw Error('Rotina indisponível.');const valid=validateTraining(t),old=group.trainings.find(w=>w.id===t.id);return routines.map(g=>g.id===gid?{...g,trainings:old?g.trainings.map(w=>w.id===t.id?{...valid,revision:(w.revision||0)+1}:w):[...g.trainings,valid]}:g)}
function previous(history,e,i){const list=[...history].sort((a,b)=>(b.finishedAt||b.date||'').localeCompare(a.finishedAt||a.date||''));for(const h of list){const rows=h.series.filter(r=>(e.catalogId&&r.catalogId===e.catalogId)||(!r.catalogId&&r.exercise===e.name));const hit=rows.some(r=>Number.isInteger(r.ordinal))?rows.find(r=>r.ordinal===i):rows[i];if(hit)return hit}return null}
export function beginSession(t,gid,history=[],now=Date.now()){
 const ex=t.exercises.map(e=>({...clone(e),sets:undefined})),series=t.exercises.flatMap(e=>e.sets.map((s,i)=>{const p=previous(history,e,i);return {id:uid(),templateSetId:s.id,exerciseId:e.id,load:'',reps:'',targetLoad:s.load, targetReps:s.reps,previousLoad:p?.load??'',previousReps:p?.reps??'',rest:s.rest,done:false}}));
 return {version:2,id:uid(),name:t.name,routineId:gid||null,trainingId:t.id,sourceRevision:t.revision||0,sourceStructure:structureSignature(t),exercises:ex,series,startedAt:new Date(now).toISOString(),restUntil:null,restOwner:null};
}
export function migrateTrainingDraft(d){
 if(!d||d.version===2)return d;
 const exercises=d.exercises.map(n=>{const c=exerciseCatalog.find(x=>x.name===n);return {id:uid(),catalogId:c?.id||null,name:n,type:c?.type||'kg',gif:null}});
 return {...d,version:2,routineId:null,trainingId:null,sourceRevision:null,startedAt:null,restUntil:null,restOwner:null,exercises,series:d.series.filter(s=>exercises[s.exerciseIndex]).map(s=>({...s,exerciseId:exercises[s.exerciseIndex].id,templateSetId:uid(),rest:0,targetLoad:'',targetReps:'',previousLoad:'',previousReps:''}))};
}
export function rowsFor(d,eid){return d.series.filter(s=>s.exerciseId===eid)}
function rowOf(d,id){const r=d.series.find(s=>s.id===id);if(!r)throw Error('Série indisponível.');return r}
function exerciseOf(d,id){const e=d.exercises.find(x=>x.id===id);if(!e)throw Error('Exercício indisponível.');return e}
function patchRow(d,id,patch){return {...d,series:d.series.map(s=>s.id===id?{...s,...patch}:s)}}
function clearOwner(d,id){return d.restOwner===id?{...d,restOwner:null,restUntil:null}:d}
export function updateSessionSet(d,id,field,value){const r=rowOf(d,id);if(!['load','reps'].includes(field))throw Error('Campo inválido.');value=String(value).slice(0,20);if(r[field]===value)return d;return clearOwner(patchRow(d,id,{[field]:value,done:false}),id)}
export function confirmSessionSet(d,id,now=Date.now()){
 const r=rowOf(d,id),e=exerciseOf(d,r.exerciseId);
 if(r.done)return clearOwner(patchRow(d,id,{done:false}),id);
 const reps=r.reps.trim()?r.reps:r.previousReps||r.targetReps,load=e.type==='kg'?(r.load.trim()?r.load:r.previousLoad||r.targetLoad):'';
 if(e.type==='kg'&&String(load).trim()==='')throw Error('Informe a carga em kg (0 se aplicável).');
 const normalized=validSeries({reps,load});
 return {...patchRow(d,id,{...normalized,done:true}),restOwner:r.rest>0?id:null,restUntil:r.rest>0?now+r.rest*1000:null};
}
export function setRest(d,id,value,now=Date.now()){rowOf(d,id);const rest=restValue(value),next=patchRow(d,id,{rest});return d.restOwner===id?{...next,restOwner:rest?id:null,restUntil:rest?now+rest*1000:null}:next}
export const skipRest=d=>({...d,restUntil:null,restOwner:null});
export function addSessionSet(d,eid){exerciseOf(d,eid);const rows=rowsFor(d,eid);if(rows.length>=40)throw Error('Limite de 40 séries.');const last=rows.at(-1);return {...d,series:[...d.series,{id:uid(),templateSetId:uid(),exerciseId:eid,load:'',reps:'',targetLoad:last?.targetLoad||'',targetReps:last?.targetReps||'',previousLoad:'',previousReps:'',rest:last?.rest||0,done:false}]} }
export function removeSessionSet(d,id){const r=rowOf(d,id);if(rowsFor(d,r.exerciseId).length<=1)throw Error('Mantenha pelo menos uma série.');return clearOwner({...d,series:d.series.filter(s=>s.id!==id)},id)}
export function addSessionExercise(d,cid){if(d.exercises.length>=40)throw Error('Limite de 40 exercícios.');const e=newExercise(cid),{sets,...exercise}=e;let next={...d,exercises:[...d.exercises,exercise]};for(const s of sets)next=addSessionSet(next,e.id);return next}
export function removeSessionExercise(d,eid){exerciseOf(d,eid);const rows=rowsFor(d,eid);let next={...d,exercises:d.exercises.filter(e=>e.id!==eid),series:d.series.filter(s=>s.exerciseId!==eid)};for(const s of rows)next=clearOwner(next,s.id);return next}
export function moveExercise(d,eid,delta){const exercises=[...d.exercises],i=exercises.findIndex(e=>e.id===eid),j=i+delta;if(i<0||j<0||j>=exercises.length)return d;[exercises[i],exercises[j]]=[exercises[j],exercises[i]];return {...d,exercises}}
export function replaceExercise(d,eid,cid){const i=d.exercises.findIndex(e=>e.id===eid);if(i<0)throw Error('Exercício indisponível.');const next=addSessionExercise(removeSessionExercise(d,eid),cid),exercises=[...next.exercises],e=exercises.pop();exercises.splice(i,0,e);return {...next,exercises}}
export function sessionStats(d){const done=d.series.filter(s=>s.done);return {done:done.length,total:d.series.length,volume:done.reduce((n,s)=>n+(d.exercises.find(e=>e.id===s.exerciseId)?.type==='kg'?Number(s.load)*Number(s.reps):0),0)}}
export function sessionRecord(d,name,date,now=Date.now()){
 if(!validDate(date))throw Error('Data inválida.');const series=d.exercises.flatMap(e=>rowsFor(d,e.id).flatMap((r,i)=>r.done?[{id:r.id,exercise:e.name,exerciseId:e.id,catalogId:e.catalogId,ordinal:i,type:e.type,rest:r.rest,...validSeries(r)}]:[]));if(!series.length)throw Error('Conclua pelo menos uma série realizada antes de finalizar.');
 return {id:d.id,name:nameOf(name),date,routineId:d.routineId,trainingId:d.trainingId,sourceRevision:d.sourceRevision,startedAt:d.startedAt,finishedAt:new Date(now).toISOString(),duration:d.startedAt?Math.max(0,Math.floor((now-Date.parse(d.startedAt))/1000)):null,series};
}
function structure(t){return t.exercises.map(e=>({id:e.id,catalogId:e.catalogId,name:e.name,type:e.type,gif:e.gif??null,sets:e.sets.map(s=>({id:s.id,load:s.load||'',reps:s.reps||'',rest:s.rest||0}))}))}
export const structureSignature=t=>JSON.stringify(structure(t));
export function structuralTemplate(d,t){return {...t,exercises:d.exercises.map(e=>({...e,sets:rowsFor(d,e.id).map(r=>({id:r.templateSetId||r.id,load:r.targetLoad||'',reps:r.targetReps||'',rest:r.rest}))}))}}
export function hasStructureChanges(d,t){return !!t&&structureSignature(structuralTemplate(d,t))!==d.sourceStructure}
export function applyStructure(routines,d){const g=routines.find(g=>g.id===d.routineId),t=g?.trainings.find(t=>t.id===d.trainingId);if(!t||t.revision!==d.sourceRevision||structureSignature(t)!==d.sourceStructure)throw Error('O treino original mudou. Salve a sessão sem aplicar à rotina.');if(!hasStructureChanges(d,t))return routines;return saveTraining(routines,g.id,structuralTemplate(d,t))}
