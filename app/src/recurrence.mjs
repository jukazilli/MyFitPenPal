import {nutrients,positive} from './model.mjs';
export function validDate(date){return typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date+'T12:00:00Z'))&&new Date(date+'T12:00:00Z').toISOString().slice(0,10)===date}
export function nextDate(date){if(!validDate(date))throw Error('Data inválida');const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10)}
export const weekday=date=>new Date(date+'T12:00:00Z').getUTCDay()||7;
export const latestVersion=versions=>versions.at(-1)||null;
export function versionForDate(versions,date){return [...versions].reverse().find(v=>v.effective<=date)||null}
const clone=v=>JSON.parse(JSON.stringify(v));
export function snapshotItem(entry){
 const qty=positive(entry.qty);
 if(!qty||!Number.isInteger(entry.meal)||entry.meal<0||entry.meal>6||!['g','porção'].includes(entry.unit)||!entry.name)throw Error('Alimento, refeição ou quantidade inválida.');
 const nutrition=Object.fromEntries(nutrients.map(k=>{
  const n=entry.nutrition?.[k];if(n===null||n===undefined||!Number.isFinite(Number(n))||Number(n)<0)throw Error('Composição nutricional indisponível.');
  return [k,Number(n)]
 }));
 // Legacy rows do not carry a catalog ID: keep their identity, never match by name.
 const sourceId=entry.sourceId||entry.id;
 if(typeof sourceId!=='string'||!sourceId)throw Error('Identificador ausente.');
 return {id:entry.id||crypto.randomUUID(),sourceId,name:String(entry.name),meal:entry.meal,qty,unit:entry.unit,nutrition};
}
// Aggregate repeated entries only when same meal, source AND unit. Keep full snapshot of totals.
const key=i=>JSON.stringify([i.meal,i.sourceId,i.unit]);
export function normalizeItems(items){
 const map=new Map();
 for(const raw of items){
  const x=snapshotItem(raw),k=key(x),old=map.get(k);
  if(old){old.qty+=x.qty;if(!positive(old.qty))throw Error('Quantidade acumulada inválida.');for(const n of nutrients)old.nutrition[n]+=x.nutrition[n]}
  else map.set(k,x);
 }
 return [...map.values()].sort((a,b)=>a.meal-b.meal||a.name.localeCompare(b.name,'pt-BR')||key(a).localeCompare(key(b)))
}
export function resizeItem(item,qty){qty=positive(qty);if(!qty)throw Error('Informe uma quantidade válida.');return {...item,qty,nutrition:Object.fromEntries(nutrients.map(k=>[k,item.nutrition[k]*qty/item.qty]))}}
const approx=(a,b)=>Math.abs(a-b)<=1e-7*Math.max(1,Math.abs(a),Math.abs(b));
function changed(a,b){return !approx(a.qty,b.qty)||a.name!==b.name||nutrients.some(k=>!approx(a.nutrition[k],b.nutrition[k]))}
export function diffVersions(before,after){
 const a=new Map(normalizeItems(before?.items||[]).map(i=>[key(i),i])),b=new Map(normalizeItems(after.items||[]).map(i=>[key(i),i]));
 const diff={unchanged:[],added:[],removed:[],modified:[],moved:[],settingsChanged:JSON.stringify(before?.days||[])!==JSON.stringify(after.days||[])};
 for(const [k,x] of a){const y=b.get(k);if(!y)diff.removed.push(x);else if(changed(x,y))diff.modified.push({before:x,after:y});else diff.unchanged.push(y)}
 for(const [k,y] of b)if(!a.has(k))diff.added.push(y);
 // Classify move only when unambiguous one-to-one. Ambiguity stays remove/add.
 for(const x of [...diff.removed]){
  const matches=diff.added.filter(y=>y.sourceId===x.sourceId&&y.unit===x.unit);
  if(matches.length===1&&diff.removed.filter(z=>z.sourceId===x.sourceId&&z.unit===x.unit).length===1){
    const y=matches[0];diff.moved.push({before:x,after:y});diff.removed=diff.removed.filter(z=>z!==x);diff.added=diff.added.filter(z=>z!==y)
  }
 }
 return diff
}
export function publishVersion(versions,draft,{today,expectedId= null,protectedDates=[]}={}){
 if(!validDate(today)||!validDate(draft.effective)||draft.effective<=today)throw Error('A vigência deve começar após hoje, preservando o diário.');
 const previous=latestVersion(versions);
 if((previous?.id||null)!==expectedId)throw Error('O plano mudou. Reabra e revise a versão mais recente.');
 if(previous&&draft.effective<previous.effective)throw Error('A nova vigência não pode anteceder a última revisão programada.');
 const days=[...new Set(draft.days.map(Number))].sort((a,b)=>a-b);
 if(days.some(d=>!Number.isInteger(d)||d<1||d>7))throw Error('Dias da semana inválidos.');
 const items=normalizeItems(draft.items);
 if(!days.length&&!previous)throw Error('Selecione os dias de repetição.');
 if(days.length&&!items.length)throw Error('Inclua pelo menos um alimento ou pause o plano.');
 // Pause uses no selected days, but keeps items so a later resume is easy.
 if(protectedDates.some(d=>d>=draft.effective))throw Error('Há uma alteração pontual ou consumo em uma data futura. Escolha uma vigência posterior a esses registros.');
 const next={id:crypto.randomUUID(),revision:(previous?.revision||0)+1,effective:draft.effective,days,items:clone(items)};
 const diff=diffVersions(previous,next);
 if(previous&&!diff.added.length&&!diff.removed.length&&!diff.modified.length&&!diff.moved.length&&!diff.settingsChanged)return {versions,version:previous,diff,noop:true};
 return {versions:[...versions,next],version:next,diff,noop:false};
}
export function recurringForDate(versions,exceptions,consumed,date){
 if(!validDate(date))return [];
 const v=versionForDate(versions,date);
 if(!v||!v.days.includes(weekday(date)))return [];
 return v.items.flatMap(x=>{
  const occurrenceId=JSON.stringify([v.id,date,key(x)]),ref={occurrenceId,versionId:v.id,date};
  if(consumed.some(c=>c.planRef?.occurrenceId===occurrenceId))return [];
  const exception=exceptions.find(e=>e.occurrenceId===occurrenceId);
  if(exception?.kind==='skip')return [];
  const item=exception?.kind==='resize'?resizeItem(x,exception.qty):x;
  return [{...clone(item),id:occurrenceId,date,planRef:ref}]
 })
}
export function upsertException(exceptions,item,kind,qty){
 if(!item.planRef||!['skip','resize'].includes(kind))throw Error('Alteração inválida.');
 if(kind==='resize'&&!positive(qty))throw Error('Quantidade inválida.');
 const prior=exceptions.find(e=>e.occurrenceId===item.planRef.occurrenceId);
 // A temporary removal must not erase a previous one-day quantity adjustment.
 const restoreQty=prior?.kind==='resize'?prior.qty:prior?.restoreQty;
 return [...exceptions.filter(e=>e.occurrenceId!==item.planRef.occurrenceId),{...item.planRef,kind,...(kind==='resize'?{qty:positive(qty)}:positive(restoreQty)?{restoreQty:positive(restoreQty)}:{})}]
}

// Repeat the selected day's meals as a plan, never as future consumption.
// A projected occurrence already registered as consumed is excluded by recurringForDate.
export function snapshotDay({versions,exceptions,consumed,planned,date}){
 return normalizeItems([...planned.filter(x=>x.date===date),...consumed.filter(x=>x.date===date),...recurringForDate(versions,exceptions,consumed,date)])
}

// Choose a future start which does not overwrite a selected source day, a scheduled
// revision or any already-recorded future exception/manual meal.
export function repeatEffective({today,sourceDate=null,previous=null,protectedDates=[]}){
 let effective=nextDate(sourceDate&&sourceDate>today?sourceDate:today);
 if(previous?.effective>effective)effective=previous.effective;
 for(const date of protectedDates)if(validDate(date)&&date>=effective)effective=nextDate(date);
 return effective;
}
