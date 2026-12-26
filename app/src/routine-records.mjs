import {ruleFor,readRule,sameRule,legacyInterval,firstUnresolved} from './calendar-repeat.mjs';
// User-authored diary and calendar records. No dose recommendations or
// rescheduling from the actual administration time.
const id=()=>crypto.randomUUID();
export const normalizedName=v=>String(v??'').trim().normalize('NFC').toLocaleLowerCase('pt-BR');
const text=(v,max=160)=>String(v??'').trim().slice(0,max);
export function validWhen(date,time){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')||!/^\d{2}:\d{2}$/.test(time||''))return false;
 const d=new Date(date+'T12:00:00Z');
 return Number.isFinite(+d)&&d.toISOString().slice(0,10)===date&&Number(time.slice(0,2))<24&&Number(time.slice(3))<60;
}
export const stamp=x=>x.date+'T'+x.time;
export const localNow=()=>{
 const d=new Date(),s=new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString();
 return {date:s.slice(0,10),time:s.slice(11,16)};
};
const cleanWhen=(f,now,{past=false,future=false,previous=null}={})=>{
 if(!validWhen(f.date,f.time))throw Error('Informe data e horário válidos.');
 if(past&&stamp(f)>stamp(now))throw Error('Registre somente o que já aconteceu.');
 if(future&&stamp(f)<stamp(now)&&(!previous||stamp(f)!==stamp(previous)))throw Error('Escolha uma data e um horário futuros.');
 return {date:f.date,time:f.time};
};
const requireName=v=>{const name=text(v);if(!name)throw Error('Informe o nome.');return name};
const amount=v=>{if(String(v??'').trim()==='')return null;const n=Number(String(v).replace(',','.'));if(!Number.isFinite(n)||n<=0||n>1e6)throw Error('Informe uma quantidade válida, ou deixe em branco.');return n};
const findEdit=(list,recordId)=>{const x=recordId?list.find(x=>x.id===recordId):null;if(recordId&&!x)throw Error('Este registro já foi alterado.');return x};
const upsert=(list,x)=>list.some(y=>y.id===x.id)?list.map(y=>y.id===x.id?x:y):[...list,x];
export const chronological=(a,b)=>stamp(a).localeCompare(stamp(b));
export const actualStatus=x=>x.status==='skipped'?'skipped':'applied';
export const applicationsEnabled=s=>s.preferences?.applicationsEnabled!==false;
export const units=['','g','mg','mL','cápsula(s)','comprimido(s)','porção(ões)','gota(s)','Outra (descrever na observação)'];
const refKey=x=>x?.scheduleId+'|'+x?.date+'|'+x?.time;
// Scheduling is anchored on the user's calendar, never on administration time.
// Each occurrence is resolved separately; overdue ones remain pending.
export function nextOccurrence(schedule,doses){
 if(!validWhen(schedule.date,schedule.time))return null;
 const linked=new Set(doses.filter(x=>x.scheduleRef?.scheduleId===schedule.id).map(x=>stamp(x.scheduleRef)));
 const next=firstUnresolved(schedule,linked);
 return next?{scheduleId:schedule.id,...next,name:schedule.name,note:schedule.note||''}:null;
}
export function upcomingApplications(s){
 return s.applicationSchedules.map(x=>nextOccurrence(x,s.dose)).filter(Boolean).sort(chronological);
}
export function nextReminderOccurrence(reminder){
 if(reminder.ended||reminder.status==='done'&&!reminder.completions?.length)return null;
 const resolved=new Set((reminder.completions||[]).map(stamp));
 const next=firstUnresolved(reminder,resolved);
 return next?{...next,reminderId:reminder.id,name:reminder.name,note:reminder.note||''}:null;
}
export function upcomingReminders(s){
 return s.reminders.map(nextReminderOccurrence).filter(Boolean).sort(chronological);
}
export function routineAgenda(s,now=localNow()){
 const items=[...upcomingReminders(s).map(x=>({...x,kind:'reminder',id:x.reminderId})),...(applicationsEnabled(s)?upcomingApplications(s).map(x=>({...x,kind:'application',id:x.scheduleId})):[])].sort(chronological);
 return {due:items.filter(x=>stamp(x)<=stamp(now)),upcoming:items.filter(x=>stamp(x)>stamp(now))};
}
export function migrateRoutine(s){
 const withIds=(items=[])=>items.map(x=>({...x,id:typeof x.id==='string'&&x.id?x.id:id()}));
 const dose=withIds(s.dose).map(x=>({...x,status:actualStatus(x)}));
 const supplements=withIds(s.supplements);
 const applicationSchedules=withIds(s.applicationSchedules).map(x=>({...x,intervalDays:x.intervalDays??0,recurrence:ruleFor(x)}));
 const reminders=[];
 for(const x of withIds(s.reminders)){
  if(x.type==='Aplicação'&&validWhen(x.date,x.time)){
   // Legacy application reminders had no medication name. Preserve time,
   // require a real name when recording the administration.
   applicationSchedules.push({id:x.id,name:x.name||'Aplicação (nome não informado)',date:x.date,time:x.time,intervalDays:0,recurrence:{frequency:'once'},note:x.note||'',legacy:true});
  }else{
   const name=x.name||x.type||'Lembrete';
   const completions=Array.isArray(x.completions)?x.completions:x.status==='done'&&validWhen(x.date,x.time)?[{id:id(),date:x.date,time:x.time,name,note:x.note||'',completedAt:x.completedAt||stamp(x)}]:[];
   reminders.push({...x,name,recurrence:ruleFor(x),completions,status:x.status==='done'?'done':'pending'});
  }
 }
 return {dose,supplements,applicationSchedules,reminders,preferences:{applicationsEnabled:true,...(s.preferences&&typeof s.preferences==='object'&&!Array.isArray(s.preferences)?s.preferences:{})}};
}
export function saveApplication(s,f,{recordId=null,ref=null,now=localNow()}={}){
 const old=findEdit(s.dose,recordId);
 if(old?.status==='skipped')throw Error('Edite ou exclua a programação, não transforme este registro em aplicação.');
 if(ref){
  const schedule=s.applicationSchedules.find(x=>x.id===ref.scheduleId);
  const next=schedule&&nextOccurrence(schedule,s.dose);
  if(!next||refKey(ref)!==refKey(next))throw Error('A programação mudou. Reabra o registro.');
  if(next.date>now.date)throw Error('Registre uma aplicação já realizada, sem antecipar a programação futura.');
  if(!schedule.legacy&&normalizedName(f.name)!==normalizedName(schedule.name))throw Error('O medicamento deve corresponder à programação selecionada.');
 }
 if(old?.scheduleRef&&normalizedName(f.name)!==normalizedName(old.name))throw Error('O medicamento de um registro vinculado não pode ser alterado. Exclua o registro e corrija a programação, se necessário.');
 const x={...old,id:old?.id||id(),name:requireName(f.name),...cleanWhen(f,now,{past:true}),status:'applied',doseMg:amount(f.doseMg),site:text(f.site,100),note:text(f.note,1000)};
 if(ref)x.scheduleRef={scheduleId:ref.scheduleId,date:ref.date,time:ref.time};
 if(s.dose.some(y=>y.id!==x.id&&actualStatus(y)==='applied'&&normalizedName(y.name)===normalizedName(x.name)&&stamp(y)===stamp(x)))throw Error('Já existe uma aplicação deste medicamento nesse horário. Edite o registro existente.');
 return upsert(s.dose,x);
}
// Editing only metadata must not move the original anchor. Changes to the
// calendar start a new rule at the selected next occurrence, without rewriting history.
function calendarEdit(old,next,f,now,recurrence,resolved){
 const when=cleanWhen(f,now,{future:true,previous:next||old});
 const unchanged=old&&next&&stamp(when)===stamp(next)&&sameRule(ruleFor(old),recurrence);
 if(unchanged)return {date:old.date,time:old.time};
 if(resolved.some(r=>stamp(r)>=stamp(when)))throw Error('Escolha um horário posterior aos registros já concluídos.');
 return when;
}
export function saveSchedule(s,f,{recordId=null,now=localNow()}={}){
 const old=findEdit(s.applicationSchedules,recordId),next=old&&nextOccurrence(old,s.dose),recurrence=readRule(f);
 if(old&&!next)throw Error('Esta programação já foi concluída. Crie outra somente conforme a orientação recebida.');
 const resolved=old?s.dose.filter(x=>x.scheduleRef?.scheduleId===old.id).map(x=>x.scheduleRef):[];
 const when=calendarEdit(old,next,f,now,recurrence,resolved);
 const x={id:old?.id||id(),name:requireName(f.name),...when,recurrence,intervalDays:legacyInterval(recurrence),note:text(f.note,1000)};
 if(s.applicationSchedules.some(y=>y.id!==x.id&&normalizedName(y.name)===normalizedName(x.name)&&nextOccurrence(y,s.dose)))throw Error('Este medicamento já tem uma programação ativa. Edite a existente.');
 return upsert(s.applicationSchedules,x);
}
export function skipApplication(s,ref,now=localNow()){
 const schedule=s.applicationSchedules.find(x=>x.id===ref.scheduleId),next=schedule&&nextOccurrence(schedule,s.dose);
 if(!next||refKey(next)!==refKey(ref))throw Error('A programação mudou. Reabra o histórico.');
 if(stamp(next)>stamp(now))throw Error('Ainda não é possível marcar este horário como não realizado.');
 return [...s.dose,{id:id(),name:schedule.name,date:next.date,time:next.time,status:'skipped',scheduleRef:{scheduleId:next.scheduleId,date:next.date,time:next.time},note:''}];
}
export function saveSupplement(s,f,{recordId=null,now=localNow()}={}){
 const old=findEdit(s.supplements,recordId),qty=amount(f.qty),unit=String(f.unit||'');
 if(qty!==null&&!units.includes(unit)||qty!==null&&!unit||qty===null&&unit)throw Error('Informe quantidade e unidade juntas ou deixe ambas em branco.');
 const x={id:old?.id||id(),name:requireName(f.name),...cleanWhen(f,now,{past:true}),qty,unit,note:text(f.note,1000)};
 if(s.supplements.some(y=>y.id!==x.id&&normalizedName(y.name)===normalizedName(x.name)&&stamp(y)===stamp(x)))throw Error('Já existe um registro deste suplemento nesse horário. Edite o registro existente.');
 return upsert(s.supplements,x);
}
export function saveReminder(s,f,{recordId=null,now=localNow()}={}){
 const old=findEdit(s.reminders,recordId),recurrence=readRule(f),next=old&&nextReminderOccurrence(old);
 if(old?.ended||old&&!next)throw Error('Este lembrete já foi encerrado. Reabra uma ocorrência ou crie outro lembrete.');
 const completions=old?.completions||[],when=calendarEdit(old,next,f,now,recurrence,completions);
 const x={id:old?.id||id(),name:requireName(f.name),...when,note:text(f.note,1000),recurrence,completions,status:'pending'};
 const current=nextReminderOccurrence(x);
 if(s.reminders.some(y=>y.id!==x.id&&normalizedName(y.name)===normalizedName(x.name)&&nextReminderOccurrence(y)&&current&&stamp(nextReminderOccurrence(y))===stamp(current)))throw Error('Já existe um lembrete com esse título e horário.');
 return upsert(s.reminders,x);
}
export function toggleReminder(s,recordId,now=localNow(),expected=null){
 const old=findEdit(s.reminders,recordId);
 if(old.ended)throw Error('Este lembrete foi encerrado.');
 const next=nextReminderOccurrence(old);
 if(!next){
  if(old.status==='done')return reopenReminder(s,recordId,old.completions?.at(-1)?.id);
  throw Error('Lembrete indisponível.');
 }
 if(expected&&stamp(next)!==expected)throw Error('O lembrete mudou. Reabra o registro.');
 const completion={id:id(),date:next.date,time:next.time,name:old.name,note:old.note||'',completedAt:stamp(now)};
 const x={...old,completions:[...(old.completions||[]),completion],status:'pending'};
 if(!nextReminderOccurrence(x)){x.status='done';x.completedAt=completion.completedAt;}
 return upsert(s.reminders,x);
}
export function reopenReminder(s,recordId,completionId){
 const old=findEdit(s.reminders,recordId);
 if(old.ended)throw Error('O lembrete foi encerrado.');
 const occurrence=old.completions?.find(x=>x.id===completionId);
 if(!occurrence)throw Error('Conclusão não encontrada.');
 // Old calendar revisions remain historical. Never reopen a date that the
 // currently active rule no longer generates.
 const without=old.completions.filter(x=>x.id!==completionId),x={...old,completions:without,status:'pending'};
 delete x.completedAt;
 const reopened=firstUnresolved(x,new Set(without.map(stamp)));
 if(!reopened||stamp(reopened)!==stamp(occurrence))throw Error('Reabra primeiro a ocorrência pendente mais antiga; esta conclusão pode pertencer a outra programação.');
 return upsert(s.reminders,x);
}
export function endReminder(s,recordId){
 const old=findEdit(s.reminders,recordId);
 if(!old.completions?.length)return removeRoutine(s,'reminders',recordId);
 return upsert(s.reminders,{...old,ended:true,status:'done'});
}
export function removeRoutine(s,key,recordId){
 if(!['dose','applicationSchedules','supplements','reminders'].includes(key))throw Error('Registro inválido.');
 findEdit(s[key],recordId);return s[key].filter(x=>x.id!==recordId);
}
