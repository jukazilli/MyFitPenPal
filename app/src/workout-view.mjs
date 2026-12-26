import {saveWorkoutHistory} from './workout-records.mjs';
import {removeById} from './personal-records.mjs';
import {format} from './model.mjs';
import * as T from './training.mjs';

export function workoutUI({S,today,root,render,esc,ic,btn,back,title,meta,row,field,form,section,empty,show,go,toast,commitPatch}){
 const api={},draft=()=>S.workoutDraft,personal=()=>S.trainingRoutines,groups=()=>[...T.suggestions,...personal()];
 let tab='suggest',gid=null,tid=null,editor=null,editorReturn='workout-group',dialog=null,summaryName='',historyId=null,historyEdit=null;
 const grp=()=>groups().find(g=>g.id===gid),training=()=>grp()?.trainings.find(t=>t.id===tid),own=()=>personal().some(g=>g.id===gid);
 const current=()=>S.workouts.find(x=>x.id===historyId),source=()=>personal().find(g=>g.id===draft()?.routineId)?.trainings.find(t=>t.id===draft()?.trainingId);
 const model=()=>S.page==='workout-editor'?editor:draft(),live=()=>S.page==='workout';
 const fmt=n=>{n=Math.max(0,Math.floor(n||0));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')};
 const elapsed=()=>draft()?.startedAt?Math.max(0,Math.floor((Date.now()-Date.parse(draft().startedAt))/1000)):null;
 const days=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
 const save=d=>commitPatch({workoutDraft:d});
 const open=p=>{dialog=null;show(p)},home=()=>{dialog=null;go('exercise')};
 const error=message=>{const el=root.querySelector('.workout-dialog[open] .workout-error');if(el){el.hidden=false;el.textContent=message}else toast(message)};
 const refresh=()=>render(),sheet=(kind,id='',extra='')=>{dialog={kind,id,extra,page:S.page};refresh()};
 const close=()=>{dialog=null;refresh()};
 const act=(a,label,v='',cls='secondary')=>btn('workout-'+a,label,v,cls);
 const labelBtn=(a,label,v='',cls='action-text')=>act(a,esc(label),v,cls);
 const menu=(a,v,label)=>'<button type="button" class="workout-menu" data-action="workout-'+a+'" data-value="'+esc(v)+'" aria-label="'+esc(label)+'">···</button>';
 const pending=()=>draft()?'<div class="hero-dose"><div class="inline-row"><div><h2>Treino em andamento</h2>'+meta(draft().name)+'</div><strong data-workout-clock>'+ (elapsed()===null?'—':fmt(elapsed()))+'</strong></div>'+act('resume','Retomar treino','','primary')+'</div>':'';
 const photo=g=>'<button class="exercise-card '+(g.image?'photo-card':'dark')+'" data-action="workout-group" data-value="'+esc(g.id)+'">'+(g.image?'<img src="/editorial/'+esc(g.image)+'.webp" alt="">':'<span class="workout-art">'+ic('activity')+'</span>')+'<div class="text-group">'+meta(g.trainings.length+' treino(s)')+'<strong>'+esc(g.name)+'</strong>'+meta(g.desc)+'</div><span class="workout-arrow">'+ic('chevron-right')+'</span></button>';
 const info='<p class="smallprint">Estrutura demonstrativa, em curadoria. Use apenas exercícios que você conhece ou recebeu orientação para realizar. Sem prescrição automática de carga ou repetições.</p>';
 const homeContent=()=>title('Exercícios','',act('history-list',ic('calendar-days')+' Histórico','','action-text'))+pending()+'<div class="tabs" role="tablist">'+[['suggest','Sugestões'],['own','Monte o seu']].map(([v,n])=>'<button type="button" role="tab" aria-selected="'+(tab===v)+'" data-action="workout-tab" data-value="'+v+'">'+n+'</button>').join('')+'</div>'+(tab==='suggest'?T.suggestions.map(photo).join('')+info:act('new-group',ic('plus')+' Nova rotina','','primary')+(personal().map(g=>row('dumbbell',g.name,g.trainings.length+' treino(s)','workout-group',g.id)).join('')||empty('Suas rotinas aparecem aqui. Crie uma ou copie uma sugestão.'))+act('free','Iniciar treino livre'));
 api.home=()=>homeContent()+modal();
 const editRows=(e,isLive)=>isLive?T.rowsFor(draft(),e.id):e.sets;
 const progress=()=>{const st=T.sessionStats(draft());return '<div class="inline-row">'+meta(st.done+' de '+st.total+' séries confirmadas')+'<strong data-workout-progress>'+Math.round(st.total?st.done/st.total*100:0)+'%</strong></div><div class="workout-progress"><span style="width:'+(st.total?st.done/st.total*100:0)+'%"></span></div>'};
 const input=(r,e,i,key,isLive)=>'<input inputmode="'+(key==='load'?'decimal':'numeric')+'" aria-label="'+(key==='load'?'Carga':'Repetições')+' da série '+(i+1)+'" data-workout-field="'+key+'" data-workout-set="'+esc(r.id)+'" data-workout-ex="'+esc(e.id)+'" value="'+esc(r[key])+'" placeholder="'+esc(isLive?(key==='load'?r.previousLoad||r.targetLoad:r.previousReps||r.targetReps)||'—':'—')+'">';
 const exerciseCard=(e,isLive)=>'<div class="mfp-card workout-ex-card"><div class="inline-row"><div class="text-group workout-text"><h2>'+esc(e.name)+'</h2>'+meta(e.type==='kg'?'Carga e repetições':'Repetições')+'</div>'+labelBtn('gif','Ver',e.id)+menu('exercise-menu',e.id,'Opções de '+e.name)+'</div><div class="series-row workout-series '+(e.type==='bw'?'bodyweight':'')+' workout-labels"><span>Descanso</span>'+(e.type==='kg'?'<span>kg</span>':'')+'<span>Reps</span><span>'+(isLive?'✓':'')+'</span></div>'+editRows(e,isLive).map((r,i)=>'<div class="series-row workout-series '+(e.type==='bw'?'bodyweight ':'')+(r.done?'confirmed':'')+'" data-workout-row="'+esc(r.id)+'">'+act('rest',fmt(r.rest),r.id,'workout-rest')+(e.type==='kg'?input(r,e,i,'load',isLive):'')+input(r,e,i,'reps',isLive)+(isLive?'<button type="button" data-action="workout-check" data-value="'+esc(r.id)+'" aria-label="Concluir série '+(i+1)+'" aria-pressed="'+!!r.done+'">'+ic('check')+'</button>':'<button type="button" data-action="workout-remove-set" data-value="'+esc(r.id)+'" aria-label="Remover série '+(i+1)+'">'+ic('trash-2')+'</button>')+'</div>').join('')+act('add-set',ic('plus')+' Adicionar série',e.id)+'</div>';
 const stat=(label,val)=>'<div><span class="meta">'+label+'</span><strong>'+esc(val)+'</strong></div>';
 const historyStats=x=>{const volume=x.series.reduce((n,r)=>n+(r.type==='bw'?0:Number(r.load||0)*Number(r.reps)),0);return '<div class="workout-stats">'+stat('Duração',x.duration==null?'—':fmt(x.duration))+stat('Séries',x.series.length)+stat('Volume',format(volume)+' kg')+'</div>'};
 const dayStrip=t=>'<div class="workout-days">'+days.map((d,i)=>'<button type="button" data-action="workout-day" data-value="'+i+'" aria-pressed="'+t.days.includes(i)+'">'+d+'</button>').join('')+'</div>';
 function modal(){
 if(!dialog||dialog.page!==S.page)return '';
 const {kind,id,extra}=dialog,m=model(),e=m?.exercises?.find(e=>e.id===id),r=live()?draft()?.series.find(s=>s.id===id):editor?.exercises.flatMap(e=>e.sets).find(s=>s.id===id);
 let heading='',body='';
 if(kind==='gif'){const ex=e||training()?.exercises.find(e=>e.id===id);heading=ex?.name||'Execução';body='<div class="workout-gif">'+(ex?.gif?'<img src="'+esc(ex.gif)+'" alt="Demonstração de '+esc(ex.name)+'">':ic('play')+'<strong>GIF de execução</strong>'+meta('Demonstração em curadoria'))+'</div>'+act('close','Fechar');}
 if(kind==='name-group'){heading=id?'Editar rotina':'Nova rotina';body=form('workout-group-name',field('Nome da rotina','name','text',id?grp().name:''),'Salvar');}
 if(kind==='group-menu'){heading='Rotina';body=act('rename-group','Editar nome')+act('delete-group-ask','Excluir rotina','','danger');}
 if(kind==='training-menu'){heading='Treino';body=act('edit-training','Editar treino')+act('delete-training-ask','Excluir treino','','danger');}
 if(kind==='delete-group'||kind==='delete-training'){heading=kind==='delete-group'?'Excluir rotina?':'Excluir treino?';body='<p>O histórico das sessões concluídas será preservado.</p>'+act(kind,'Excluir','','danger')+act('close','Cancelar');}
 if(kind==='rest'){heading='Descanso da série';body=form('workout-rest-save',field('Segundos','seconds','number',r?.rest??0),'Salvar descanso')+(live()&&draft()?.restOwner===id?act('skip-rest','Pular descanso'):'');}
 if(kind==='exercise-menu'){heading=e?.name||'Exercício';body=act('rename-ex','Editar nome',id)+act('move-ex','Mover para cima',id+'|-1')+act('move-ex','Mover para baixo',id+'|1')+act('replace-ex','Substituir exercício',id)+(live()?act('remove-set-list','Remover série',id):'')+act('remove-ex-ask','Remover exercício',id,'danger');}
 if(kind==='rename-ex'){heading='Editar exercício';body=form('workout-ex-name',field('Nome','name','text',e?.name||''),'Salvar');}
 if(kind==='catalog'||kind==='replace-ex'){heading=kind==='catalog'?'Adicionar exercício':'Substituir exercício';body=T.exerciseCatalog.map(x=>row('dumbbell',x.name,x.type==='kg'?'Carga e repetições':'Repetições','workout-pick',x.id)).join('');}
 if(kind==='remove-set-list'){heading='Remover série';body=editRows(e,true).map((r,i)=>act('remove-set','Série '+(i+1)+(r.done?' · confirmada':''),r.id)).join('');}
 if(kind==='remove-set-confirm'||kind==='remove-ex-confirm'||kind==='replace-confirm'){heading='Remover registros desta sessão?';body='<p>As séries confirmadas afetadas serão descartadas.</p>'+act('confirm-removal','Confirmar remoção','','danger')+act('close','Cancelar');}
 if(kind==='actions'){heading='Ações do treino';body=act('minimize','Voltar · manter sessão')+act('finish','Finalizar treino','','primary')+act('discard-ask','Cancelar treino','','danger');}
 if(kind==='discard'){heading='Cancelar treino?';body='<p>Os registros em andamento serão descartados. Sessões já salvas serão preservadas.</p>'+act('discard','Descartar sessão','','danger')+act('close','Continuar treino');}
 return '<dialog class="workout-dialog" aria-label="'+esc(heading)+'"><div class="workout-sheet"><div class="inline-row"><h2>'+esc(heading)+'</h2><button type="button" class="workout-menu" data-action="workout-close" aria-label="Fechar">×</button></div>'+body+'<p role="alert" class="workout-error" hidden></p></div></dialog>';
 }
 function detail(p){const g=grp(),t=training(),d=draft();
 if(p==='workout-group')return !g?back('Exercícios')+title('Rotina indisponível'):back('Exercícios')+title(g.name,'',own()?menu('group-menu',g.id,'Opções da rotina'):'')+(!own()?'<div class="exercise-card photo-card workout-hero '+(!g.image?'dark':'')+'">'+(g.image?'<img src="/editorial/'+esc(g.image)+'.webp" alt="">':'')+'<div class="text-group"><strong>'+esc(g.name)+'</strong>'+meta(g.desc)+'</div></div>':'')+section('Treinos da rotina')+(g.trainings.map(w=>row('clipboard-list',w.name,w.exercises.length+' exercício(s)'+(w.days.length?' · '+w.days.map(i=>days[i]).join(', '):'')+(w.time?' · '+w.time:''),'workout-training',w.id)).join('')||empty('Adicione o primeiro treino.'))+(own()?act('new-training',ic('plus')+' Adicionar treino'):act('copy-group','Adicionar às minhas rotinas'));
 if(p==='workout-training')return !t?back('Rotina')+title('Treino indisponível'):back(g.name)+title(t.name,'',own()?menu('training-menu',t.id,'Opções do treino'):'')+'<div class="mfp-card"><div class="inline-row"><div><h2>'+t.exercises.length+' exercícios</h2>'+meta(t.exercises.reduce((n,e)=>n+e.sets.length,0)+' séries planejadas')+'</div></div>'+(d?act('resume','Retomar treino · '+esc(d.name),'','primary'):act('start','Iniciar treino','','primary'))+'</div>'+t.exercises.map(e=>'<div class="list-row"><span class="tile-icon">'+ic('dumbbell')+'</span><span class="text-group workout-text"><strong>'+esc(e.name)+'</strong>'+meta(e.sets.length+' série(s)')+'</span>'+labelBtn('gif','Ver',e.id)+'</div>').join('')+(own()?act('edit-training','Editar treino'):'')+info;
 if(p==='workout-editor')return back('Treinos')+title(editorReturn==='workout-training'?'Editar treino':'Novo treino')+'<div class="mfp-card fields"><label class="field">Nome do treino<input data-workout-editor="name" value="'+esc(editor.name)+'"></label>'+meta('Dias da semana (opcional)')+dayStrip(editor)+'<label class="field">Horário (opcional)<input type="time" data-workout-editor="time" value="'+esc(editor.time)+'"></label></div>'+editor.exercises.map(e=>exerciseCard(e,false)).join('')+act('catalog',ic('plus')+' Adicionar exercício')+act('save-training','Salvar treino','','primary');
 if(p==='workout')return !d?back('Exercícios')+title('Sessão indisponível'):back('Exercícios')+title(d.name,'', '<strong class="date-chip" data-workout-clock>'+(elapsed()===null?'—':fmt(elapsed()))+'</strong>')+'<div data-workout-progress-box>'+progress()+'</div><div class="workout-active-rest" '+(!d.restUntil||d.restUntil<=Date.now()?'hidden':'')+'><div><span>Descanso</span><strong data-workout-rest-clock>'+fmt(Math.ceil((d.restUntil-Date.now())/1000))+'</strong></div>'+act('skip-rest','Pular','','secondary')+'</div>'+d.exercises.map(e=>exerciseCard(e,true)).join('')+act('catalog',ic('plus')+' Adicionar exercício')+'<div class="workout-action-bar">'+act('actions','Ações','','primary')+'</div>';
 if(p==='workout-summary'){if(!d)return back('Exercícios')+title('Sessão indisponível');const st=T.sessionStats(d),src=source();return back('Execução')+title('Finalizar treino')+form('workout-finalize',field('Nome da sessão','name','text',summaryName||d.name)+'<div class="workout-stats">'+stat('Duração',elapsed()===null?'—':fmt(elapsed()))+stat('Séries',st.done+'/'+st.total)+stat('Volume',format(st.volume)+' kg')+'</div>'+(src&&T.hasStructureChanges(d,src)?'<label class="workout-switch"><input type="checkbox" name="apply"> Aplicar alterações de estrutura ao treino original</label>':'')+meta('A sessão salva permanece independente da rotina.'),'Salvar sessão');}
 if(p==='workout-history-list'){const sorted=[...S.workouts].sort((a,b)=>(b.finishedAt||b.date).localeCompare(a.finishedAt||a.date));let month='';return back('Exercícios')+title('Histórico')+(sorted.map(x=>{const m=x.date.slice(0,7),head=m!==month?section(new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric'}).format(new Date(m+'-01T12:00:00'))):'';month=m;return head+row('dumbbell',x.name,x.date.split('-').reverse().join('/')+' · '+x.series.length+' série(s)'+(x.duration!=null?' · '+fmt(x.duration):''),'workout-history',x.id)}).join('')||empty('Nenhuma sessão registrada.'));}
 if(p==='workout-history'){const x=current();if(!x)return back('Histórico')+title('Sessão indisponível');const grouped=new Map();for(const s of x.series){const k=s.exerciseId||s.exercise;if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(s)}return back('Histórico')+title(x.name,x.date.split('-').reverse().join('/'))+'<div class="mfp-card">'+historyStats(x)+'</div>'+[...grouped.values()].map(list=>'<div class="mfp-card"><h2>'+esc(list[0].exercise)+'</h2>'+list.map((r,i)=>'<p class="meta">Série '+(i+1)+' · '+esc(r.load!==''&&r.load!=null?r.load+' kg · ':'')+esc(r.reps)+' repetições</p>').join('')+'</div>').join('')+act('history-edit','Editar sessão','','primary')+act('history-delete-ask','Excluir sessão');}
 if(p==='workout-history-edit'){const d=historyEdit;return back('Sessão')+title('Editar sessão',d.name)+form('workout-history-save',field('Data','date','date',d.date)+section('Séries registradas',act('history-add','Adicionar série','','action-text'))+d.series.map((x,i)=>'<div class="recipe-ingredient"><div class="section-head"><strong>Série '+(i+1)+'</strong>'+act('history-remove',ic('trash-2'),x.id,'trash')+'</div>'+field('Exercício realizado','exercise-'+x.id,'text',x.exercise)+'<div class="routine-date-grid"><label class="field">Carga (kg, opcional)<input inputmode="decimal" name="load-'+esc(x.id)+'" value="'+esc(x.load)+'"></label>'+field('Repetições','reps-'+x.id,'number',x.reps)+'</div></div>').join(''),'Salvar alterações');}
 if(p==='workout-history-delete')return back('Sessão')+title('Excluir sessão',current()?.name||'')+'<div class="mfp-card">'+meta('As séries desta sessão serão excluídas do histórico.')+act('history-delete','Excluir','','danger')+act('back-history','Cancelar')+'</div>';
 return null;
 }
 api.detail=p=>{const html=detail(p);return html===null?null:html+modal()};
 api.mount=()=>{const el=root.querySelector('.workout-dialog');if(el&&!el.open){el.showModal();el.addEventListener('cancel',ev=>{ev.preventDefault();close()})}if(dialog&&(dialog.page!==S.page||S.tab!=='exercise'))dialog=null};
 api.tick=()=>{if(S.tab!=='exercise'||!draft())return;root.querySelectorAll('[data-workout-clock]').forEach(el=>el.textContent=elapsed()===null?'—':fmt(elapsed()));const c=root.querySelector('[data-workout-rest-clock]');if(c){const n=Math.max(0,Math.ceil((draft().restUntil-Date.now())/1000));c.textContent=fmt(n);c.closest('.workout-active-rest').hidden=!n;}};
 const editSet=(id,fn)=>{const e=editor.exercises.find(e=>e.sets.some(s=>s.id===id));if(!e)throw Error('Série indisponível.');e.sets=e.sets.map(s=>s.id===id?fn(s):s)};
 function updateModel(next){if(live()){if(save(next)){dialog=null;refresh()}}else{editor=next;dialog=null;refresh()}}
 function start(t,g){if(draft()){open('workout');return}if(save(T.beginSession(t,g,S.workouts)))open('workout')}
 function removeSet(id){if(live()){const r=draft().series.find(s=>s.id===id);if(r?.done){sheet('remove-set-confirm',id);return}updateModel(T.removeSessionSet(draft(),id))}else{const e=editor.exercises.find(e=>e.sets.some(s=>s.id===id));if(e.sets.length<=1)throw Error('Mantenha pelo menos uma série.');e.sets=e.sets.filter(s=>s.id!==id);close()}}
 function removeEx(id){if(live()){if(T.rowsFor(draft(),id).some(s=>s.done)){sheet('remove-ex-confirm',id);return}updateModel(T.removeSessionExercise(draft(),id))}else updateModel({...editor,exercises:editor.exercises.filter(e=>e.id!==id)})}
 function pick(cid,replaceId){if(live()){if(replaceId&&T.rowsFor(draft(),replaceId).some(s=>s.done)){sheet('replace-confirm',replaceId,cid);return}updateModel(replaceId?T.replaceExercise(draft(),replaceId,cid):T.addSessionExercise(draft(),cid))}else{if(!replaceId&&editor.exercises.length>=40)throw Error('Limite de 40 exercícios.');const e=T.newExercise(cid);updateModel({...editor,exercises:replaceId?editor.exercises.map(x=>x.id===replaceId?e:x):[...editor.exercises,e]})}}
 api.action=(a,v)=>{
 if(a==='nav'&&S.page==='workout-editor'){if(!confirm('Sair sem salvar as alterações?'))return true;editor=null;dialog=null;return false}if(!a.startsWith('workout-'))return false;const k=a.slice(8);try{
 switch(k){
 case 'tab':tab=v;home();break;
 case 'group':gid=v;tid=null;open('workout-group');break;
 case 'training':tid=v;open('workout-training');break;
 case 'new-group':sheet('name-group');break;
 case 'rename-group':sheet('name-group',gid);break;
 case 'group-menu':case 'training-menu':case 'gif':case 'exercise-menu':case 'rest':sheet(k,v);break;
 case 'copy-group':{const g=T.copyRoutine(grp());if(commitPatch({trainingRoutines:[...personal(),g]})){gid=g.id;tab='own';open('workout-group')}break}
 case 'delete-group-ask':sheet('delete-group');break;
 case 'delete-group':if(commitPatch({trainingRoutines:personal().filter(g=>g.id!==gid)}))home();break;
 case 'delete-training-ask':sheet('delete-training');break;
 case 'delete-training':if(commitPatch({trainingRoutines:personal().map(g=>g.id===gid?{...g,trainings:g.trainings.filter(t=>t.id!==tid)}:g)}))open('workout-group');break;
 case 'new-training':editor=T.newTraining();editorReturn='workout-group';open('workout-editor');break;
 case 'edit-training':editor=structuredClone(training());editorReturn='workout-training';open('workout-editor');break;
 case 'save-training':if(commitPatch({trainingRoutines:T.saveTraining(personal(),gid,editor)})){tid=editor.id;editor=null;open('workout-training');toast('Treino salvo.')}break;
 case 'day':{const n=+v;editor.days=editor.days.includes(n)?editor.days.filter(d=>d!==n):[...editor.days,n];refresh();break}
 case 'start':start(training(),gid);break;
 case 'free':start({...T.newTraining(),name:'Treino livre'},null);break;
 case 'resume':if(draft())open('workout');else home();break;
 case 'minimize':home();break;
 case 'catalog':sheet('catalog');break;
 case 'close':close();break;
 case 'rename-ex':sheet('rename-ex',v);break;
 case 'replace-ex':sheet('replace-ex',v);break;
 case 'pick':pick(v,dialog?.kind==='replace-ex'?dialog.id:null);break;
 case 'move-ex':{const [id,delta]=v.split('|');updateModel(T.moveExercise(model(),id,+delta));break}
 case 'remove-ex-ask':removeEx(v);break;
 case 'remove-set-list':sheet('remove-set-list',v);break;
 case 'remove-set':removeSet(v);break;
 case 'confirm-removal':{const {kind,id,extra}=dialog;updateModel(kind==='remove-set-confirm'?T.removeSessionSet(draft(),id):kind==='replace-confirm'?T.replaceExercise(draft(),id,extra):T.removeSessionExercise(draft(),id));break}
 case 'add-set':if(live())updateModel(T.addSessionSet(draft(),v));else{const e=editor.exercises.find(x=>x.id===v);if(e.sets.length>=40)throw Error('Limite de 40 séries.');const prior=e.sets.at(-1);e.sets.push({...prior,id:crypto.randomUUID()});refresh()}break;
 case 'check':updateModel(T.confirmSessionSet(draft(),v));break;
 case 'skip-rest':updateModel(T.skipRest(draft()));break;
 case 'actions':sheet('actions');break;
 case 'finish':if(!T.sessionStats(draft()).done)throw Error('Conclua pelo menos uma série realizada antes de finalizar.');summaryName=draft().name;open('workout-summary');break;
 case 'discard-ask':sheet('discard');break;
 case 'discard':if(save(null)){home();toast('Sessão descartada.')}break;
 case 'history-list':open('workout-history-list');break;
 case 'history':historyId=v;open('workout-history');break;
 case 'back-history':open('workout-history');break;
 case 'history-edit':historyEdit=structuredClone(current());historyEdit.series=historyEdit.series.map(x=>({...x,id:x.id||crypto.randomUUID(),load:String(x.load??''),reps:String(x.reps??'')}));open('workout-history-edit');break;
 case 'history-add':historyEdit.series.push({id:crypto.randomUUID(),exercise:'',load:'',reps:''});refresh();break;
 case 'history-remove':historyEdit.series=historyEdit.series.filter(x=>x.id!==v);refresh();break;
 case 'history-delete-ask':open('workout-history-delete');break;
 case 'history-delete':if(commitPatch({workouts:removeById(S.workouts,historyId)})){open('workout-history-list');toast('Sessão excluída.')}break;
 }
 }catch(e){error(e.message)}return true};
 api.input=el=>{
 const key=el.dataset.workoutEditor;if(key&&editor){editor[key]=el.value;return true}
 const id=el.dataset.workoutSet,k=el.dataset.workoutField;if(id){try{if(live()){const prev=draft().series.find(s=>s.id===id),next=T.updateSessionSet(draft(),id,k,el.value);if(save(next)){const r=next.series.find(s=>s.id===id),line=el.closest('.series-row');line.classList.toggle('confirmed',r.done);line.querySelector('[aria-pressed]').setAttribute('aria-pressed',String(r.done));const p=root.querySelector('[data-workout-progress-box]');if(p)p.innerHTML=progress();api.tick()}else el.value=prev[k]}else editSet(id,s=>({...s,[k]:el.value.slice(0,20)}))}catch(e){error(e.message)}return true}
 if(el.form?.dataset.form==='workout-finalize'){if(el.name==='name')summaryName=el.value;return true}
 if(el.form?.dataset.form!=='workout-history-save')return false;
 if(el.name==='date')historyEdit.date=el.value;else{const [key,...parts]=el.name.split('-'),x=historyEdit.series.find(s=>s.id===parts.join('-'));if(x&&['exercise','load','reps'].includes(key))x[key]=el.value}return true;
 };
 api.submit=(kind,F)=>{if(!kind.startsWith('workout-'))return false;try{
 if(kind==='workout-group-name'){
 const name=String(F.name||'').trim().slice(0,160);if(!name)throw Error('Informe um nome.');const g=dialog.id?{...grp(),name}:T.newRoutine(name);const list=dialog.id?personal().map(x=>x.id===g.id?g:x):[...personal(),g];if(commitPatch({trainingRoutines:list})){gid=g.id;tab='own';open('workout-group')}
 }else if(kind==='workout-rest-save'){const id=dialog.id,n=Number(F.seconds);if(!String(F.seconds).trim()||!Number.isInteger(n)||n<0||n>3600)throw Error('Informe de 0 a 3600 segundos.');if(live())updateModel(T.setRest(draft(),id,n));else{editSet(id,s=>({...s,rest:n}));close()}}
 else if(kind==='workout-ex-name'){const name=String(F.name||'').trim().slice(0,160);if(!name)throw Error('Informe um nome.');updateModel({...model(),exercises:model().exercises.map(e=>e.id===dialog.id?{...e,name}:e)})}
 else if(kind==='workout-finalize'){const d=draft(),x=T.sessionRecord(d,F.name,new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10));const patch={workouts:[...S.workouts,x],workoutDraft:null};if(d.series.some(s=>!s.done&&(s.load||s.reps))&&!confirm('Existem séries preenchidas não confirmadas. Salvar apenas as séries confirmadas?'))return true;if(F.apply==='on')patch.trainingRoutines=T.applyStructure(personal(),d);if(commitPatch(patch)){historyId=x.id;open('workout-history');toast('Sessão salva.')}}
 else if(kind==='workout-history-save'){const d=historyEdit,list=d.series.map(x=>({...x,exercise:F['exercise-'+x.id],load:F['load-'+x.id],reps:F['reps-'+x.id]}));if(commitPatch({workouts:saveWorkoutHistory(S.workouts,d.id,F,list,today)})){open('workout-history');toast('Sessão atualizada.')}}
 }catch(e){error(e.message)}return true};
 api.back=p=>{if(p==='workout-group'||p==='workout'||p==='workout-history-list'){home();return true}if(p==='workout-training'){open('workout-group');return true}if(p==='workout-editor'){if(!confirm('Sair sem salvar as alterações?'))return true;editor=null;open(editorReturn);return true}if(p==='workout-summary'){open('workout');return true}if(p==='workout-history'){open('workout-history-list');return true}if(p==='workout-history-edit'||p==='workout-history-delete'){open('workout-history');return true}return false};
 return api;
}
