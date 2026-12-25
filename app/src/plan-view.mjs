import {latestVersion,versionForDate,recurringForDate,nextDate,resizeItem,publishVersion,snapshotItem,normalizeItems} from './recurrence.mjs';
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
 api.dietCard=()=>{
  const v=active(S.date),last=latestVersion(S.mealPlanVersions);
  return '<div class="mfp-card recurring-card"><div class="section-head"><span class="tile-icon">'+ic('calendar-days')+'</span><span class="text-group"><h2>Plano recorrente</h2>'+meta(v?labelDays(v.days)+' · Revisão '+v.revision:last?'Programado para '+dateFormat(last.effective):'Repita seu próprio plano, sem refazer as refeições.')+'</span></div>'+(last&&last.id!==v?.id?'<p class="meta">Revisão '+last.revision+' a partir de '+dateFormat(last.effective)+'</p>':'')+btn('plan-start',last?'Revisar plano':'Criar plano','','secondary')+(last?btn('plan-history','Ver revisões','','action-text'):'')+'</div>';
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
  if(p==='plan-history')return back('Dieta')+title('Revisões do plano','Histórico de versões preservado')+S.mealPlanVersions.slice().reverse().map(v=>'<div class="mfp-card"><div class="section-head"><h2>Revisão '+v.revision+'</h2><span class="tag">'+esc(dateFormat(v.effective))+'</span></div>'+meta(labelDays(v.days)+(S.mealPlanVersions.some(w=>w.revision>v.revision&&w.effective===v.effective)?' · Substituída antes da vigência':''))+'<details><summary>'+v.items.length+' item(ns) · Ver composição</summary>'+v.items.map(x=>'<div class="diff-item">'+esc(x.name)+'<span class="meta">'+itemLabel(x)+'</span></div>').join('')+'</details></div>').join('');
  if(p==='plan-occurrence-edit'){const x=S.planOccurrence;return back('Refeição')+title(x.name,'Alteração somente em '+dateFormat(x.date))+form('plan-occurrence',field('Quantidade ('+x.unit+')','qty','number',x.qty),'Salvar apenas neste dia');}
  return null;
 };
 api.results=()=>[...S.custom.filter(x=>x.name.toLocaleLowerCase('pt-BR').includes((S.planSearch||'').toLocaleLowerCase('pt-BR'))),...searchFoods(S.planSearch||'')].slice(0,45).map(x=>row('utensils',x.name,x.id.startsWith('a')?'TACO / TBCA · g':'Receita pessoal · porções','plan-choose',x.id)).join('')||empty('Nenhum item encontrado.');
 api.action=(a,v)=>{
  if(a==='plan-start'){try{start()}catch(e){toast(e.message)}return true}
  if(a==='plan-history'){show('plan-history');return true}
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
  if(p==='plan-history'){go('diet');return true}
  if(p==='plan-add'||p==='plan-review'){show('plan-editor');return true}
  if(p==='plan-qty'){show('plan-add');return true}
  if(p==='plan-occurrence-edit'){show('meal-detail');return true}
  return false;
 };
 return api;
}
