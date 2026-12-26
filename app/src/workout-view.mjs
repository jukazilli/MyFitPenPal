import {makeWorkoutDraft,addDraftSeries,updateDraftSeries,toggleDraftSeries,finishDraft,saveWorkoutHistory} from './workout-records.mjs';
import {removeById,sortedPersonal} from './personal-records.mjs';
import {format} from './model.mjs';

export function workoutUI({S,plans,today,esc,ic,btn,back,title,meta,row,field,form,section,empty,show,go,toast,commitPatch}){
 const api={},current=()=>S.workouts.find(x=>x.id===S.workoutHistoryId),draft=()=>S.workoutDraft,df=()=>S.workoutHistoryDraft;
 const pendingButton=()=>draft()?btn('workout-resume','Retomar treino · '+esc(draft().name),'','secondary'):'';
 const planStart=()=>draft()?pendingButton():btn('workout-start','Registrar minha sessão');
 api.home=()=>title('Exercícios','Escolha uma categoria')+(draft()?'<div class="mfp-card">'+meta('Sessão em andamento')+pendingButton()+'</div>':'')+plans.map((p,i)=>'<button class="exercise-card '+(i<2?'photo-card':'')+' '+p.style+' cursor-interaction" data-action="plan" data-value="'+i+'">'+(i<2?'<img src="/editorial/'+(i===0?'home-workout':'gym')+'.webp" alt="">':'')+'<div class="text-group"><strong>'+esc(p.name)+'</strong><span class="meta">'+esc(p.desc)+'</span><span class="meta">Ver exercícios '+ic('chevron-right')+'</span></div>'+(i<2?'':'<span class="exercise-symbol">'+ic(p.icon)+'</span>')+'</button>').join('')+section('Histórico de sessões')+(sortedPersonal(S.workouts).map(x=>row('dumbbell',x.name,x.date.split('-').reverse().join('/')+' · '+x.series.length+' série(s)','workout-history',x.id)).join('')||empty('Nenhuma sessão registrada.'))+'<p class="smallprint">Categorias de registro; planos e vídeos em curadoria. Utilize os exercícios orientados ao seu caso.</p>';
 const video='<div class="video-frame"><span class="meta">Demonstração em curadoria</span></div>';
 const seriesDisplay=x=>'<div class="list-row"><span class="text-group"><strong>'+esc(x.exercise||'Exercício')+'</strong>'+meta((x.load!==''&&x.load!=null?x.load+' kg · ':'')+(x.reps||'—')+' repetições')+'</span></div>';
 api.detail=p=>{
  if(p==='plan'){
   const plan=plans[S.plan];return back('Exercícios')+title(plan.name,plan.desc)+'<div class="list">'+plan.ex.map((e,i)=>row('dumbbell',e,'Ver exercício','exercise-detail',i)).join('')+'</div>'+planStart()+'<p class="smallprint">Registre apenas exercícios que você já conhece ou que seu profissional orientou. Sem prescrição de carga, séries ou repetições.</p>';
  }
  if(p==='exercise-detail'){
   const plan=plans[S.plan];return back('Plano')+title(plan.ex[S.exercise],plan.name)+video+planStart()+'<p class="smallprint">Vídeo ainda não validado. Não há instruções de execução nesta versão.</p>';
  }
  if(p==='workout'){
   const d=draft();if(!d)return back('Exercícios')+title('Nenhuma sessão em andamento');const rows=d.series.filter(x=>x.exerciseIndex===d.position);
   return back('Exercícios')+title(d.exercises[d.position],d.name+' · '+(d.position+1)+' de '+d.exercises.length)+video+'<div class="mfp-card"><h2>Registrar execução</h2><div class="series-row meta"><span>Série</span><span>kg</span><span>Reps</span><span></span></div>'+rows.map((v,i)=>'<div class="series-row"><span>'+(i+1)+'</span><input inputmode="decimal" aria-label="Carga da série '+(i+1)+'" data-series="'+v.id+'" data-field="load" value="'+esc(v.load)+'" placeholder="—"><input inputmode="numeric" aria-label="Repetições da série '+(i+1)+'" data-series="'+v.id+'" data-field="reps" value="'+esc(v.reps)+'" placeholder="—"><button type="button" data-action="series" data-value="'+v.id+'" aria-label="Concluir série '+(i+1)+'" aria-pressed="'+v.done+'">'+ic('check')+'</button></div>').join('')+btn('workout-add-series',ic('plus')+' Adicionar série','','secondary')+'</div><div class="routine-actions">'+(d.position>0?btn('workout-move','Anterior','-1','secondary'):'')+(d.position<d.exercises.length-1?btn('workout-move','Próximo exercício','1','secondary'):'')+'</div>'+btn('workout-finish','Finalizar')+btn('workout-discard','Descartar sessão','','secondary');
  }
  if(p==='workout-summary'||p==='workout-history'){
   const x=current();if(!x)return back('Exercícios')+title('Sessão indisponível');
   return back('Exercícios')+title(p==='workout-summary'?'Sessão concluída':x.name)+(p==='workout-summary'?'<div class="mfp-card"><h2>'+esc(x.name)+'</h2><p class="large-number">'+x.series.length+' série(s)</p>'+meta('Registro neste dispositivo')+'</div>':'')+section('Séries registradas')+(x.series.map(seriesDisplay).join('')||empty('Sem séries registradas.'))+btn('workout-edit','Editar sessão',x.id,'primary')+btn('workout-delete','Excluir sessão',x.id,'secondary')+(p==='workout-summary'?btn('nav','Voltar aos exercícios','exercise','secondary'):'');
  }
  if(p==='workout-edit'){
   const d=df();if(!d)return back('Exercícios')+title('Sessão indisponível');
   return back('Sessão')+title('Editar sessão',d.name)+form('workout-save-history',field('Data','date','date',d.date)+section('Séries registradas',btn('workout-history-add','Adicionar série','','action-text'))+(d.series.map((x,i)=>'<div class="recipe-ingredient"><div class="section-head"><strong>Série '+(i+1)+'</strong><button type="button" class="trash" data-action="workout-history-remove" data-value="'+esc(x.id)+'" aria-label="Remover série '+(i+1)+'">'+ic('trash-2')+'</button></div>'+field('Exercício realizado','exercise-'+x.id,'text',x.exercise)+'<div class="routine-date-grid"><label class="field">Carga (kg, opcional)<input inputmode="decimal" name="load-'+esc(x.id)+'" value="'+esc(x.load)+'"></label>'+field('Repetições','reps-'+x.id,'number',x.reps)+'</div></div>').join('')||empty('Adicione pelo menos uma série ou exclua a sessão.')),'Salvar alterações');
  }
  if(p==='workout-delete-confirm'){const x=current();return back('Sessão')+title('Excluir sessão',x?.name||'')+'<div class="mfp-card">'+meta('Todas as séries desta sessão serão removidas do histórico.')+btn('workout-delete-confirm','Excluir','','danger')+btn('back','Cancelar','','secondary')+'</div>';}
  if(p==='workout-discard-confirm')return back('Sessão')+title('Descartar sessão')+'<div class="mfp-card">'+meta('Os registros em andamento serão descartados. Sessões já salvas não serão alteradas.')+btn('workout-discard-confirm','Descartar','','danger')+btn('back','Cancelar','','secondary')+'</div>';
  return null;
 };
 api.action=(a,v)=>{
  if(!['plan','exercise-detail','series'].includes(a)&&!a.startsWith('workout-'))return false;
  try{
   if(a==='plan'){S.plan=+v;S.exercise=0;show('plan');return true}
   if(a==='exercise-detail'){S.exercise=+v;show('exercise-detail');return true}
   if(a==='workout-start'){
    if(draft()){show('workout');return true}
    if(commitPatch({workoutDraft:makeWorkoutDraft(plans[S.plan],S.plan,S.page==='exercise-detail'?S.exercise:0)}))show('workout');return true;
   }
   if(a==='workout-resume'){if(draft())show('workout');else go('exercise');return true}
   if(a==='workout-move'){const d=draft(),n=d.position+Number(v);if(n>=0&&n<d.exercises.length&&commitPatch({workoutDraft:{...d,position:n}}))show('workout');return true}
   if(a==='workout-add-series'){if(commitPatch({workoutDraft:addDraftSeries(draft())}))show('workout');return true}
   if(a==='series'){if(commitPatch({workoutDraft:toggleDraftSeries(draft(),v)}))show('workout');return true}
   if(a==='workout-finish'){const d=draft(),x=finishDraft(d,today);if(d.series.some(s=>!s.done&&(s.load||s.reps))&&!confirm('Existem séries preenchidas ainda não confirmadas. Finalizar apenas com as séries concluídas?'))return true;if(commitPatch({workouts:[...S.workouts,x],workoutDraft:null})){S.workoutHistoryId=x.id;show('workout-summary');toast('Sessão salva.')}return true}
   if(a==='workout-discard'){show('workout-discard-confirm');return true}
   if(a==='workout-discard-confirm'){if(commitPatch({workoutDraft:null})){go('exercise');toast('Sessão descartada.')}return true}
   if(a==='workout-history'){S.workoutHistoryId=v;show('workout-history');return true}
   if(a==='workout-edit'){const x=current();if(!x)throw Error('Sessão indisponível.');S.workoutHistoryDraft={...x,series:x.series.map(y=>({...y,id:y.id||crypto.randomUUID(),load:String(y.load??''),reps:String(y.reps??'')}))};show('workout-edit');return true}
   if(a==='workout-history-add'){df().series.push({id:crypto.randomUUID(),exercise:'',load:'',reps:''});show('workout-edit');return true}
   if(a==='workout-history-remove'){df().series=df().series.filter(x=>x.id!==v);show('workout-edit');return true}
   if(a==='workout-delete'){show('workout-delete-confirm');return true}
   if(a==='workout-delete-confirm'){if(commitPatch({workouts:removeById(S.workouts,S.workoutHistoryId)})){go('exercise');toast('Sessão excluída.')}return true}
  }catch(e){toast(e.message)}
  return true;
 };
 api.input=el=>{
  if(el.dataset.series){const d=draft(),before=d?.series.find(x=>x.id===el.dataset.series);if(!before)return true;try{if(commitPatch({workoutDraft:updateDraftSeries(d,el.dataset.series,el.dataset.field,el.value)})){const b=el.parentElement.querySelector('[data-action="series"]');if(b)b.setAttribute('aria-pressed',String(draft().series.find(x=>x.id===before.id).done));}else el.value=before[el.dataset.field];}catch(e){toast(e.message)}return true}
  if(el.form?.dataset.form!=='workout-save-history')return false;
  if(el.name==='date')df().date=el.value;else{const [key,...parts]=el.name.split('-'),x=df().series.find(y=>y.id===parts.join('-'));if(x&&['exercise','load','reps'].includes(key))x[key]=el.value;}
  return true;
 };
 api.submit=(kind,F)=>{if(kind!=='workout-save-history')return false;try{const d=df();const series=d.series.map(x=>({...x,exercise:F['exercise-'+x.id],load:F['load-'+x.id],reps:F['reps-'+x.id]}));if(commitPatch({workouts:saveWorkoutHistory(S.workouts,d.id,F,series,today)})){show('workout-history');toast('Sessão atualizada.')}}catch(e){toast(e.message)}return true};
 api.back=p=>{
  if(p==='exercise-detail'){show('plan');return true}
  if(['plan','workout','workout-summary','workout-history'].includes(p)){go('exercise');return true}
  if(p==='workout-edit'||p==='workout-delete-confirm'){show('workout-history');return true}
  if(p==='workout-discard-confirm'){show('workout');return true}
  return false;
 };
 return api;
}
