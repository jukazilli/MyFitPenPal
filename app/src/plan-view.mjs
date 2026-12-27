import {projectMeals,daysForItem,mealEffective,updateMealItem,undoMealConsumption,moveMealItem,WEEKDAYS,WEEKDAY_NAMES,weekdays} from './meal-repeat.mjs';
import {format} from './model.mjs';

// Native switches/checkboxes preserve form values during disclosure; no rerender.
export const toggleField=(name,label,controls,checked=false,disabled=false)=>
 '<label class="meal-switch"><span>'+label+'</span><span class="switch-control"><input type="checkbox" role="switch" name="'+name+'" aria-label="'+label+'" aria-controls="'+controls+'" '+(checked?'checked ':'')+(disabled?'disabled':'')+'><span class="repeat-track" aria-hidden="true"><span></span></span></span></label>';
export const weekField=(selected=[],disabled=true)=>'<div class="week-grid meal-week" role="group" aria-label="Dias da semana">'+WEEKDAYS.map((d,i)=>'<label class="weekday"><input type="checkbox" name="repeat-day" value="'+(i+1)+'" aria-label="'+WEEKDAY_NAMES[i]+'" '+(selected.includes(i+1)?'checked ':'')+(disabled?'disabled':'')+'><span>'+d+'</span></label>').join('')+'</div>';

export function setDisclosure(form,id,enabled){
 const panel=form.querySelector('#'+id);if(!panel)return;
 panel.hidden=!enabled;
 panel.querySelectorAll('input,select,button').forEach(el=>el.disabled=!enabled);
}
export function selectedDays(form){return new FormData(form).getAll('repeat-day').map(Number)}

export function planUI({S,today,meals,esc,back,title,meta,field,form,empty,dateFormat,show,go,toast,persist,btn,select,commitPatch}){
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
  if(p==='meal-move'){
   const {item:x,kind}=S.mealEdit;
   return back('Editar alimento')+title('Corrigir data ou refeição',x.name)+form('meal-move',field('Data','date','date',x.date)+select('Refeição','meal',meals,x.meal)+meta('Somente este registro será movido. A rotina de repetição permanece como está.'),'Salvar correção');
  }
  if(p==='edit-meal'||p==='remove-meal'){
   const {item:x,hasRepeat}=S.mealEdit,remove=p==='remove-meal';
   const chosen=daysForItem(S,x,today),effective=mealEffective(S,{meal:x.meal,sourceDate:x.date,today});
   const when=meta('A rotina futura será atualizada a partir de '+dateFormat(effective)+'.');
   const repeatControl=(checked,disabled)=>toggleField('repeat-enabled','Repetir outros dias','edit-repeat-days',checked,disabled)
    +'<div id="edit-repeat-days" class="meal-disclosure" '+(checked?'':'hidden')+'>'+weekField(chosen,disabled||!checked)+when+'</div>'
    +(hasRepeat?'<div id="repeat-end-label" class="meal-disclosure" hidden>'+meta('Este dia será mantido. As repetições serão encerradas a partir de '+dateFormat(effective)+'.')+'</div>':'');
   let content=remove?'<p class="meta">'+esc(x.name)+' será removido de '+esc(dateFormat(x.date))+'.</p>':field('Quantidade ('+x.unit+')','qty','number',x.qty);
   if(hasRepeat)content+=toggleField('also-future',remove?'Remover também as próximas repetições':'Alterar também as próximas repetições','occurrence-future')
    +'<div id="occurrence-future" class="meal-disclosure" hidden>'+(remove?when:repeatControl(true,true))+'</div>';
   else if(!remove)content+=repeatControl(false,false);
   return back('Refeição')+title(remove?'Remover alimento':x.name,meals[x.meal]+' · '+dateFormat(x.date))+form(remove?'remove-meal':'edit-meal',content,remove?'Remover':'Salvar alterações')+(!remove&&S.mealEdit.kind==='consumed'?btn('undo-consume','Voltar para planejado','','secondary'):'')+(!remove&&S.mealEdit.kind!=='occurrence'&&!x.planRef?btn('meal-move','Corrigir data ou refeição','','secondary'):'');
  }
  return null;
 };
 api.action=(action)=>{
  if(action==='plan-history'){S.planHistoryReturn=S.tab;show('plan-history');return true}
  if(action==='meal-move'){show('meal-move');return true}
  if(action==='undo-consume'){
   if(!confirm('Voltar este registro para planejado? Alterações ainda não salvas serão descartadas.'))return true;
   try{if(commitPatch(undoMealConsumption(S,S.mealEdit.item))){show('meal-detail');toast('Consumo desfeito. Alimento voltou para planejado.')}}catch(e){toast(e.message)}return true;
  }
  return false;
 };
 api.hasRepeat=x=>daysForItem(S,x,today).length>0;
 api.openRecord=(kind,item,remove=false)=>{
  S.mealEdit={kind,item,hasRepeat:api.hasRepeat(item)};
  show(remove?'remove-meal':'edit-meal');
 };
 api.submit=(kind,F,f)=>{
  if(kind==='meal-move'){
   try{const edit=S.mealEdit,meal=Number(F.meal);const items=moveMealItem(S,{kind:edit.kind,item:edit.item,date:F.date,meal,today});if(commitPatch({[edit.kind]:items})){S.date=F.date;S.meal=meal;show('meal-detail');toast('Registro corrigido.')}}catch(e){toast(e.message)}return true;
  }
  if(kind!=='edit-meal'&&kind!=='remove-meal')return false;
  try{
   const remove=kind==='remove-meal',edit=S.mealEdit,repeat=F['repeat-enabled']==='on';
   const alsoFuture=edit.hasRepeat?F['also-future']==='on':!remove&&repeat;
   const result=updateMealItem(S,{kind:edit.kind,item:edit.item,today,qty:F.qty,remove,alsoFuture,repeat,days:selectedDays(f)});
   const keys=['planned','consumed','mealPlanExceptions','mealRepeatVersions'],prior=Object.fromEntries(keys.map(k=>[k,S[k]]));
   keys.forEach(k=>S[k]=result[k]);
   if(!persist()){Object.assign(S,prior);return true;}
   show('meal-detail');
   toast(alsoFuture?(remove||!repeat?'Repetições encerradas a partir de ':'Repetição atualizada a partir de ')+dateFormat(result.effective):remove?'Removido somente neste dia.':'Salvo somente neste dia.');
  }catch(e){toast(e.message)}
  return true;
 };
 api.change=(form,element)=>{
  if(!['edit-meal','remove-meal'].includes(form.dataset.form))return false;
  const refreshRepeat=()=>{
   const repeat=form.elements['repeat-enabled'];if(!repeat)return;
   setDisclosure(form,'edit-repeat-days',repeat.checked);
   const label=form.querySelector('#repeat-end-label');if(label)label.hidden=repeat.checked;
  };
  if(element.name==='also-future'){
   setDisclosure(form,'occurrence-future',element.checked);
   if(element.checked)refreshRepeat();
   return true;
  }
  if(element.name==='repeat-enabled'){refreshRepeat();return true}
  return false;
 };
 api.back=p=>{
  if(p==='plan-history'){go(S.planHistoryReturn==='settings'?'settings':'diet');return true}
  if(p==='meal-move'){show('edit-meal');return true}
  if(p==='meal-move'){
   const {item:x,kind}=S.mealEdit;
   return back('Editar alimento')+title('Corrigir data ou refeição',x.name)+form('meal-move',field('Data','date','date',x.date)+select('Refeição','meal',meals,x.meal)+meta('Somente este registro será movido. A rotina de repetição permanece como está.'),'Salvar correção');
  }
  if(p==='edit-meal'||p==='remove-meal'){show('meal-detail');return true}
  return false;
 };
 return api;
}
