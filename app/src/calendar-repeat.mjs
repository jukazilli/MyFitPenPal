// Calendar rules shared by reminders and application schedules.
// Civil dates in UTC arithmetic (local clock hours are never shifted by DST).
export const frequencies=['once','daily','weekly','monthly','custom'];
export const repeatUnits=['days','weeks','months'];
export const frequencyLabels={once:'Não repetir',daily:'Diariamente',weekly:'Semanalmente',monthly:'Mensalmente',custom:'Personalizado'};
const validDate=date=>{
 if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;
 const d=new Date(date+'T12:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===date;
};
const integer=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
export function validRule(r){
 return !!r&&frequencies.includes(r.frequency)&&(r.frequency!=='custom'||repeatUnits.includes(r.unit)&&integer(r.interval,1,365));
}
export function readRule(f){
 if(f.frequency!==undefined){
  const r=f.frequency==='custom'?{frequency:'custom',interval:Number(f.interval),unit:f.unit}:{frequency:f.frequency};
  if(!validRule(r))throw Error('Informe uma frequência válida e, se personalizada, um intervalo de 1 a 365.');
  return r;
 }
 // RD07's days field and earlier reminders remain readable.
 if(f.repeat==='on'){
  const n=Number(f.intervalDays);
  if(!integer(n,1,365))throw Error('Informe o intervalo do calendário já orientado (1 a 365 dias).');
  return n===1?{frequency:'daily'}:n===7?{frequency:'weekly'}:{frequency:'custom',interval:n,unit:'days'};
 }
 return {frequency:'once'};
}
export function ruleFor(x={}){
 if(validRule(x.recurrence))return x.recurrence;
 return readRule({repeat:integer(x.intervalDays,1,365)?'on':'',intervalDays:x.intervalDays});
}
export const sameRule=(a,b)=>a.frequency===b.frequency&&(a.frequency!=='custom'||a.interval===b.interval&&a.unit===b.unit);
export function legacyInterval(r){
 if(r.frequency==='daily')return 1;
 if(r.frequency==='weekly')return 7;
 if(r.frequency==='custom'&&r.unit==='days')return r.interval;
 if(r.frequency==='custom'&&r.unit==='weeks')return r.interval*7<=365?r.interval*7:0;
 return 0;
}
const dateString=d=>Number.isFinite(+d)&&d.getUTCFullYear()<=9999?d.toISOString().slice(0,10):null;
const addDays=(anchor,n)=>{const d=new Date(anchor+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return dateString(d)};
function monthAt(anchor,n){
 const [y,m,d]=anchor.split('-').map(Number),target=new Date(anchor+'T12:00:00Z');
 target.setUTCDate(1);target.setUTCMonth(m-1+n);
 if(!Number.isFinite(+target)||target.getUTCFullYear()>9999)return null;
 const ym=target.getUTCFullYear()+'-'+String(target.getUTCMonth()+1).padStart(2,'0');
 const date=ym+'-'+String(d).padStart(2,'0');
 // Never silently shift a date like the 31st to an earlier day or a different month.
 return validDate(date)?date:'missing';
}
const step=r=>r.frequency==='daily'?{n:1,u:'days'}:r.frequency==='weekly'?{n:1,u:'weeks'}:r.frequency==='monthly'?{n:1,u:'months'}:r.frequency==='custom'?{n:r.interval,u:r.unit}:null;
export function occurrenceDates(anchor,rule){
 return (function*(){
  if(!validDate(anchor)||!validRule(rule))return;
  yield anchor;
  const s=step(rule);if(!s)return;
  for(let i=1;;i++){
   const d=s.u==='months'?monthAt(anchor,i*s.n):addDays(anchor,i*s.n*(s.u==='weeks'?7:1));
   if(!d)return;
   if(d!=='missing')yield d;
  }
 })();
}
export function firstUnresolved(schedule,resolved){
 if(!validDate(schedule.date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(schedule.time||''))return null;
 for(const date of occurrenceDates(schedule.date,ruleFor(schedule))){
  const when={date,time:schedule.time};
  if(!resolved.has(date+'T'+schedule.time))return when;
 }
 return null;
}
export function recurrenceLabel(rule,date){
 const day=validDate(date)?Number(date.slice(8)):'—';
 if(rule.frequency==='monthly')return 'Todo dia '+day+' do mês';
 if(rule.frequency==='weekly')return validDate(date)?'Toda '+new Intl.DateTimeFormat('pt-BR',{weekday:'long',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z')):'Semanalmente';
 if(rule.frequency==='custom'){
  const singular={days:'dia',weeks:'semana',months:'mês'},plural={days:'dias',weeks:'semanas',months:'meses'};
  return 'A cada '+rule.interval+' '+(rule.interval===1?singular[rule.unit]:plural[rule.unit])+(rule.unit==='months'?' · dia '+day:'');
 }
 return rule.frequency==='daily'?'Todos os dias':'Sem repetição';
}
