import test from 'node:test';
import assert from 'node:assert/strict';
import {occurrenceDates,readRule,ruleFor,recurrenceLabel} from '../src/calendar-repeat.mjs';
import {migrateRoutine,saveSchedule,saveApplication,skipApplication,upcomingApplications,saveReminder,toggleReminder,reopenReminder,endReminder,nextReminderOccurrence,routineAgenda,removeRoutine} from '../src/routine-records.mjs';
import {notificationKey,unreadDue} from '../src/routine-notifications.mjs';
const start={date:'2026-12-15',time:'12:00'},later={date:'2027-04-01',time:'12:00'};
const empty=()=>migrateRoutine({dose:[],reminders:[],applicationSchedules:[],supplements:[]});
const take=(anchor,rule,n)=>{const it=occurrenceDates(anchor,rule);return Array.from({length:n},()=>it.next().value)};
test('Calendário compartilhado: uma vez, diário, semanal, dia 16 mensal e intervalo personalizado',()=>{
 assert.deepEqual(take('2026-12-16',{frequency:'once'},2),['2026-12-16',undefined]);
 assert.deepEqual(take('2026-12-31',{frequency:'daily'},3),['2026-12-31','2027-01-01','2027-01-02']);
 assert.deepEqual(take('2026-12-16',{frequency:'weekly'},3),['2026-12-16','2026-12-23','2026-12-30']);
 assert.deepEqual(take('2026-12-16',{frequency:'monthly'},3),['2026-12-16','2027-01-16','2027-02-16']);
 assert.deepEqual(take('2026-12-16',{frequency:'custom',interval:2,unit:'weeks'},3),['2026-12-16','2026-12-30','2027-01-13']);
 assert.deepEqual(take('2026-12-16',{frequency:'custom',interval:2,unit:'months'},3),['2026-12-16','2027-02-16','2027-04-16']);
 assert.match(recurrenceLabel({frequency:'monthly'},'2026-12-16'),/Todo dia 16/);
});
test('Meses sem dia escolhido são ignorados; fevereiro bissexto e virada do ano',()=>{
 assert.deepEqual(take('2027-01-31',{frequency:'monthly'},4),['2027-01-31','2027-03-31','2027-05-31','2027-07-31']);
 assert.deepEqual(take('2028-01-29',{frequency:'monthly'},3),['2028-01-29','2028-02-29','2028-03-29']);
 assert.deepEqual(take('2027-01-29',{frequency:'monthly'},3),['2027-01-29','2027-03-29','2027-04-29']);
 assert.deepEqual(take('2028-02-29',{frequency:'custom',interval:12,unit:'months'},2),['2028-02-29','2032-02-29']);
});
test('Validação estrita: unidades ou frequências inválidas e intervalos vazios, fracionários ou fora do limite',()=>{
 for(const f of [{frequency:'foo'},{frequency:'custom',interval:'',unit:'days'},{frequency:'custom',interval:0,unit:'weeks'},{frequency:'custom',interval:1.5,unit:'days'},{frequency:'custom',interval:366,unit:'days'},{frequency:'custom',interval:2,unit:'years'}])assert.throws(()=>readRule(f),/frequência/);
 assert.deepEqual(ruleFor({intervalDays:7}),{frequency:'weekly'});
 assert.deepEqual(ruleFor({intervalDays:14}),{frequency:'custom',interval:14,unit:'days'});
});
test('Aplicações: calendário mensal não depende da realização/skips, preservar âncora ao editar observação',()=>{
 const s=empty(),f={name:'Teste fictício',date:'2026-12-16',time:'10:00',frequency:'monthly'};
 s.applicationSchedules=saveSchedule(s,f,{now:start});
 let ref=upcomingApplications(s)[0],id=s.applicationSchedules[0].id;
 s.dose=saveApplication(s,{name:f.name,date:'2026-12-17',time:'09:30'},{ref,now:later});
 assert.equal(upcomingApplications(s)[0].date,'2027-01-16');
 s.dose=skipApplication(s,upcomingApplications(s)[0],later);
 assert.equal(upcomingApplications(s)[0].date,'2027-02-16');
 s.applicationSchedules=saveSchedule(s,{...f,date:'2027-02-16',note:'Anotação'},{recordId:id,now:later});
 assert.equal(s.applicationSchedules[0].date,f.date);
 s.dose=removeRoutine(s,'dose',s.dose[0].id);
 assert.equal(upcomingApplications(s)[0].date,'2026-12-16');
 assert.equal(s.dose[0].status,'skipped');
});
test('Lembrete recorrente conclui somente uma ocorrência; reabrir, editar e encerrar preservam o histórico',()=>{
 const s=empty(),f={name:'Consulta',date:'2026-12-16',time:'10:00',frequency:'monthly'};
 s.reminders=saveReminder(s,f,{now:start});
 const id=s.reminders[0].id;
 const ref=nextReminderOccurrence(s.reminders[0]);
 s.reminders=toggleReminder(s,id,later,ref.date+'T'+ref.time);
 assert.equal(nextReminderOccurrence(s.reminders[0]).date,'2027-01-16');
 assert.throws(()=>toggleReminder(s,id,later,ref.date+'T'+ref.time),/mudou/);
 let c=s.reminders[0].completions[0];
 s.reminders=reopenReminder(s,id,c.id);assert.equal(nextReminderOccurrence(s.reminders[0]).date,'2026-12-16');
 s.reminders=toggleReminder(s,id,later);
 c=s.reminders[0].completions[0];
 s.reminders=saveReminder(s,{...f,name:'Consulta editada',date:'2027-01-16'},{recordId:id,now:later});
 assert.equal(s.reminders[0].date,'2026-12-16');
 assert.deepEqual(s.reminders[0].completions,[c]);
 s.reminders=saveReminder(s,{...f,name:'Consulta editada',date:'2027-04-16',frequency:'once'},{recordId:id,now:later});
 assert.throws(()=>reopenReminder(s,id,c.id),/programação/);
 assert.equal(nextReminderOccurrence(s.reminders[0]).date,'2027-04-16');
 s.reminders=endReminder(s,id);assert.equal(nextReminderOccurrence(s.reminders[0]),null);
 assert.deepEqual(s.reminders[0].completions,[c]);assert.equal(s.reminders[0].ended,true);
});
test('Agenda combina os dois tipos sem misturar registros e identifica avisos únicos; ocultar módulo não apaga os dados',()=>{
 const s=empty(),f={name:'Teste',date:'2026-12-16',time:'10:00',frequency:'daily'};
 s.applicationSchedules=saveSchedule(s,f,{now:start});s.reminders=saveReminder(s,f,{now:start});
 const agenda=routineAgenda(s,{date:f.date,time:'10:00'});
 assert.equal(agenda.due.length,2);assert.equal(agenda.upcoming.length,0);
 const seen=[notificationKey(agenda.due[0])];
 assert.equal(unreadDue(agenda.due,seen).length,1);
 s.preferences.applicationsEnabled=false;
 assert.deepEqual(routineAgenda(s,later).due.map(x=>x.kind),['reminder']);assert.equal(s.applicationSchedules.length,1);
});
test('Migração de lembrete concluído legado, sem duplicar histórico em novo reload',()=>{
 const s=migrateRoutine({reminders:[{id:'r',name:'Antigo',date:'2026-12-01',time:'08:00',status:'done',completedAt:'2026-12-01T10:00'}]});
 assert.equal(s.reminders[0].completions.length,1);
 assert.equal(nextReminderOccurrence(s.reminders[0]),null);
 assert.deepEqual(migrateRoutine(s),s);
});
