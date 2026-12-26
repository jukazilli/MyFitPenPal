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
export function reviseMeal(state,{meal,today,sourceDate,items,days,mode='add',preserveRetained=false}){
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
  if(mode!=='remove'&&selected.includes(d)){
   const replacements=normalized.map(x=>preserveRetained?(before[d].find(i=>identity(i)===identity(x))||x):x);
   after[d]=normalizeItems([...after[d],...replacements]);
  }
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
 // Ignoring skips reveals the underlying occurrence identity. Re-adding a
 // skipped food restores/consumes that occurrence, never creates a second row.
 const all=projectMeals(state.mealPlanVersions,versions,exceptions.filter(x=>x.kind!=='skip'),actual,date);
 for(const item of selected){
  const matches=planned.filter(x=>x.date===date&&identity(x)===identity(item));
  const active=occurrences.find(x=>identity(x)===identity(item));
  const recurring=active||all.find(x=>identity(x)===identity(item));
  if(matches.length>1||(matches.length&&active))throw Error('Há registros planejados duplicados. Revise a refeição antes de salvar.');
  const existing=matches[0],entry={...item,id:existing?.id||crypto.randomUUID(),date};
  if(consumed){
   if(existing)planned=planned.filter(x=>x.id!==existing.id);
   if(recurring&&!active)exceptions=upsertException(exceptions,recurring,'resize',item.qty);
   actual.push({...entry,...(recurring?{planRef:recurring.planRef}:{})});
  }else if(recurring){
   if(existing)planned=planned.filter(x=>x.id!==existing.id);
   // No duplicate and no unnecessary override when quantity is unchanged.
   if(!active||Number(active.qty)!==Number(item.qty))exceptions=upsertException(exceptions,recurring,'resize',item.qty);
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

// All entry types use the same mutation path. The current occurrence is
// explicitly edited/deleted, and the future revision is entirely optional.
export function updateMealItem(state,{kind,item,today,qty,remove=false,alsoFuture=false,repeat=true,days=[]}){
 if(!validDate(today)||!validDate(item?.date)||!['planned','consumed','occurrence'].includes(kind))throw Error('Registro inválido.');
 let planned=state.planned,actual=state.consumed,exceptions=state.mealPlanExceptions,versions=state.mealRepeatVersions;
 const current=kind==='occurrence'
  ?projectMeals(state.mealPlanVersions,versions,exceptions,actual,item.date).find(x=>x.id===item.id)
  :(kind==='planned'?planned:actual).find(x=>x.id===item.id&&x.date===item.date&&x.meal===item.meal&&identity(x)===identity(item));
 if(!current)throw Error('O registro já foi alterado.');
 const next=remove?current:resizeItem(current,qty);
 const changed=!remove&&Number(next.qty)!==Number(current.qty);
 if(kind==='occurrence'){
  if(remove||changed)exceptions=upsertException(exceptions,current,remove?'skip':'resize',qty);
 }else if(kind==='planned'){
  if(remove)planned=planned.filter(x=>x.id!==current.id);
  else if(changed)planned=planned.map(x=>x.id===current.id?next:x);
 }else{
  if(remove){
   actual=actual.filter(x=>x.id!==current.id);
   // Deleting a linked consumed occurrence deletes the item on that date,
   // rather than making it silently reappear in Planned. Restore is explicit.
   if(current.planRef&&!actual.some(x=>x.planRef?.occurrenceId===current.planRef.occurrenceId)){
    const projected=projectMeals(state.mealPlanVersions,versions,exceptions,actual,current.date).find(x=>x.planRef.occurrenceId===current.planRef.occurrenceId);
    if(projected)exceptions=upsertException(exceptions,projected,'skip');
   }
  }else if(changed)actual=actual.map(x=>x.id===current.id?next:x);
 }
 let effective=null,revision=null;
 if(alsoFuture){
  const ending=remove||!repeat;
  const r=reviseMeal({...state,planned,consumed:actual,mealPlanExceptions:exceptions},{meal:current.meal,today,sourceDate:current.date,items:[snapshotItem(next)],days,mode:ending?'remove':'replace',preserveRetained:!changed});
  versions=r.versions;effective=r.effective;revision=r.version;
 }
 return {planned,consumed:actual,mealPlanExceptions:exceptions,mealRepeatVersions:versions,effective,revision};
}

// Compatibility for the previous domain entry point and its regression tests.
export function editMealOccurrence(state,options){return updateMealItem(state,{...options,kind:'occurrence'})}

export function restoreMealOccurrence(state,item){
 const skipped=state.mealPlanExceptions.find(e=>e.occurrenceId===item.planRef?.occurrenceId&&e.kind==='skip');
 if(!skipped)throw Error('O alimento não está mais removido.');
 const exceptions=state.mealPlanExceptions.filter(e=>e.occurrenceId!==skipped.occurrenceId);
 const occurrence=projectMeals(state.mealPlanVersions,state.mealRepeatVersions,exceptions,state.consumed,item.date).find(x=>x.planRef.occurrenceId===skipped.occurrenceId);
 if(!occurrence)throw Error('Esta ocorrência já foi alterada.');
 // Old versions could leave a manual planned row while an occurrence was
 // skipped. Refuse to create an invisible duplicate on restoration.
 if(state.planned.some(x=>x.date===item.date&&identity(x)===identity(occurrence)))throw Error('Já existe este alimento planejado neste dia. Edite ou remova o registro antes de restaurar.');
 return skipped.restoreQty?upsertException(exceptions,occurrence,'resize',skipped.restoreQty):exceptions;
}

// Reclassification is not deletion. Return only the selected consumption to
// planning and never mutate future rules or create a second planned identity.
export function undoMealConsumption(state,item){
 const current=state.consumed.find(x=>x.id===item.id&&x.date===item.date&&x.meal===item.meal&&identity(x)===identity(item));
 if(!current)throw Error('O consumo já foi alterado.');
 const actual=state.consumed.filter(x=>x.id!==current.id);
 let exceptions=state.mealPlanExceptions,planned=state.planned;
 if(planned.some(x=>x.date===current.date&&identity(x)===identity(current)))throw Error('Já existe este alimento planejado. Ajuste ou remova o registro planejado antes de desfazer.');
 if(current.planRef){
  if(actual.some(x=>x.planRef?.occurrenceId===current.planRef.occurrenceId))throw Error('Outro consumo está vinculado a esta ocorrência.');
  const candidate=projectMeals(state.mealPlanVersions,state.mealRepeatVersions,exceptions.filter(e=>e.kind!=='skip'),actual,current.date).find(x=>x.planRef.occurrenceId===current.planRef.occurrenceId);
  if(candidate){
   exceptions=upsertException(exceptions,candidate,'resize',current.qty);
   return {planned,consumed:actual,mealPlanExceptions:exceptions};
  }
 }
 if(projectMeals(state.mealPlanVersions,state.mealRepeatVersions,exceptions,actual,current.date).some(x=>identity(x)===identity(current)))throw Error('Já existe uma repetição deste alimento neste dia. Edite a ocorrência antes de desfazer.');
 const {planRef,...manual}=current;
 return {planned:[...planned,manual],consumed:actual,mealPlanExceptions:exceptions};
}

// Date/meal correction is limited to individual, unlinked entries. Recurring
// occurrences are anchored to their day; moving them would lose their audit trail.
export function moveMealItem(state,{kind,item,date,meal,today}){
 if(!['planned','consumed'].includes(kind)||!validDate(date)||!validDate(today)||!validMeal(meal))throw Error('Data ou refeição inválida.');
 if(kind==='consumed'&&date>today)throw Error('Registre consumo somente em datas já ocorridas.');
 const current=state[kind].find(x=>x.id===item.id&&x.date===item.date&&x.meal===item.meal&&identity(x)===identity(item));
 if(!current||current.planRef)throw Error('Corrija somente registros avulsos; ocorrências vinculadas mantêm seu dia original.');
 if(current.date===date&&current.meal===meal)return state[kind];
 const moved={...current,date,meal};
 const matching=x=>x.id!==current.id&&x.date===date&&identity(x)===identity(moved);
 if(state[kind].some(matching)||state.planned.some(matching)||projectMeals(state.mealPlanVersions,state.mealRepeatVersions,state.mealPlanExceptions,state.consumed,date).some(matching))throw Error('Já existe este alimento no destino. Revise a refeição antes de mover.');
 return state[kind].map(x=>x.id===current.id?moved:x);
}
