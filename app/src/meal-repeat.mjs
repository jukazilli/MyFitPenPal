// Weekday repetitions are versioned independently for each meal. Old day-wide
// plans remain readable until a meal receives its first new revision.
import {validDate,weekday,versionForDate,latestVersion,recurringForDate,repeatEffective,normalizeItems,snapshotItem,resizeItem,upsertException,diffVersions} from './recurrence.mjs';

export const WEEKDAYS=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
export const WEEKDAY_NAMES=['Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado','Domingo'];
export const weekdays=[1,2,3,4,5,6,7];
export const identity=x=>JSON.stringify([x.meal,x.sourceId||x.id,x.unit]);
const latestMeal=(versions,meal)=>versions.findLast(v=>v.meal===meal)||null;
const mealVersionForDate=(versions,meal,date)=>versions.findLast(v=>v.meal===meal&&v.effective<=date)||null;
const validMeal=meal=>Number.isInteger(meal)&&meal>=0&&meal<7;
const emptySlots=()=>Object.fromEntries(weekdays.map(day=>[day,[]]));

export function slotsForMeal(legacy,versions,meal,date){
 const v=mealVersionForDate(versions,meal,date);
 if(v)return structuredClone(v.slots);
 const prior=versionForDate(legacy,date),slots=emptySlots();
 if(prior)for(const day of prior.days)slots[day]=normalizeItems(prior.items.filter(x=>x.meal===meal));
 return slots;
}
export function projectMeals(legacy,versions,exceptions,consumed,date){
 if(!validDate(date))return [];
 const active=new Map(weekdays.map(d=>[d-1,mealVersionForDate(versions,d-1,date)]));
 const items=recurringForDate(legacy,exceptions,consumed,date).filter(x=>!active.get(x.meal));
 for(const [meal,v] of active){
  if(!v)continue;
  for(const x of v.slots[weekday(date)]||[]){
   const occurrenceId=JSON.stringify([v.id,date,identity(x)]);
   if(consumed.some(c=>c.planRef?.occurrenceId===occurrenceId))continue;
   const exception=exceptions.find(e=>e.occurrenceId===occurrenceId);
   if(exception?.kind==='skip')continue;
   const item=exception?.kind==='resize'?resizeItem(x,exception.qty):x;
   items.push({...structuredClone(item),id:occurrenceId,date,planRef:{occurrenceId,versionId:v.id,date,meal}});
  }
 }
 return items;
}
function exceptionMeal(e){
 if(validMeal(e.meal))return e.meal;
 // Legacy occurrenceId = [version ID, date, JSON identity].
 try{const [, ,key]=JSON.parse(e.occurrenceId);const [meal]=JSON.parse(key);return validMeal(meal)?meal:null}catch{return null}
}
export function mealEffective(state,{meal,today,sourceDate}){
 if(!validMeal(meal)||!validDate(today)||!validDate(sourceDate))throw Error('Data ou refeição inválida.');
 const previous=latestMeal(state.mealRepeatVersions,meal)||latestVersion(state.mealPlanVersions);
 const protectedDates=[...state.planned,...state.consumed].filter(x=>x.meal===meal).map(x=>x.date);
 for(const e of state.mealPlanExceptions){const m=exceptionMeal(e);if(m===null||m===meal)protectedDates.push(e.date)}
 return repeatEffective({today,sourceDate,previous,protectedDates});
}
function sameSlots(a,b){
 return weekdays.every(d=>{const x=diffVersions({items:a[d],days:[]},{items:b[d],days:[]});return !x.added.length&&!x.removed.length&&!x.modified.length&&!x.moved.length});
}
export function reviseMeal(state,{meal,today,sourceDate,items,days,mode='add'}){
 if(!validMeal(meal)||!['add','replace','remove'].includes(mode))throw Error('Refeição inválida.');
 const selected=[...new Set(days.map(Number))].sort((a,b)=>a-b);
 if(selected.some(d=>!weekdays.includes(d)))throw Error('Dias de repetição inválidos.');
 if(mode!=='remove'&&!selected.length)throw Error('Selecione pelo menos um dia de repetição.');
 const normalized=normalizeItems(items);
 if(!normalized.length||normalized.some(x=>x.meal!==meal))throw Error('Selecione os alimentos da refeição.');
 const effective=mealEffective(state,{meal,today,sourceDate}),latest=latestMeal(state.mealRepeatVersions,meal);
 const before=slotsForMeal(state.mealPlanVersions,state.mealRepeatVersions,meal,effective),after=structuredClone(before);
 const keys=new Set(normalized.map(identity));
 for(const d of weekdays){
  const keep=mode==='add'&&!selected.includes(d);
  if(keep)continue;
  // Only matching foods in this meal/weekday change. Other meals and foods survive.
  after[d]=after[d].filter(x=>!keys.has(identity(x)));
  if(mode!=='remove'&&selected.includes(d))after[d]=normalizeItems([...after[d],...normalized]);
 }
 if(sameSlots(before,after))return {versions:state.mealRepeatVersions,version:null,effective,noop:true};
 const version={id:crypto.randomUUID(),meal,revision:(latest?.revision||0)+1,effective,slots:after,previousId:latest?.id||versionForDate(state.mealPlanVersions,effective)?.id||null};
 return {versions:[...state.mealRepeatVersions,version],version,effective,noop:false};
}
export function daysForItem(state,item,today){
 const effective=mealEffective(state,{meal:item.meal,sourceDate:item.date,today});
 const slots=slotsForMeal(state.mealPlanVersions,state.mealRepeatVersions,item.meal,effective);
 return weekdays.filter(d=>slots[d].some(x=>identity(x)===identity(item)));
}

// Register a selected batch on the source date, separately from future plans.
// Returns all changed lists for a single atomic localStorage save.
export function registerMeal(state,{date,today,meal,items,consumed,repeat,days=[]}){
 if(!validMeal(meal)||!validDate(date)||!validDate(today))throw Error('Data ou refeição inválida.');
 if(consumed&&date>today)throw Error('Registre consumo apenas em datas já ocorridas.');
 const selected=normalizeItems(items);
 if(!selected.length||selected.some(x=>x.meal!==meal))throw Error('Selecione pelo menos um alimento.');
 let planned=[...state.planned],actual=[...state.consumed],exceptions=[...state.mealPlanExceptions],versions=state.mealRepeatVersions;
 const occurrences=projectMeals(state.mealPlanVersions,versions,exceptions,actual,date);
 for(const item of selected){
  const matches=planned.filter(x=>x.date===date&&identity(x)===identity(item));
  const recurring=occurrences.find(x=>identity(x)===identity(item));
  if(matches.length>1||(matches.length&&recurring))throw Error('Há registros planejados duplicados. Revise a refeição antes de salvar.');
  const existing=matches[0],entry={...item,id:existing?.id||crypto.randomUUID(),date};
  if(consumed){
   if(existing)planned=planned.filter(x=>x.id!==existing.id);
   actual.push({...entry,...(recurring?{planRef:recurring.planRef}:{})});
  }else if(recurring){
   // One occurrence is resized rather than duplicated; future rules only change if requested.
   exceptions=upsertException(exceptions,recurring,'resize',item.qty);
  }else if(existing){
   planned=planned.map(x=>x.id===existing.id?entry:x);
  }else planned.push(entry);
 }
 let revision=null,effective=null;
 if(repeat){
  const res=reviseMeal({...state,planned,consumed:actual,mealPlanExceptions:exceptions},{meal,today,sourceDate:date,items:selected,days,mode:'add'});
  versions=res.versions;revision=res.version;effective=res.effective;
 }
 return {planned,consumed:actual,mealPlanExceptions:exceptions,mealRepeatVersions:versions,revision,effective};
}

export function editMealOccurrence(state,{item,today,qty,remove=false,alsoFuture=false,days=[]}){
 const current=projectMeals(state.mealPlanVersions,state.mealRepeatVersions,state.mealPlanExceptions,state.consumed,item.date).find(x=>x.id===item.id);
 if(!current)throw Error('O registro já foi alterado.');
 const next=remove?current:resizeItem(current,qty);
 const exceptions=upsertException(state.mealPlanExceptions,current,remove?'skip':'resize',qty);
 let versions=state.mealRepeatVersions,effective=null;
 if(alsoFuture){
  const r=reviseMeal({...state,mealPlanExceptions:exceptions},{meal:current.meal,today,sourceDate:current.date,items:[snapshotItem(next)],days,mode:remove?'remove':'replace'});
  versions=r.versions;effective=r.effective;
 }
 return {mealPlanExceptions:exceptions,mealRepeatVersions:versions,effective};
}
