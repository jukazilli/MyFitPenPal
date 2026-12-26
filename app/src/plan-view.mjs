import {latestVersion,versionForDate,recurringForDate,nextDate,resizeItem,publishVersion,snapshotItem,normalizeItems,snapshotDay,repeatEffective,diffVersions} from './recurrence.mjs';
import {searchFoods,calculate,format,positive} from './model.mjs';

const days=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
export function planUI({S,today,meals,esc,ic,btn,back,title,meta,field,select,form,section,empty,row,dateFormat,show,go,render,toast,loadState,persist}){
 const api={};
 const getDraft=()=>S.planDraft;
 const active=date=>versionForDate(S.mealPlanVersions,date);
 const labelDays=d=>d.length===7?'Todos os dias':d.length?d.map(i=>days[i-1]).join(', '):'Pausado';
 const itemLabel=x=>format(x.qty)+' '+esc(x.unit)+' · '+esc(meals[x.meal]);
 const forDate=date=>recurringForDate(S.mealPlanVersions,S.mealPlanExceptions,S.consumed,date);
 const protectedDates=()=>[...S.mealPlanExceptions,...S.consumed,...S.planned].map(x=>x.date);
 const run=()=>publishVersion(S.mealPlanVersions,{...getDraft(),items:getDraft().items.map(x=>({...resizeItem(x,x.rawQty??x.qty),meal:Number(x.meal)}))},{today,expectedId:getDraft().expectedId,protectedDates:protectedDates()});
 function capture(){
  const f=document.querySelector('[data-form="plan-review"]');if(!f||!getDraft())return;
  const fd=new FormData(f),d=getDraft();
  d.items=d.items.map((x,i)=>({...x,rawQty:fd.get('qty-'+i),meal:Number(fd.get('meal-'+i))}));
  d.days=fd.getAll('day').map(Number);d.effective=fd.get('effective');
 }
 function start(){
  const v=latestVersion(S.mealPlanVersions);
  const first=v&&v.effective>today?v.effective:nextDate(today);
  S.planDraft={expectedId:v?.id||null,effective:first,days:v?[...v.days]:[1,2,3,4,5,6,7],items: v?structuredClone(v.items):normalizeItems(S.planned.filter(x=>x.date===S.date))};
  show('plan-editor');
 }
 // Compact day-level UI; the existing version engine remains the source of truth.
 let repeatDraft=null;
 const longDays=['Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado','Domingo'];
 const lastVersion=()=>latestVersion(S.mealPlanVersions);
 const draftForDate=()=>{const v=lastVersion();if(repeatDraft&&(repeatDraft.date!==S.date||repeatDraft.expectedId!==(v?.id||null)))repeatDraft=null;return repeatDraft};
 const dayItems=()=>snapshotDay({versions:S.mealPlanVersions,exceptions:S.mealPlanExceptions,consumed:S.consumed,planned:S.planned,date:S.date});
 const sameDays=(a,b)=>JSON.stringify([...a].sort((x,y)=>x-y))===JSON.stringify([...b].sort((x,y)=>x-y));
 const makeRepeatDraft=()=>{const v=lastVersion();return {date:S.date,expectedId:v?.id||null,days:[...(v?.days||[])],enabled:!!v?.days.length,copy:!v}};
 const startDate=(d)=>repeatEffective({today,sourceDate:d.copy?d.date:null,previous:lastVersion(),protectedDates:protectedDates()});
 const itemsChanged=(v,items)=>{const x=diffVersions(v,{days:v?.days||[],items});return !!(x.added.length||x.removed.length||x.modified.length||x.moved.length)};
 function publishRepeat(d){
  const v=lastVersion(),stored=loadState(localStorage).mealPlanVersions||[];
  if(latestVersion(stored)?.id!==v?.id)throw Error('Outra aba alterou a repetição. Recarregue antes de salvar.');
  const items=d.copy?dayItems():v?.items||[];
  const r=publishVersion(S.mealPlanVersions,{effective:startDate(d),days:d.enabled?d.days:[],items},{today,expectedId:d.expectedId,protectedDates:protectedDates()});
  if(r.noop){repeatDraft=null;render();toast('A repetição já está atualizada.');return}
  // An explicit copy may replace the composition. Do not silently remove
  // items from a previously saved plan if today's journal is incomplete.
  if(d.enabled&&d.copy&&v&&itemsChanged(v,items)){
   const x=r.diff;
   if(!confirm('Atualizar a repetição com as refeições deste dia? '+x.added.length+' adicionado(s), '+x.removed.length+' removido(s), '+(x.modified.length+x.moved.length)+' alterado(s). Válido a partir de '+dateFormat(r.version.effective)+'.'))return;
  }
  const before=S.mealPlanVersions;S.mealPlanVersions=r.versions;
  if(!persist()){S.mealPlanVersions=before;return}
  repeatDraft=null;render();toast(d.enabled?'Repetição salva a partir de '+dateFormat(r.version.effective)+'.':'Repetição pausada a partir de '+dateFormat(r.version.effective)+'.');
 }
 api.repeatControl=()=>{
  const v=lastVersion(),d=draftForDate(),on=d?d.enabled:!!v?.days.length;
  let html='<div class="repeat-panel"><button type="button" role="switch" aria-checked="'+on+'" aria-controls="repeat-options" class="repeat-toggle" data-action="repeat-toggle"><span>Repetir outros dias</span><span class="repeat-track" aria-hidden="true"><span></span></span></button>';
  if(!on)return html+'<div id="repeat-options" hidden></div></div>';
  const selected=d?.days||v?.days||[];
  const copy=d?.copy??!v;
  let source=[],valid=true;try{source=dayItems()}catch{valid=false}
  const changed=d&&(!v||!sameDays(selected,v.days)||d.copy);
  html+='<div id="repeat-options" class="repeat-options"><div class="week-grid" role="group" aria-label="Dias da semana">'+days.map((day,i)=>'<button type="button" class="repeat-day" aria-label="'+longDays[i]+'" aria-pressed="'+selected.includes(i+1)+'" data-action="repeat-day" data-value="'+(i+1)+'">'+day+'</button>').join('')+'</div>';
  if(copy){
   html+=meta(!valid?'Revise os alimentos deste dia antes de repetir.':source.length?'As refeições deste dia serão planejadas nos dias marcados.':'Adicione alimentos às refeições deste dia primeiro.');
  }else if(v&&valid&&source.length&&itemsChanged(v,source)){
   html+=btn('repeat-copy','Usar refeições deste dia','','action-text repeat-inline-action');
  }
  if(d?.copy&&v)html+=btn('repeat-keep','Manter refeições da repetição atual','','action-text repeat-inline-action');
  if(changed)html+=meta('A partir de '+dateFormat(startDate(d)))+'<button type="button" data-action="repeat-save" class="primary repeat-save" '+(!selected.length||copy&&(!valid||!source.length)?'disabled':'')+'>Salvar repetição</button>';
  else if(v?.effective>today)html+=meta('A partir de '+dateFormat(v.effective));
  return html+'</div></div>';
 };
 api.forDate=forDate;
 api.skipped=date=>recurringForDate(S.mealPlanVersions,S.mealPlanExceptions.filter(x=>x.kind!=='skip'),S.consumed,date).filter(x=>S.mealPlanExceptions.some(e=>e.occurrenceId===x.planRef.occurrenceId&&e.kind==='skip'));
 api.capture=capture;
 api.detail=p=>{
  const d=getDraft();
  if(p==='plan-editor'&&d){
   const content='<p class="meta">'+(d.expectedId?'Edite apenas o necessário. A revisão mantém o diário e as datas anteriores.':'Use os alimentos planejados do dia selecionado como ponto de partida ou adicione novos.')+'</p><div class="field"><span>Repetir nos dias</span><div class="week-grid">'+days.map((day,i)=>'<label class="weekday"><input type="checkbox" name="day" value="'+(i+1)+'" '+(d.days.includes(i+1)?'checked':'')+'><span>'+day+'</span></label>').join('')+'</div></div>'+field('Começa em','effective','date',d.effective)+('<p class="meta">Desmarque todos os dias para pausar uma rotina existente.</p>')+d.items.map((x,i)=>'<div class="plan-item"><div class="section-head"><strong>'+esc(x.name)+'</strong>'+btn('plan-remove',ic('trash-2'),i,'trash')+'</div><div class="field-pair">'+field('Quantidade ('+x.unit+')','qty-'+i,'number',x.rawQty??x.qty)+select('Refeição','meal-'+i,meals,x.meal)+'</div></div>').join('')+btn('plan-add',ic('plus')+' Adicionar alimento ou receita','','secondary');
   return back('Dieta')+title(d.expectedId?'Revisar plano':'Criar plano recorrente')+form('plan-review',content,'Revisar alterações');
  }
  if(p==='plan-add'){
   return back('Plano')+title('Adicionar ao plano')+'<label class="search">'+ic('search')+'<input type="search" name="plan-search" aria-label="Buscar alimento ou receita" placeholder="Buscar alimento ou receita" value="'+esc(S.planSearch||'')+'"></label><div class="list" id="plan-search-results">'+api.results()+'</div>';
  }
  if(p==='plan-qty'){
   const x=S.planChoice;return back('Catálogo')+title(x.name)+form('plan-qty',field('Quantidade ('+(x.id.startsWith('a')?'g':'porções')+')','qty','number','')+select('Refeição','meal',meals,S.meal),'Adicionar ao plano');
  }
  if(p==='plan-review'){
   const {version,diff}=S.planReview;
   const groups=[['Mantidos',diff.unchanged],['Adicionados',diff.added],['Removidos',diff.removed],['Alterados',diff.modified],['Mudaram de refeição',diff.moved]];
   return back('Editar plano')+title('Confirme a revisão','Revisão '+version.revision+' · '+dateFormat(version.effective))+'<div class="mfp-card"><h2>'+esc(labelDays(version.days))+'</h2>'+meta('A mudança vale apenas a partir de '+dateFormat(version.effective)+'. Não altera os registros anteriores.')+groups.map(([name,l])=>'<div class="diff-group"><h3>'+name+' · '+l.length+'</h3>'+l.map(x=>'<div class="diff-item">'+esc((x.after||x).name)+'<span class="meta">'+(x.before?itemLabel(x.before)+' → '+itemLabel(x.after):itemLabel(x))+'</span></div>').join('')+'</div>').join('')+'</div>'+btn('plan-confirm','Confirmar revisão');
  }
  if(p==='plan-history')return back(S.planHistoryReturn==='settings'?'Configurações':'Dieta')+title('Revisões do plano','Histórico de versões preservado')+S.mealPlanVersions.slice().reverse().map(v=>'<div class="mfp-card"><div class="section-head"><h2>Revisão '+v.revision+'</h2><span class="tag">'+esc(dateFormat(v.effective))+'</span></div>'+meta(labelDays(v.days)+(S.mealPlanVersions.some(w=>w.revision>v.revision&&w.effective===v.effective)?' · Substituída antes da vigência':''))+'<details><summary>'+v.items.length+' item(ns) · Ver composição</summary>'+v.items.map(x=>'<div class="diff-item">'+esc(x.name)+'<span class="meta">'+itemLabel(x)+'</span></div>').join('')+'</details></div>').join('');
  if(p==='plan-occurrence-edit'){const x=S.planOccurrence;return back('Refeição')+title(x.name,'Alteração somente em '+dateFormat(x.date))+form('plan-occurrence',field('Quantidade ('+x.unit+')','qty','number',x.qty),'Salvar apenas neste dia');}
  return null;
 };
 api.results=()=>[...S.custom.filter(x=>x.name.toLocaleLowerCase('pt-BR').includes((S.planSearch||'').toLocaleLowerCase('pt-BR'))),...searchFoods(S.planSearch||'')].slice(0,45).map(x=>row('utensils',x.name,x.id.startsWith('a')?'TACO / TBCA · g':'Receita pessoal · porções','plan-choose',x.id)).join('')||empty('Nenhum item encontrado.');
 api.action=(a,v)=>{
  if(a==='repeat-toggle'){
   const draft=draftForDate(),current=lastVersion(),on=draft?draft.enabled:!!current?.days.length;
   if(on){
    if(current?.days.length){
     const pause={...makeRepeatDraft(),enabled:false,days:[],copy:false};
     if(confirm('Pausar a repetição a partir de '+dateFormat(startDate(pause))+'? Os registros anteriores serão mantidos.'))try{publishRepeat(pause)}catch(e){toast(e.message)}
    }else{repeatDraft=null;render()}
   }else{repeatDraft={...makeRepeatDraft(),enabled:true};if(!current)repeatDraft.days=[];else if(!current.days.length){repeatDraft.days=[...(S.mealPlanVersions.slice(0,-1).reverse().find(x=>x.days.length)?.days||[])];}render()}
   return true;
  }
  if(a==='repeat-day'){
   const d=draftForDate()||makeRepeatDraft(),day=Number(v);if(!Number.isInteger(day)||day<1||day>7)return true;
   d.enabled=true;d.days=d.days.includes(day)?d.days.filter(x=>x!==day):[...d.days,day].sort((a,b)=>a-b);repeatDraft=d;render();return true;
  }
  if(a==='repeat-copy'||a==='repeat-keep'){
   const d=draftForDate()||makeRepeatDraft();d.enabled=true;d.copy=a==='repeat-copy';repeatDraft=d;render();return true;
  }
  if(a==='repeat-save'){
   const d=draftForDate();if(!d?.enabled||!d.days.length){toast('Selecione pelo menos um dia.');return true}
   try{publishRepeat(d)}catch(e){toast(e.message)}return true;
  }
  if(a==='plan-start'){try{start()}catch(e){toast(e.message)}return true}
  if(a==='plan-history'){S.planHistoryReturn=S.tab;show('plan-history');return true}
  if(a==='plan-add'){capture();S.planSearch='';show('plan-add');return true}
  if(a==='plan-remove'){capture();getDraft().items.splice(+v,1);show('plan-editor');return true}
  if(a==='plan-choose'){S.planChoice=[...S.custom,...searchFoods(S.planSearch||'')].find(x=>x.id===v);if(S.planChoice)show('plan-qty');return true}
  if(a==='plan-confirm'){
   try{
    const stored=loadState(localStorage).mealPlanVersions||[];
    if(latestVersion(stored)?.id!==latestVersion(S.mealPlanVersions)?.id)throw Error('Outra aba alterou o plano. Recarregue antes de salvar.');
    const r=run();if(r.noop){toast('Nenhuma alteração.');show('plan-editor');return true}
    const prior=S.mealPlanVersions;S.mealPlanVersions=r.versions;if(!persist()){S.mealPlanVersions=prior;return true;}S.date=r.version.effective;S.planDraft=null;go('diet');toast('Revisão salva.');
   }catch(e){toast(e.message)}
   return true;
  }
  return false;
 };
 api.submit=(kind,F)=>{
  if(kind==='plan-review'){capture();try{const r=run();if(r.noop){toast('Nenhuma alteração para salvar.');return true}S.planReview=r;show('plan-review')}catch(e){toast(e.message)}return true}
  if(kind==='plan-qty'){try{const x=S.planChoice,n=positive(F.qty);const item=snapshotItem({id:crypto.randomUUID(),sourceId:x.id,name:x.name,meal:+F.meal,qty:n,unit:x.id.startsWith('a')?'g':'porção',nutrition:calculate(x,n)});getDraft().items.push(item);show('plan-editor')}catch(e){toast(e.message)}return true}
  return false;
 };
 api.back=p=>{
  if(p==='plan-editor'){capture();if(confirm('Descartar o rascunho não salvo?')){S.planDraft=null;go('diet')}return true}
  if(p==='plan-history'){go(S.planHistoryReturn==='settings'?'settings':'diet');return true}
  if(p==='plan-add'||p==='plan-review'){show('plan-editor');return true}
  if(p==='plan-qty'){show('plan-add');return true}
  if(p==='plan-occurrence-edit'){show('meal-detail');return true}
  return false;
 };
 return api;
}
