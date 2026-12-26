import {toggleField,setDisclosure} from './plan-view.mjs';
import {ruleFor,readRule,frequencyLabels,recurrenceLabel} from './calendar-repeat.mjs';
import {applicationsEnabled,chronological,actualStatus,localNow,stamp,nextOccurrence,upcomingApplications,saveApplication,saveSchedule,skipApplication,saveSupplement,saveReminder,toggleReminder,reopenReminder,endReminder,nextReminderOccurrence,routineAgenda,removeRoutine,normalizedName,units} from './routine-records.mjs';
import {format} from './model.mjs';

const dashboard={dose:'Aplicações',supplements:'Suplementos',reminders:'Lembretes',notifications:'Notificações'};
const parent={ 'dose-add':'dose','schedule-add':'dose','supplement-add':'supplements','reminder-add':'reminders' };
const keyPage={dose:'dose',applicationSchedules:'dose',supplements:'supplements',reminders:'reminders'};
export function routineUI({S,esc,ic,btn,back,title,meta,field,form,section,empty,dateFormat,show,go,render,toast,persist,notificationControl}){
 const api={};
 const now=()=>localNow();
 const dateTime=x=>dateFormat(x.date)+(x.date?.slice(0,4)!==now().date.slice(0,4)?' '+x.date.slice(0,4):'')+' · '+x.time;
 const agendaNotice='<p class="smallprint">Alertas salvos na sua agenda. Com os alertas no celular ativados, você recebe notificações discretas mesmo com o aplicativo fechado (em aparelhos compatíveis).</p>';
 const noteField=x=>'<label class="field">Observação (opcional)<textarea name="note" rows="2" maxlength="1000">'+esc(x?.note||'')+'</textarea></label>';
 const optional=(label,name,type,val='',extra='')=>'<label class="field">'+esc(label)+'<input type="'+type+'" name="'+name+'" value="'+esc(val??'')+'" '+extra+'></label>';
 const dateTimeFields=(x,actual=false)=>'<div class="routine-date-grid"><label class="field">Data<input type="date" name="date" value="'+esc(x.date)+'" '+(actual?'max="'+now().date+'"':'')+' required></label>'+field('Horário','time','time',x.time)+'</div>';
 const recurrenceFields=(x,date)=>{
  const r=ruleFor(x),custom=r.frequency==='custom';
  const options=(obj,selected)=>Object.entries(obj).map(([k,v])=>'<option value="'+esc(k)+'" '+(selected===k?'selected':'')+'>'+esc(v)+'</option>').join('');
  return '<label class="field">Repetição<select name="frequency">'+options(frequencyLabels,r.frequency)+'</select></label><div id="routine-custom" class="meal-disclosure routine-date-grid" '+(custom?'':'hidden')+'><label class="field">A cada<input name="interval" type="number" min="1" max="365" step="1" value="'+esc(custom?r.interval:1)+'" required '+(custom?'':'disabled')+'></label><label class="field">Unidade<select name="unit" '+(custom?'':'disabled')+'>'+options({days:'Dias',weeks:'Semanas',months:'Meses'},custom?r.unit:'days')+'</select></label></div><p class="routine-repeat-summary meta" id="routine-repeat-summary" aria-live="polite" '+(r.frequency==='once'?'hidden':'')+'>'+esc(recurrenceLabel(r,date))+'</p><p class="smallprint routine-month-hint" id="routine-month-hint" '+(r.frequency==='monthly'||custom&&r.unit==='months'?'':'hidden')+'>Repete no dia da data informada. Meses sem esse dia são ignorados, sem antecipar o horário.</p>';
 };
 function refreshRecurrence(f){
  const r=f.elements.frequency;
  if(!r)return;
  setDisclosure(f,'routine-custom',r.value==='custom');
  try{const rule=readRule(Object.fromEntries(new FormData(f)));f.querySelector('#routine-repeat-summary').hidden=rule.frequency==='once';f.querySelector('#routine-repeat-summary').textContent=recurrenceLabel(rule,f.elements.date.value);f.querySelector('#routine-month-hint').hidden=!(rule.frequency==='monthly'||rule.frequency==='custom'&&rule.unit==='months');}
  catch{f.querySelector('#routine-repeat-summary').textContent='Informe o intervalo.'}
 }
 const action=(a,label,v='',cls='secondary')=>btn('routine-'+a,label,v,cls);
 const iconAction=(a,label,v,icon)=>'<button type="button" class="trash" data-action="routine-'+a+'" data-value="'+esc(v)+'" aria-label="'+esc(label)+'">'+ic(icon)+'</button>';
 const historyRow=(x,key,sub,badge='',edit=true)=>'<div class="list-row routine-row"><span class="text-group"><strong>'+esc(x.name)+'</strong>'+meta(sub)+(x.note?meta(x.note):'')+(badge?'<span class="tag">'+esc(badge)+'</span>':'')+'</span>'+(edit?iconAction('edit','Editar '+(key==='dose'?'aplicação':key==='supplements'?'consumo':'lembrete'),key+':'+x.id,'pencil'):'')+iconAction('delete','Excluir '+(key==='dose'?'registro':key==='supplements'?'consumo':'lembrete'),key+':'+x.id,'trash-2')+'</div>';
 const sorted=list=>[...list].sort((a,b)=>chronological(b,a));
 function commit(key,value,returnPage,message){
  const old=S[key];S[key]=value;
  if(!persist()){S[key]=old;return false;}
  if(returnPage)show(returnPage);else render();
  if(message)toast(message);return true;
 }
 const routinePages=new Set([...Object.keys(dashboard),...Object.keys(parent),'routine-delete']);
 const rememberReturn=()=>{if(!routinePages.has(S.page))S.routineReturn={tab:S.tab,page:S.page};};
 const returnLabel=()=>S.notificationReturn||S.page==='notifications'&&S.noticeOrigin?.page?'Voltar':S.routineReturn?.page?'Voltar':({settings:'Configurações',home:'Home',diet:'Alimentação',recipes:'Receitas',exercise:'Exercícios'}[S.routineReturn?.tab]||'Home');
 function open(page){
  if(page==='notifications'){
   if(S.page==='notifications')return;
   if(S.notificationReturn){S.notificationReturn=false;show(page);return;}
   const active=document.querySelector('form[data-form]'),values=active?Array.from(active.elements).filter(e=>e.name&&['INPUT','SELECT','TEXTAREA'].includes(e.tagName)).map(e=>({name:e.name,type:e.type,value:e.value,checked:e.checked})):null;
   S.noticeOrigin={tab:S.tab,page:S.page,draft:S.routineDraft,returnTo:S.routineReturn,values};
  }else{rememberReturn();S.notificationReturn=false;S.noticeOrigin=null;}
  show(page);
 }
 function exitNotifications(){
  const origin=S.noticeOrigin||{tab:S.tab,page:null};S.noticeOrigin=null;S.notificationReturn=false;
  S.routineDraft=origin.draft;S.routineReturn=origin.returnTo;go(origin.tab,origin.page);
  const f=document.querySelector('form[data-form]');
  if(f&&origin.values){
   const originals=[...origin.values];
   for(const el of f.elements){
    const index=originals.findIndex(v=>v.name===el.name&&v.type===el.type&&(v.type!=='checkbox'&&v.type!=='radio'||v.value===el.value));
    if(index<0)continue;const v=originals.splice(index,1)[0];if(el.type==='checkbox'||el.type==='radio')el.checked=v.checked;else el.value=v.value;
   }
   if(f.elements.frequency)refreshRecurrence(f);
   // Restore the conditional state of meal forms without committing anything.
   for(const el of f.elements)if(el.type==='checkbox'&&el.name&&el.name!=='applications-enabled')el.dispatchEvent(new Event('change',{bubbles:true}));
  }
 }
 function start(page,data={}){S.routineDraft=data;show(page)}
 function decode(v){const [key,...rest]=v.split(':');const recordId=rest.join(':');return {key,recordId,item:S[key]?.find(x=>x.id===recordId)}}
 function currentSchedule(id){const x=S.applicationSchedules.find(x=>x.id===id);return x&&nextOccurrence(x,S.dose)}
 const formData=()=>S.routineDraft||{};
 api.homeHero=()=>{
  if(!applicationsEnabled(S))return '';
  const next=upcomingApplications(S)[0],last=sorted(S.dose.filter(x=>actualStatus(x)==='applied'))[0];
  return '<div class="hero-dose"><div class="tile-head"><span class="tile-icon">'+ic('calendar-clock')+'</span><span class="tile-label">'+(next&&stamp(next)<stamp(now())?'Aplicação pendente':'Próxima aplicação')+'</span></div><div><h2>'+esc(next?dateTime(next):'Não programada')+'</h2><p class="meta">'+esc(next?next.name:last?'Último registro: '+dateTime(last):'Organize sua rotina conforme a prescrição.')+'</p>'+(next&&last?meta('Último registro: '+dateTime(last)):'')+'</div><div class="dose-actions">'+action('open','Aplicações '+ic('chevron-right'),'dose','white')+'</div></div>';
 };
 api.settings=()=>'<div class="mfp-card routine-settings">'+toggleField('applications-enabled','Registro de aplicações','application-module-status',applicationsEnabled(S))+'<p class="meta" id="application-module-status">'+(applicationsEnabled(S)?'Aplicações visíveis na Home.':'Módulo oculto. O histórico foi preservado.')+'</p></div>';
 api.enabled=()=>applicationsEnabled(S);
 api.agenda=()=>routineAgenda(S);
 api.detail=p=>{
  if(p==='dose'&&!applicationsEnabled(S))return back(returnLabel())+title('Aplicações')+empty('Ative o registro de aplicações em Configurações.');
  if(p==='dose'){
   const hist=sorted(S.dose);
   const list=[...S.applicationSchedules].sort((a,b)=>{const n=nextOccurrence(a,S.dose),m=nextOccurrence(b,S.dose);return n&&m?chronological(n,m):n?-1:m?1:0}).map(x=>{
    const n=nextOccurrence(x,S.dose),overdue=n&&stamp(n)<stamp(now());
    return '<article class="mfp-card routine-schedule"><div class="section-head"><h2>'+esc(x.name)+'</h2><span class="routine-card-actions">'+(n?iconAction('edit','Editar programação','applicationSchedules:'+x.id,'pencil'):'')+iconAction('delete','Excluir programação','applicationSchedules:'+x.id,'trash-2')+'</span></div>'+meta(n?dateTime(n):'Programação concluída')+meta(recurrenceLabel(ruleFor(x),x.date))+(n?'<span class="tag '+(overdue?'routine-overdue':'')+'">'+(overdue?'Pendente':'Programada')+'</span>'+(n.date<=now().date?'<div class="routine-actions">'+action('scheduled-dose','Registrar realização',x.id,'secondary')+(stamp(n)<=stamp(now())?action('skip','Não realizada',x.id,'action-text'):'')+'</div>':''):'')+'</article>';
   }).join('');
   return back(returnLabel())+title('Aplicações')+action('new-dose',ic('plus')+' Nova aplicação','','primary')+section('Programação',action('new-schedule','Programar','','action-text'))+(list||empty('Nenhuma aplicação programada.'))+agendaNotice+section('Histórico')+(hist.map(x=>historyRow(x,'dose',dateTime(x)+(x.doseMg!=null?' · '+format(x.doseMg,6)+' mg':'')+(x.site?' · '+x.site:''),actualStatus(x)==='skipped'?'Não realizada':'Aplicada',actualStatus(x)!=='skipped')).join('')||empty('Nenhum registro de aplicação.'));
  }
  if(p==='dose-add'){
   const d=formData(),x=d.item||{},v=d.ref?{name:d.ref.name?.startsWith('Aplicação (nome não informado)')?'':d.ref.name}:{};const n=now();
   const content=(d.ref?'<div class="detail-hint">Programação vinculada: '+esc(dateTime(d.ref))+'</div>':'')+((x.scheduleRef||d.ref&&v.name)?'<label class="field">Medicamento vinculado<input name="name" value="'+esc(x.name||v.name)+'" readonly required></label>':field('Medicamento','name','text',x.name||v.name||'','Nome informado por você'))+dateTimeFields({date:x.date||n.date,time:x.time||n.time},true)+optional('Dose aplicada (mg, opcional)','doseMg','number',x.doseMg,'min="0.000001" max="1000000" step="any" inputmode="decimal"')+optional('Local da aplicação (opcional)','site','text',x.site,'maxlength="100" placeholder="Local que você utilizou"')+noteField(x);
   return back('Aplicações')+title(d.item?'Editar aplicação':'Registrar aplicação')+form('routine-dose',content,d.item?'Salvar alterações':'Registrar aplicação')+'<p class="smallprint">Registre apenas o que já realizou. O aplicativo não orienta doses nem mudanças de tratamento.</p>';
  }
  if(p==='schedule-add'){
   const d=formData(),x=d.item||{},v=d.item?nextOccurrence(x,S.dose)||now():now();
   return back('Aplicações')+title(d.item?'Editar programação':'Programar aplicação')+form('routine-schedule',field('Medicamento','name','text',x.legacy?'':x.name||'','Nome informado por você')+dateTimeFields({date:v.date,time:v.time})+recurrenceFields(x,v.date)+noteField(x),d.item?'Salvar alterações':'Salvar programação')+'<p class="smallprint">Informe o calendário já orientado por seu profissional. Confirmar ou marcar uma aplicação como não realizada não muda as próximas datas.</p>'+agendaNotice;
  }
  if(p==='supplements'){
   const hist=sorted(S.supplements),lastByName=hist.filter((x,i)=>hist.findIndex(y=>normalizedName(y.name)===normalizedName(x.name))===i).slice(0,5);
   return back(returnLabel())+title('Suplementos')+action('new-supplement',ic('plus')+' Registrar consumo','','primary')+(lastByName.length?section('Registrar novamente')+'<div class="routine-quick">'+lastByName.map(x=>action('reuse-supplement',esc(x.name),x.id,'secondary')).join('')+'</div>':'')+section('Histórico de consumo')+(hist.map(x=>historyRow(x,'supplements',dateTime(x)+(x.qty!=null?' · '+format(x.qty,6)+' '+x.unit:''))).join('')||empty('Nenhum suplemento registrado.'));
  }
  if(p==='supplement-add'){
   const d=formData(),x=d.item||d.prefill||{},n=now(),date=d.item?x.date:n.date,time=d.item?x.time:n.time;
   const unitSelect='<label class="field">Unidade (opcional)<select name="unit">'+units.map(u=>'<option value="'+esc(u)+'" '+((x.unit||'')===u?'selected':'')+'>'+esc(u||'Não informada')+'</option>').join('')+'</select></label>';
   return back('Suplementos')+title(d.item?'Editar consumo':'Registrar suplemento')+form('routine-supplement',field('Suplemento','name','text',x.name||'','Nome do suplemento')+dateTimeFields({date,time},true)+'<div class="routine-date-grid">'+optional('Quantidade (opcional)','qty','number',x.qty,'min="0.000001" max="1000000" step="any" inputmode="decimal"')+unitSelect+'</div>'+noteField(d.item?x:null),d.item?'Salvar alterações':'Registrar consumo')+'<p class="smallprint">Registre o que você efetivamente consumiu, sem metas ou recomendações automáticas.</p>';
  }
  if(p==='reminders'){
   const pending=S.reminders.map(x=>({x,next:nextReminderOccurrence(x)})).filter(r=>r.next).sort((a,b)=>chronological(a.next,b.next));
   const done=S.reminders.flatMap(x=>(x.completions||[]).map(c=>({x,c}))).sort((a,b)=>chronological(b.c,a.c));
   const reminderCard=({x,next})=>'<article class="mfp-card routine-schedule"><div class="section-head"><h2>'+esc(x.name)+'</h2><span class="routine-card-actions">'+iconAction('edit','Editar lembrete','reminders:'+x.id,'pencil')+iconAction('delete',x.completions?.length?'Encerrar lembrete':'Excluir lembrete','reminders:'+x.id,'trash-2')+'</span></div>'+meta(dateTime(next))+meta(recurrenceLabel(ruleFor(x),x.date))+(x.note?meta(x.note):'')+'<span class="tag '+(stamp(next)<=stamp(now())?'routine-overdue':'')+'">'+(stamp(next)<=stamp(now())?'Pendente':'Agendado')+'</span>'+action('toggle-reminder',ic('check')+' Concluir',x.id+'|'+stamp(next),'secondary')+'</article>';
   const doneRow=({x,c})=>{
    let candidate=false;try{if(!x.ended){reopenReminder(S,x.id,c.id);candidate=true}}catch{}
    return '<div class="list-row routine-row"><span class="text-group"><strong>'+esc(c.name||x.name)+'</strong>'+meta(dateTime(c))+(c.note?meta(c.note):'')+'<span class="tag">Concluído</span></span>'+(candidate?action('reopen-reminder','Reabrir',x.id+'|'+c.id,'action-text'):'')+((x.ended||!nextReminderOccurrence(x))&&x.completions?.at(-1)?.id===c.id?iconAction('delete',x.completions.length>1?'Excluir histórico do lembrete':'Excluir lembrete','reminders:'+x.id,'trash-2'):'')+'</div>';
   };
   return back(returnLabel())+title('Lembretes')+action('new-reminder',ic('plus')+' Novo lembrete','','primary')+section('Pendentes')+(pending.map(reminderCard).join('')||empty('Nenhum lembrete pendente.'))+(done.length?section('Concluídos')+done.map(doneRow).join(''):'')+agendaNotice;
  }
  if(p==='reminder-add'){
   const x=formData().item||{},n=x.id?nextReminderOccurrence(x)||now():now();
   return back('Lembretes')+title(x.id?'Editar lembrete':'Novo lembrete')+form('routine-reminder',field('Título','name','text',x.name||'','Ex.: lembrar de levar exames')+dateTimeFields(n)+recurrenceFields(x,n.date)+noteField(x),x.id?'Salvar alterações':'Salvar lembrete')+agendaNotice;
  }
  if(p==='notifications'){
   const {due,upcoming}=routineAgenda(S);
   const noticeRow=x=>'<button type="button" class="list-row routine-notice" data-action="routine-notification-open" data-value="'+(x.kind==='application'?'dose':'reminders')+'"><span class="tile-icon">'+ic(x.kind==='application'?'calendar-clock':'bell-ring')+'</span><span class="text-group"><strong>'+esc(x.kind==='application'?'Aplicação · '+x.name:x.name)+'</strong>'+meta(dateTime(x))+'</span>'+ic('chevron-right')+'</button>';
   return back(returnLabel())+title('Notificações')+section('Pendentes')+(due.map(noticeRow).join('')||empty('Nenhum aviso pendente.'))+section('Próximos')+(upcoming.map(noticeRow).join('')||empty('Nenhum aviso programado.'))+notificationControl.view()+agendaNotice;
  }
  if(p==='routine-delete'){
   const {key,item}=formData(),ending=key==='reminders'&&item.completions?.length&&!item.ended&&nextReminderOccurrence(item),message=ending?'As próximas repetições serão encerradas. Os lembretes concluídos permanecem no histórico.':key==='applicationSchedules'?'A programação será removida. Aplicações já registradas permanecem no histórico.':key==='dose'&&item.scheduleRef?'O registro será excluído. Se a programação ainda estiver ativa para esse horário, ele voltará a aparecer como pendente.':key==='reminders'?item.completions?.length?'O lembrete e todas as suas conclusões serão excluídos do histórico.':'O lembrete será removido da sua agenda.':'O registro será removido do histórico.';
   return back(dashboard[keyPage[key]])+title(ending?'Encerrar lembrete':'Excluir registro',item.name)+'<div class="mfp-card"><p class="meta">'+esc(message)+'</p>'+action('confirm-delete',ending?'Encerrar':'Excluir','','danger')+action('cancel-delete','Cancelar','','secondary')+'</div>';
  }
  return null;
 };
 api.action=(a,v)=>{
  if(!a.startsWith('routine-'))return false;
  try{
   const k=a.slice(8);
   if(k==='open'){open(v);return true}
   if(k==='notification-open'){S.notificationReturn=true;show(v);return true}
   if(k==='device-notifications'){notificationControl.toggle();return true}
   if(k==='test-push'){notificationControl.sendTest();return true}
   if(k==='new-dose'){start('dose-add');return true}
   if(k==='new-schedule'){start('schedule-add');return true}
   if(k==='new-supplement'){start('supplement-add');return true}
   if(k==='new-reminder'){start('reminder-add');return true}
   if(k==='scheduled-dose'){const ref=currentSchedule(v);if(!ref)throw Error('A programação já foi alterada.');start('dose-add',{ref});return true}
   if(k==='reuse-supplement'){const prefill=S.supplements.find(x=>x.id===v);if(!prefill)throw Error('Registro não encontrado.');start('supplement-add',{prefill});return true}
   if(k==='edit'||k==='delete'){
    const {key,item}=decode(v);if(!item)throw Error('Registro não encontrado.');
    if(k==='delete'){start('routine-delete',{key,item});return true}
    start({dose:'dose-add',applicationSchedules:'schedule-add',supplements:'supplement-add',reminders:'reminder-add'}[key],{item});return true;
   }
   if(k==='cancel-delete'){show(keyPage[formData().key]);return true}
   if(k==='confirm-delete'){const {key,item}=formData();const ending=key==='reminders'&&item.completions?.length&&!item.ended&&nextReminderOccurrence(item);commit(key,ending?endReminder(S,item.id):removeRoutine(S,key,item.id),keyPage[key],ending?'Repetição encerrada.':'Registro excluído.');return true}
   if(k==='skip'){const ref=currentSchedule(v);if(!ref)throw Error('Programação indisponível.');if(confirm('Registrar que esta aplicação não foi realizada? Isso não altera o calendário informado.'))commit('dose',skipApplication(S,ref),'dose','Registrada como não realizada.');return true}
   if(k==='toggle-reminder'){const [id,expected]=v.split('|');commit('reminders',toggleReminder(S,id,now(),expected),'reminders','Lembrete concluído.');return true}
   if(k==='reopen-reminder'){const [id,completion]=v.split('|');commit('reminders',reopenReminder(S,id,completion),'reminders','Lembrete reaberto.');return true}
  }catch(e){toast(e.message)}
  return true;
 };
 api.change=el=>{
  if(notificationControl.handlePrefChange(el))return true;
  if(el.name==='applications-enabled'){
   if(!commit('preferences',{...S.preferences,applicationsEnabled:el.checked},null,el.checked?'Registro de aplicações habilitado.':'Registro oculto. Histórico preservado.'))el.checked=applicationsEnabled(S);return true;
  }
  if(['routine-schedule','routine-reminder'].includes(el.form?.dataset.form)&&['frequency','interval','unit','date'].includes(el.name)){refreshRecurrence(el.form);return true}
  return false;
 };
 api.submit=(kind,F)=>{
  if(!kind.startsWith('routine-'))return false;
  try{
   const d=formData(),recordId=d.item?.id||null;
   if(kind==='routine-dose'){
    if(!applicationsEnabled(S))throw Error('Habilite aplicações em Configurações.');
    let ref=d.ref||null;
    if(!recordId&&S.dose.some(x=>actualStatus(x)==='applied'&&x.date===F.date&&normalizedName(x.name)===normalizedName(F.name)&&x.time!==F.time)&&!confirm('Já existe um registro deste medicamento neste dia. Confirme somente se este for um registro diferente de algo que realmente aconteceu.'))return true;
    if(!recordId&&!ref){const matches=upcomingApplications(S).filter(x=>x.date===F.date&&normalizedName(x.name)===normalizedName(F.name));if(matches.length===1&&confirm('Vincular este registro à programação de '+dateTime(matches[0])+'?'))ref=matches[0];}
    commit('dose',saveApplication(S,F,{recordId,ref}), 'dose',recordId?'Aplicação atualizada.':'Aplicação registrada.');
   }
   if(kind==='routine-schedule')commit('applicationSchedules',saveSchedule(S,F,{recordId}),'dose','Programação salva.');
   if(kind==='routine-supplement')commit('supplements',saveSupplement(S,F,{recordId}),'supplements',recordId?'Consumo atualizado.':'Consumo registrado.');
   if(kind==='routine-reminder')commit('reminders',saveReminder(S,F,{recordId}),'reminders','Lembrete salvo.');
  }catch(e){toast(e.message);}
  return true;
 };
 api.back=p=>{
  if(p==='routine-delete'){show(keyPage[formData().key]);return true}
  if(parent[p]){show(parent[p]);return true}
  if(p==='notifications'){exitNotifications();return true}
  if(dashboard[p]){if(S.notificationReturn&&p!=='notifications'){S.notificationReturn=false;show('notifications');return true}const destination=S.routineReturn||{tab:'home',page:null};go(destination.tab,destination.page);return true}
  return false;
 };
 return api;
}
