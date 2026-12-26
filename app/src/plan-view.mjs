import {projectMeals,daysForItem,mealEffective,editMealOccurrence,WEEKDAYS,WEEKDAY_NAMES,weekdays} from './meal-repeat.mjs';
import {format} from './model.mjs';

// Native switches/checkboxes preserve form values during disclosure; no rerender.
export const toggleField=(name,label,controls,checked=false)=>
 '<label class="meal-switch"><span>'+label+'</span><span class="switch-control"><input type="checkbox" role="switch" name="'+name+'" aria-label="'+label+'" aria-controls="'+controls+'" '+(checked?'checked':'')+'><span class="repeat-track" aria-hidden="true"><span></span></span></span></label>';
export const weekField=(selected=[],disabled=true)=>'<div class="week-grid meal-week" role="group" aria-label="Dias da semana">'+WEEKDAYS.map((d,i)=>'<label class="weekday"><input type="checkbox" name="repeat-day" value="'+(i+1)+'" aria-label="'+WEEKDAY_NAMES[i]+'" '+(selected.includes(i+1)?'checked ':'')+(disabled?'disabled':'')+'><span>'+d+'</span></label>').join('')+'</div>';

export function setDisclosure(form,id,enabled){
 const panel=form.querySelector('#'+id);if(!panel)return;
 panel.hidden=!enabled;
 panel.querySelectorAll('input,select').forEach(input=>input.disabled=!enabled);
}
export function selectedDays(form){return new FormData(form).getAll('repeat-day').map(Number)}

export function planUI({S,today,meals,esc,back,title,meta,field,form,empty,dateFormat,show,go,toast,persist}){
 const api={};
 const forDate=(date,exceptions=S.mealPlanExceptions)=>projectMeals(S.mealPlanVersions,S.mealRepeatVersions,exceptions,S.consumed,date);
 api.forDate=forDate;
 api.skipped=date=>forDate(date,S.mealPlanExceptions.filter(x=>x.kind!=='skip')).filter(x=>S.mealPlanExceptions.some(e=>e.occurrenceId===x.planRef.occurrenceId&&e.kind==='skip'));
 const labelDays=d=>d.length===7?'Todos os dias':d.length?d.map(i=>WEEKDAYS[i-1]).join(', '):'Pausado';
 const itemLabel=x=>format(x.qty)+' '+esc(x.unit);
 api.detail=p=>{
  if(p==='plan-history'){
   const versions=S.mealRepeatVersions.slice().reverse().map(v=>'<div class="mfp-card"><div class="section-head"><h2>'+esc(meals[v.meal])+'</h2><span class="tag">'+esc(dateFormat(v.effective))+'</span></div>'+meta('Revisão '+v.revision)+(S.mealRepeatVersions.some(w=>w.meal===v.meal&&w.revision>v.revision&&w.effective===v.effective)?meta('Substituída antes da vigência'):'')+'<details><summary>Ver composição por dia</summary>'+weekdays.map(d=>'<h3>'+WEEKDAY_NAMES[d-1]+'</h3>'+((v.slots[d]||[]).map(x=>'<div class="diff-item">'+esc(x.name)+'<span class="meta">'+itemLabel(x)+'</span></div>').join('')||empty('Sem repetição'))).join('')+'</details></div>').join('');
   const legacy=S.mealPlanVersions.slice().reverse().map(v=>'<div class="mfp-card"><div class="section-head"><h2>Rotina anterior · '+v.revision+'</h2><span class="tag">'+esc(dateFormat(v.effective))+'</span></div>'+meta(labelDays(v.days))+'<details><summary>'+v.items.length+' item(ns) · Ver composição</summary>'+v.items.map(x=>'<div class="diff-item">'+esc(x.name)+'<span class="meta">'+itemLabel(x)+' · '+esc(meals[x.meal])+'</span></div>').join('')+'</details></div>').join('');
   return back(S.planHistoryReturn==='settings'?'Configurações':'Dieta')+title('Histórico das repetições')+(versions||legacy?versions+legacy:empty('Nenhuma repetição.'));
  }
  if(p==='plan-occurrence-edit'||p==='plan-occurrence-remove'){
   const x=S.planOccurrence,remove=p==='plan-occurrence-remove';
   const chosen=daysForItem(S,x,today),effective=mealEffective(S,{meal:x.meal,sourceDate:x.date,today});
   const content=(remove?'<p class="meta">Remover '+esc(x.name)+' apenas de '+esc(dateFormat(x.date))+'.</p>':field('Quantidade ('+x.unit+')','qty','number',x.qty))
    +toggleField('also-future',remove?'Remover também as próximas repetições':'Alterar também as próximas repetições','occurrence-future')
    +'<div id="occurrence-future" class="meal-disclosure" hidden>'+(!remove?weekField(chosen.length?chosen:[],true):'')+meta('A rotina futura será atualizada a partir de '+dateFormat(effective))+'</div>';
   return back('Refeição')+title(remove?'Remover alimento':x.name,meals[x.meal]+' · '+dateFormat(x.date))+form(remove?'plan-occurrence-remove':'plan-occurrence',content,remove?'Remover':'Salvar alterações');
  }
  return null;
 };
 api.action=(action)=>{
  if(action==='plan-history'){S.planHistoryReturn=S.tab;show('plan-history');return true}
  return false;
 };
 api.submit=(kind,F,f)=>{
  if(kind!=='plan-occurrence'&&kind!=='plan-occurrence-remove')return false;
  try{
   const alsoFuture=F['also-future']==='on',remove=kind==='plan-occurrence-remove';
   const result=editMealOccurrence(S,{item:S.planOccurrence,today,qty:F.qty,remove,alsoFuture,days:selectedDays(f)});
   const oldExceptions=S.mealPlanExceptions,oldVersions=S.mealRepeatVersions;
   S.mealPlanExceptions=result.mealPlanExceptions;S.mealRepeatVersions=result.mealRepeatVersions;
   if(!persist()){S.mealPlanExceptions=oldExceptions;S.mealRepeatVersions=oldVersions;return true;}
   show('meal-detail');toast(alsoFuture?'Repetição atualizada a partir de '+dateFormat(result.effective):remove?'Removido somente neste dia.':'Quantidade atualizada somente neste dia.');
  }catch(e){toast(e.message)}
  return true;
 };
 api.change=(form,element)=>{
  if(element.name!=='also-future')return false;
  setDisclosure(form,'occurrence-future',element.checked);return true;
 };
 api.back=p=>{
  if(p==='plan-history'){go(S.planHistoryReturn==='settings'?'settings':'diet');return true}
  if(p==='plan-occurrence-edit'||p==='plan-occurrence-remove'){show('meal-detail');return true}
  return false;
 };
 return api;
}
