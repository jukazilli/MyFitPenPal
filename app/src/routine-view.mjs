import {toggleField,setDisclosure} from './plan-view.mjs';
import {applicationsEnabled,chronological,actualStatus,localNow,stamp,nextOccurrence,upcomingApplications,saveApplication,saveSchedule,skipApplication,saveSupplement,saveReminder,toggleReminder,removeRoutine,normalizedName,units} from './routine-records.mjs';
import {format} from './model.mjs';

const dashboard={dose:'Aplicações',supplements:'Suplementos',reminders:'Lembretes'};
const parent={ 'dose-add':'dose','schedule-add':'dose','supplement-add':'supplements','reminder-add':'reminders' };
const keyPage={dose:'dose',applicationSchedules:'dose',supplements:'supplements',reminders:'reminders'};
export function routineUI({S,esc,ic,btn,back,title,meta,field,form,section,empty,dateFormat,show,go,render,toast,persist}){
 const api={};
 const now=()=>localNow();
 const dateTime=x=>dateFormat(x.date)+' · '+x.time;
 const agendaNotice='<p class="smallprint">Agenda neste aplicativo. Notificações push ainda não disponíveis.</p>';
 const noteField=x=>'<label class="field">Observação (opcional)<textarea name="note" rows="2" maxlength="1000">'+esc(x?.note||'')+'</textarea></label>';
 const optional=(label,name,type,val='',extra='')=>'<label class="field">'+esc(label)+'<input type="'+type+'" name="'+name+'" value="'+esc(val??'')+'" '+extra+'></label>';
 const dateTimeFields=(x,actual=false)=>'<div class="routine-date-grid"><label class="field">Data<input type="date" name="date" value="'+esc(x.date)+'" '+(actual?'max="'+now().date+'"':'')+' required></label>'+field('Horário','time','time',x.time)+'</div>';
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
 const returnLabel=()=>S.routineReturn?.page?'Voltar':({settings:'Configurações',home:'Home',diet:'Alimentação',recipes:'Receitas',exercise:'Exercícios'}[S.routineReturn?.tab]||'Home');
 function open(page){rememberReturn();show(page)}
 function start(page,data={}){S.routineDraft=data;show(page)}
 function decode(v){const [key,...rest]=v.split(':');const recordId=rest.join(':');return {key,recordId,item:S[key]?.find(x=>x.id===recordId)}}
 function currentSchedule(id){const x=S.applicationSchedules.find(x=>x.id===id);return x&&nextOccurrence(x,S.dose)}
 const formData=()=>S.routineDraft||{};
 api.homeHero=()=>{
  if(!applicationsEnabled(S))return '';
  const next=upcomingApplications(S)[0],last=sorted(S.dose.filter(x=>actualStatus(x)==='applied'))[0];
  return '<div class="hero-dose"><div class="tile-head"><span class="tile-icon">'+ic('calendar-clock')+'</span><span class="tile-label">'+(next&&stamp(next)<stamp(now())?'Aplicação pendente':'Próxima aplicação')+'</span></div><div><h2>'+esc(next?dateTime(next):'Não programada')+'</h2><p class="meta">'+esc(next?next.name:last?'Último registro: '+dateTime(last):'Organize sua rotina conforme a prescrição.')+'</p>'+(next&&last?meta('Último registro: '+dateTime(last)):'')+'</div><div class="dose-actions">'+action('quick-dose',ic('plus')+' Registrar aplicação','','white')+action('open','Aplicações','dose','outline')+'</div></div>';
 };
 api.settings=()=>'<div class="mfp-card routine-settings">'+toggleField('applications-enabled','Registro de aplicações','application-module-status',applicationsEnabled(S))+'<p class="meta" id="application-module-status">'+(applicationsEnabled(S)?'Aplicações visíveis na Home.':'Módulo oculto. O histórico foi preservado.')+'</p></div>';
 api.enabled=()=>applicationsEnabled(S);
 api.detail=p=>{
  if(p==='dose'&&!applicationsEnabled(S))return back(returnLabel())+title('Aplicações')+empty('Ative o registro de aplicações em Configurações.');
  if(p==='dose'){
   const hist=sorted(S.dose);
   const list=[...S.applicationSchedules].sort((a,b)=>{const n=nextOccurrence(a,S.dose),m=nextOccurrence(b,S.dose);return n&&m?chronological(n,m):n?-1:m?1:0}).map(x=>{
    const n=nextOccurrence(x,S.dose),overdue=n&&stamp(n)<stamp(now());
    return '<article class="mfp-card routine-schedule"><div class="section-head"><h2>'+esc(x.name)+'</h2><span class="routine-card-actions">'+(n?iconAction('edit','Editar programação','applicationSchedules:'+x.id,'pencil'):'')+iconAction('delete','Excluir programação','applicationSchedules:'+x.id,'trash-2')+'</span></div>'+meta(n?dateTime(n):'Programação concluída')+meta(x.intervalDays?'Intervalo registrado: '+x.intervalDays+' dia(s)':'Sem repetição')+(n?'<span class="tag '+(overdue?'routine-overdue':'')+'">'+(overdue?'Pendente':'Programada')+'</span>'+(n.date<=now().date?'<div class="routine-actions">'+action('scheduled-dose','Registrar realização',x.id,'secondary')+(stamp(n)<=stamp(now())?action('skip','Não realizada',x.id,'action-text'):'')+'</div>':''):'')+'</article>';
   }).join('');
   return back(returnLabel())+title('Aplicações')+action('new-dose',ic('plus')+' Registrar aplicação','','primary')+section('Programação',action('new-schedule','Programar','','action-text'))+(list||empty('Nenhuma aplicação programada.'))+agendaNotice+section('Histórico')+(hist.map(x=>historyRow(x,'dose',dateTime(x)+(x.doseMg!=null?' · '+format(x.doseMg,6)+' mg':'')+(x.site?' · '+x.site:''),actualStatus(x)==='skipped'?'Não realizada':'Aplicada',actualStatus(x)!=='skipped')).join('')||empty('Nenhum registro de aplicação.'));
  }
  if(p==='dose-add'){
   const d=formData(),x=d.item||{},v=d.ref?{name:d.ref.name?.startsWith('Aplicação (nome não informado)')?'':d.ref.name}:{};const n=now();
   const content=(d.ref?'<div class="detail-hint">Programação vinculada: '+esc(dateTime(d.ref))+'</div>':'')+((x.scheduleRef||d.ref&&v.name)?'<label class="field">Medicamento vinculado<input name="name" value="'+esc(x.name||v.name)+'" readonly required></label>':field('Medicamento','name','text',x.name||v.name||'','Nome informado por você'))+dateTimeFields({date:x.date||n.date,time:x.time||n.time},true)+optional('Dose aplicada (mg, opcional)','doseMg','number',x.doseMg,'min="0.000001" max="1000000" step="any" inputmode="decimal"')+optional('Local da aplicação (opcional)','site','text',x.site,'maxlength="100" placeholder="Local que você utilizou"')+noteField(x);
   return back('Aplicações')+title(d.item?'Editar aplicação':'Registrar aplicação')+form('routine-dose',content,d.item?'Salvar alterações':'Registrar aplicação')+'<p class="smallprint">Registre apenas o que já realizou. O aplicativo não orienta doses nem mudanças de tratamento.</p>';
  }
  if(p==='schedule-add'){
   const d=formData(),x=d.item||{},n=d.item?nextOccurrence(x,S.dose):null,v=n||now(),repeat=!!x.intervalDays;
   return back('Aplicações')+title(d.item?'Editar programação':'Programar aplicação')+form('routine-schedule',field('Medicamento','name','text',x.legacy?'':x.name||'','Nome informado por você')+dateTimeFields({date:v.date,time:v.time})+toggleField('repeat','Repetir programação','application-repeat',repeat)+'<div id="application-repeat" class="meal-disclosure" '+(repeat?'':'hidden')+'><label class="field">Intervalo do calendário já orientado (dias)<input type="number" name="intervalDays" min="1" max="365" step="1" value="'+esc(repeat?x.intervalDays:'')+'" required '+(repeat?'':'disabled')+'></label>'+meta('A programação não se ajusta à data de uma aplicação registrada.')+'</div>'+noteField(x),d.item?'Salvar alterações':'Salvar programação')+agendaNotice;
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
   const pending=[...S.reminders].filter(x=>x.status!=='done').sort(chronological),done=sorted(S.reminders.filter(x=>x.status==='done'));
   const reminderCard=x=>'<article class="mfp-card routine-schedule"><div class="section-head"><h2>'+esc(x.name)+'</h2><span class="routine-card-actions">'+iconAction('edit','Editar lembrete','reminders:'+x.id,'pencil')+iconAction('delete','Excluir lembrete','reminders:'+x.id,'trash-2')+'</span></div>'+meta(dateTime(x))+(x.note?meta(x.note):'')+('<span class="tag '+(x.status!=='done'&&stamp(x)<stamp(now())?'routine-overdue':'')+'">'+(x.status==='done'?'Concluído':stamp(x)<stamp(now())?'Pendente':'Agendado')+'</span>')+action('toggle-reminder',x.status==='done'?'Reabrir':ic('check')+' Concluir',x.id,'secondary')+'</article>';
   return back(returnLabel())+title('Lembretes')+action('new-reminder',ic('plus')+' Novo lembrete','','primary')+section('Pendentes')+(pending.map(reminderCard).join('')||empty('Nenhum lembrete pendente.'))+(done.length?section('Concluídos')+done.map(reminderCard).join(''):'')+agendaNotice;
  }
  if(p==='reminder-add'){
   const x=formData().item||{},n=now();
   return back('Lembretes')+title(x.id?'Editar lembrete':'Novo lembrete')+form('routine-reminder',field('Título','name','text',x.name||'','Ex.: lembrar de levar exames')+dateTimeFields({date:x.date||n.date,time:x.time||n.time})+noteField(x),x.id?'Salvar alterações':'Salvar lembrete')+agendaNotice;
  }
  if(p==='routine-delete'){
   const {key,item}=formData(),message=key==='applicationSchedules'?'A programação será removida. Aplicações já registradas permanecem no histórico.':key==='dose'&&item.scheduleRef?'O registro será excluído. Se a programação ainda estiver ativa para esse horário, ele voltará a aparecer como pendente.':key==='reminders'?'O lembrete será removido da sua agenda.':'O registro será removido do histórico.';
   return back(dashboard[keyPage[key]])+title('Excluir registro',item.name)+'<div class="mfp-card"><p class="meta">'+esc(message)+'</p>'+action('confirm-delete','Excluir','','danger')+action('cancel-delete','Cancelar','','secondary')+'</div>';
  }
  return null;
 };
 api.action=(a,v)=>{
  if(!a.startsWith('routine-'))return false;
  try{
   const k=a.slice(8);
   if(k==='open'){open(v);return true}
   if(k==='quick-dose'){rememberReturn();start('dose-add');return true}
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
   if(k==='confirm-delete'){const {key,item}=formData();commit(key,removeRoutine(S,key,item.id),keyPage[key],'Registro excluído.');return true}
   if(k==='skip'){const ref=currentSchedule(v);if(!ref)throw Error('Programação indisponível.');if(confirm('Registrar que esta aplicação não foi realizada? Isso não altera o calendário informado.'))commit('dose',skipApplication(S,ref),'dose','Registrada como não realizada.');return true}
   if(k==='toggle-reminder'){commit('reminders',toggleReminder(S,v),'reminders','Lembrete atualizado.');return true}
  }catch(e){toast(e.message)}
  return true;
 };
 api.change=el=>{
  if(el.name==='applications-enabled'){
   if(!commit('preferences',{...S.preferences,applicationsEnabled:el.checked},null,el.checked?'Registro de aplicações habilitado.':'Registro oculto. Histórico preservado.'))el.checked=applicationsEnabled(S);return true;
  }
  if(el.name==='repeat'&&el.form?.dataset.form==='routine-schedule'){setDisclosure(el.form,'application-repeat',el.checked);return true}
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
  if(dashboard[p]){const destination=S.routineReturn||{tab:'home',page:null};go(destination.tab,destination.page);return true}
  return false;
 };
 return api;
}
