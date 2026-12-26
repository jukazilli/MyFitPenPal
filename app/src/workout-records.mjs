import {validDate} from './recurrence.mjs';
import {replaceById} from './personal-records.mjs';

const uuid=()=>crypto.randomUUID(),str=v=>String(v??'').trim();
export function validSeries(row){
 const reps=str(row.reps),load=str(row.load).replace(',','.');
 if(!/^\d+$/.test(reps)||!Number.isSafeInteger(Number(reps))||Number(reps)<=0||Number(reps)>100000)throw Error('Informe um número inteiro positivo de repetições.');
 if(load&&!/^\d+(\.\d+)?$/.test(load)||load&&(!Number.isFinite(Number(load))||Number(load)<0||Number(load)>100000))throw Error('Informe uma carga válida em kg ou deixe em branco.');
 return {load:load?String(Number(load)):'',reps:String(Number(reps))};
}
export function makeWorkoutDraft(plan,planIndex,exerciseIndex=0){
 if(!plan?.ex?.length||!Number.isInteger(exerciseIndex)||exerciseIndex<0||exerciseIndex>=plan.ex.length)throw Error('Plano indisponível.');
 return {id:uuid(),planIndex,name:plan.name,exercises:[...plan.ex],position:exerciseIndex,series:plan.ex.map((exercise,i)=>({id:uuid(),exerciseIndex:i,load:'',reps:'',done:false}))};
}
export function addDraftSeries(draft){
 if(!draft||draft.series.length>=100)throw Error('Limite de registros desta sessão.');
 return {...draft,series:[...draft.series,{id:uuid(),exerciseIndex:draft.position,load:'',reps:'',done:false}]};
}
export function updateDraftSeries(draft,id,field,value){
 const row=draft?.series.find(x=>x.id===id);if(!row||!['load','reps'].includes(field))throw Error('Série não encontrada.');
 return {...draft,series:draft.series.map(x=>x.id===id?{...x,[field]:String(value).slice(0,20),done:row[field]===value?row.done:false}:x)};
}
export function toggleDraftSeries(draft,id){
 const row=draft?.series.find(x=>x.id===id);if(!row)throw Error('Série não encontrada.');
 const normalized=row.done?{}:validSeries(row);
 return {...draft,series:draft.series.map(x=>x.id===id?{...x,...normalized,done:!row.done}:x)};
}
export function finishDraft(draft,today){
 if(!draft||!validDate(today))throw Error('Sessão indisponível.');
 const series=draft.series.filter(x=>x.done).map(x=>{const exercise=draft.exercises[x.exerciseIndex];if(!exercise)throw Error('Exercício indisponível.');return {id:x.id,exercise,...validSeries(x)}});
 if(!series.length)throw Error('Conclua pelo menos uma série realizada antes de finalizar.');
 return {id:draft.id,name:draft.name,date:today,series};
}
export function saveWorkoutHistory(workouts,id,F,series,today){
 const old=workouts.find(x=>x.id===id);if(!old)throw Error('A sessão não está mais disponível.');
 if(!validDate(F.date)||F.date>today)throw Error('Informe uma data já ocorrida.');
 if(!series.length)throw Error('Mantenha pelo menos uma série ou exclua a sessão.');
 if(series.length>100)throw Error('Limite de registros desta sessão.');
 const saved=series.map(x=>{const exercise=str(x.exercise).slice(0,160);if(!exercise)throw Error('Informe o exercício realizado.');const before=old.series.find(s=>s.id===x.id);const unchanged=before?.exercise===exercise;return {...(unchanged?before:{}),id:x.id||uuid(),exercise,...validSeries(x)}});
 return replaceById(workouts,{...old,date:F.date,series:saved});
}
