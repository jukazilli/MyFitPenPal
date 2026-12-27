import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-700.css';
import './style.css';
import {ic} from './icons.mjs';
import {brDateField,wireBrDateInputs} from './br-date-input.mjs';
import {planUI,toggleField,weekField,setDisclosure,selectedDays} from './plan-view.mjs';
import {registerMeal,mealEffective,identity,restoreMealOccurrence} from './meal-repeat.mjs';
import {measurementsUI} from './measurement-view.mjs';
import {routineUI} from './routine-view.mjs';
import {migrateRoutine,upcomingReminders} from './routine-records.mjs';
import {notificationController,notificationStorageKey} from './routine-notifications.mjs';
import {recipeUI} from './recipe-views.mjs';
import {migrateTrainingDraft} from './training.mjs';
import {workoutUI} from './workout-view.mjs';
import {migratePersonal,savePersonal,removeById,sortedPersonal,personalKeys,symptomNames,severityNames} from './personal-records.mjs';
import {foods,searchFoods,getFood,calculate,totals,makeRecipe,format,positive,loadState,saveState,storageKey,persisted,sanitizePersistedState} from './model.mjs';
import {createCloudSync} from './cloud-sync.mjs';

(()=>{
const root=document.getElementById('mfp-motion');
if(!root)return;
const main=root.querySelector('.mfp-main'),nav=root.querySelector('.mfp-nav'),toastEl=root.querySelector('.mfp-toast');
const icons={home:'house',diet:'utensils',exercise:'dumbbell',recipes:'book-open',settings:'settings'};
const tabs=[['home','Home'],['diet','Alimentação'],['exercise','Exercícios'],['recipes','Receitas'],['settings','Config.']];
const meals=['Café da manhã','Lanche da manhã','Almoço','Café da tarde','Lanche da tarde','Jantar','Ceia'];
const contexts=[
 {title:'Dias com enjoo',icon:'coffee',desc:'Preparos leves e de odor suave',tips:['Prefira porções menores divididas ao longo do dia em vez de grandes refeições.','Alimentos em temperatura morna ou fria costumam ter aroma mais suave.','Evite frituras e temperos muito fortes quando o estômago estiver sensível.','Mantenha pequenos goles de água ao longo do dia, longe das grandes refeições.'],items:['Iogurte natural desnatado com mamão','Torrada ou pão francês leve com queijo minas frescal','Caldo caseiro de legumes com frango desfiado']},
 {title:'Pouco apetite',icon:'apple',desc:'Priorize qualidade em volume menor',tips:['Comece a refeição pela fonte de proteína antes de completar com carboidratos.','Use receitas práticas de porção compacta para manter regularidade alimentar.','Registre o que realmente conseguiu consumir para acompanhar sua semana com honestidade.'],items:['Crepioca de ovo com queijo minas frescal','Panqueca rápida de banana, ovo e aveia','Frango desfiado com arroz e legumes cozidos']},
 {title:'Conforto intestinal',icon:'heart-pulse',desc:'Fibras graduais e boa hidratação',tips:['Aumente fontes de fibra aos poucos e sempre acompanhadas de ingestão regular de água.','Observe no diário de sintomas quais alimentos trazem mais conforto para você.','Inclua movimento leve diário, como caminhada, para apoiar a rotina intestinal.'],items:['Mamão com aveia em flocos','Feijão, arroz e folhas verdes cozidas ou cruas','Água distribuída em lembretes ao longo do dia']},
 {title:'Alimentação equilibrada',icon:'salad',desc:'Comida brasileira simples no dia a dia',tips:['Baseie o prato em comida cotidiana: proteína, arroz/feijão ou raiz, legumes e frutas.','Separe o que planejou daquilo que realmente consumiu para evitar confusão na semana.','Mantenha de 2 a 3 opções fáceis em casa para dias de agenda corrida.'],items:['Café da manhã com ovos ou iogurte e fruta','Almoço com frango ou peixe, arroz, feijão e salada','Lanche prático com fruta e oleaginosas']},
 {title:'Saúde muscular',icon:'dumbbell',desc:'Rotina de força aliada à alimentação',tips:['Combine fontes de proteína nas principais refeições com treinos de força regulares.','Use a aba Exercícios para registrar séries, cargas e evolução semana a semana.','Priorize descanso e sono consistente para sustentar disposição e recuperação.'],items:['Ovos mexidos, cuscuz ou tapioca com recheio proteico','Carne magra, frango ou peixe no almoço e jantar','Treino de força 2 a 4 vezes por semana']},
 {title:'Bebidas e hidratação',icon:'droplets',desc:'Água e escolhas práticas',tips:['Mantenha uma garrafa à vista para facilitar o consumo constante sem precisar lembrar toda hora.','Use lembretes discretos apenas nos horários em que costuma esquecer de beber água.','Modere bebidas muito açucaradas quando o objetivo for organização alimentar.'],items:['Água natural ou com rodela de limão','Chás suaves sem açúcar conforme preferência','Leite ou iogurte para complementar lanches']}
];
const careGuides={
 'Pele e bem-estar':{
  subtitle:'Cuidados simples de rotina diária',
  points:[
   'Hidratação regular ao longo do dia e uso diário de protetor solar ajudam a cuidar da barreira da pele.',
   'Dormir com regularidade e evitar restrições alimentares extremas favorece disposição e aspecto saudável.',
   'Alterações persistentes na pele, queda capilar acentuada ou desconfortos novos devem ser avaliados por médico ou dermatologista.'
  ]
 },
 'Saúde muscular':{
  subtitle:'Força, constância e preservação de autonomia',
  points:[
   'Movimentos de resistência (em casa ou na academia) ajudam a preservar força, postura e mobilidade durante mudanças de peso.',
   'Comece com cargas confortáveis, priorize boa execução e registre sua evolução diretamente na aba Exercícios.',
   'Combine o treino com ingestão regular de proteínas nas refeições conforme orientação do seu profissional de saúde.'
  ]
 }
};
const recipeData=[];
const foodData=foods;
const day0=new Date();const localDate=d=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
const today=localDate(day0);
const S={tab:'home',page:null,dietTab:'Dieta',recipeTab:'Receitas',date:today,meal:0,selected:new Set(),search:'',context:0,chosenContexts:new Set(),source:'recipes',quickMeal:false,plan:0,exercise:0,dose:[],applicationSchedules:[],supplements:[],reminders:[],appointments:[],measurements:[],bodyMeasurements:[],mealPlanVersions:[],mealRepeatVersions:[],mealPlanExceptions:[],symptoms:[],notes:[],planned:[],consumed:[],custom:[],preferences:{},workouts:[],trainingRoutines:[],workoutDraft:null,returnPage:null};
Object.assign(S,loadState(localStorage));
const stateJSON=()=>JSON.stringify(Object.fromEntries(persisted.map(k=>[k,S[k]])));
let baseline=stateJSON(), storedBaseline=localStorage.getItem(storageKey);
Object.assign(S,migrateRoutine(S),migratePersonal(S),{workoutDraft:migrateTrainingDraft(S.workoutDraft)});
let cloudSnap={ready:false,authenticated:false,syncEnabled:false,account:null,state:'local',revision:0,updatedAt:null,serverConflict:null,errorMessage:null};
function applyCloudState(clean){
 Object.assign(S,sanitizePersistedState(clean));
 Object.assign(S,migrateRoutine(S),migratePersonal(S),{workoutDraft:migrateTrainingDraft(S.workoutDraft)});
 saveState(localStorage,S);baseline=stateJSON();storedBaseline=localStorage.getItem(storageKey);
 render();
}
function clearLocalPersisted(){
 const cleared=Object.fromEntries(persisted.map(k=>[k,k==='preferences'?{applicationsEnabled:true}:k==='workoutDraft'?null:[]]));
 Object.assign(S,cleared);
 saveState(localStorage,S);baseline=stateJSON();storedBaseline=localStorage.getItem(storageKey);
 try{localStorage.removeItem(notificationStorageKey)}catch{}
 resetSelection();
 render();
}
function formatSyncLabel(snap){
 switch(snap.state){
  case 'loading':return 'Verificando nuvem...';
  case 'saving':return 'Salvando na nuvem...';
  case 'synced':return snap.updatedAt?'Sincronizado em '+new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).format(new Date(snap.updatedAt)):'Pronto para sincronizar';
  case 'offline':return 'Sem conexão · salvo neste aparelho';
  case 'conflict':return 'Conflito entre aparelhos';
  case 'migration_pending':return 'Registros locais aguardando decisão';
  case 'error':return snap.errorMessage||'Erro ao sincronizar';
  default:return 'Armazenamento local';
 }
}
function syncBanner(){
 if(cloudSnap.state==='migration_pending'){
  return '<div class="mfp-card cloud-banner" role="region" aria-label="Migração de registros"><strong>Registros encontrados neste aparelho</strong><p class="meta">Deseja enviar seus registros locais para a sua conta ou começar zerado?</p><div class="cloud-banner-actions">'+btn('cloud-migrate','Enviar para minha conta')+' '+btn('cloud-discard-local','Começar zerado','','secondary')+'</div></div>';
 }
 if(cloudSnap.state==='conflict'){
  return '<div class="mfp-card cloud-banner cloud-banner-warn" role="region" aria-label="Conflito de sincronização"><strong>Conflito entre aparelhos</strong><p class="meta">Existem alterações diferentes salvas na nuvem. Escolha qual versão manter.</p><div class="cloud-banner-actions">'+btn('cloud-use-remote','Usar versão da nuvem')+' '+btn('cloud-use-local','Manter este aparelho','','secondary')+'</div></div>';
 }
 if(cloudSnap.state==='error'&&cloudSnap.errorMessage){
  return '<div class="mfp-card cloud-banner cloud-banner-warn" role="alert"><strong>Atenção na sincronização</strong><p class="meta">'+esc(cloudSnap.errorMessage)+'</p></div>';
 }
 return '';
}
const cloud=createCloudSync({
 storage:localStorage,
 getState:()=>Object.fromEntries(persisted.map(k=>[k,S[k]])),
 applyState:applyCloudState,
 clearLocalState:clearLocalPersisted,
 onStatusChange:snap=>{
  const prev=cloudSnap.state;
  const prevAuth=cloudSnap.authenticated;
  cloudSnap=snap;
  const shouldRender=prevAuth!==snap.authenticated||['migration_pending','conflict'].includes(snap.state)||['migration_pending','conflict'].includes(prev)||(!S.page&&S.tab==='settings')||S.page==='privacy';
  if(shouldRender&&!main.querySelector('form[data-form] input:focus, form[data-form] textarea:focus'))render();
 },
 onToast:msg=>toast(msg),
});
function persist(){try{
 const next=stateJSON();if(next===baseline)return true;
 if(localStorage.getItem(storageKey)!==storedBaseline)throw Error('Há mudanças em outra aba.');
 saveState(localStorage,S);baseline=next;storedBaseline=localStorage.getItem(storageKey);
 cloud.notifyLocalMutation();
 return true;
}catch{toast('Não foi possível salvar. Se houver outra aba aberta, exporte os registros e recarregue.');return false;}}
function commitPatch(patch){const previous=Object.fromEntries(Object.keys(patch).map(k=>[k,S[k]]));Object.assign(S,patch);if(persist())return true;Object.assign(S,previous);return false;}
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const dateFormat=d=>d?new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'short'}).format(new Date(d+'T12:00:00')):'Não registrada';
const dateLabel=d=>d===today?'Hoje, '+dateFormat(d):dateFormat(d);
const btn=(action,label,value='',cls='primary')=>'<button type="button" '+(label.startsWith('<i')&&cls==='trash'?'aria-label="'+(action.includes('edit')?'Editar':'Remover')+'" ':'')+'class="'+cls+' cursor-interaction" data-action="'+action+'" data-value="'+esc(value)+'">'+label+'</button>';
const back=(name='Voltar')=>btn('back',ic('arrow-left')+esc(name),'','back');
const title=(a,b='',side='')=>'<div class="page-heading"><div><h1>'+esc(a)+'</h1>'+(b?'<p class="subheading">'+esc(b)+'</p>':'')+'</div>'+side+'</div>';
const meta=t=>'<span class="meta">'+esc(t)+'</span>';
const tile=(key,icon,label,value,sub,extra='')=>'<button class="bento-tile '+extra+' cursor-interaction" data-action="home-panel" data-value="'+key+'"><div class="tile-head"><span class="tile-icon">'+ic(icon)+'</span>'+ic('chevron-right')+'</div><div class="text-group"><span class="tile-label">'+esc(label)+'</span><strong class="tile-value">'+esc(value)+'</strong>'+meta(sub)+'</div></button>';
const wide=(key,icon,label,sub,extra='')=>'<button class="bento-tile tile-wide '+extra+' cursor-interaction" data-action="home-panel" data-value="'+key+'"><span class="tile-icon">'+ic(icon)+'</span><span class="text-group"><strong class="tile-label">'+esc(label)+'</strong>'+meta(sub)+'</span>'+ic('chevron-right')+'</button>';
const field=(label,name,type='text',val='',ph='')=>type==='date'?brDateField({label,name,value:val}):'<label class="field">'+esc(label)+'<input name="'+name+'" type="'+type+'" '+(type==='number'?'min="0.01" max="100000" step="any"':'')+' value="'+esc(val)+'" placeholder="'+esc(ph)+'" required></label>';
const opts=(arr,selected=0)=>arr.map((n,i)=>'<option value="'+i+'" '+(i===selected?'selected':'')+'>'+esc(n)+'</option>').join('');
const select=(label,name,arr,selected=0)=>'<label class="field">'+esc(label)+'<select name="'+name+'">'+opts(arr,selected)+'</select></label>';
const form=(kind,contents,button='Salvar')=>'<form class="mfp-card fields" data-form="'+kind+'">'+contents+'<button type="submit" class="primary">'+esc(button)+'</button></form>';
const section=(name,right='')=>'<div class="section-head"><h2>'+esc(name)+'</h2>'+right+'</div>';
const empty=t=>'<p class="empty">'+esc(t)+'</p>';
const row=(icon,label,sub,action,value='',end='')=>'<button class="list-row cursor-interaction" data-action="'+action+'" data-value="'+esc(value)+'"><span class="tile-icon">'+ic(icon)+'</span><span class="text-group"><strong>'+esc(label)+'</strong>'+meta(sub)+'</span>'+(end||'<span class="chev">'+ic('chevron-right')+'</span>')+'</button>';
function refreshIcons(){}
const preloadedEditorial=[];
['/editorial/breakfast.webp','/editorial/lunch.webp','/editorial/home-workout.webp','/editorial/gym.webp'].forEach(src=>{const img=new Image();img.decoding='sync';img.src=src;if(typeof img.decode==='function')img.decode().catch(()=>{});preloadedEditorial.push(img);});
let navMounted=false,lastRouteKey=null;
function syncNav(){
 if(!navMounted){
  nav.innerHTML=tabs.map(([key,label])=>'<button type="button" class="nav-button cursor-interaction" data-action="nav" data-value="'+key+'"><span class="nav-icon">'+ic(icons[key],19)+'</span>'+label+'</button>').join('');
  navMounted=true;
 }
 nav.querySelectorAll('.nav-button').forEach(b=>{
  if(b.dataset.value===S.tab)b.setAttribute('aria-current','page');
  else b.removeAttribute('aria-current');
 });
}
let toastTimer;function toast(t){toastEl.textContent=t;toastEl.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.hidden=true,2500);}
function go(tab,page=null){S.notificationReturn=false;S.noticeOrigin=null;S.tab=tab;S.page=page;render();window.scrollTo(0,0);}
function show(page){const changed=S.page!==page;S.page=page;render();if(changed)window.scrollTo(0,0);}
const planUIInstance=planUI({S,today,meals,esc,back,title,meta,field,form,empty,dateFormat,show,go,toast,persist,btn,select,commitPatch});
const notificationControl=notificationController({state:S,agenda:()=>routine.agenda(),commit:commitPatch,render,toast,btn,meta});
const routine=routineUI({S,esc,ic,btn,back,title,meta,field,form,section,empty,dateFormat,show,go,render,toast,persist,notificationControl});
function refreshBell(){const button=root.querySelector('.mfp-top [data-value=notifications]'),count=routine.agenda().due.length;if(button){button.querySelector('.notice-count').textContent=count>99?'99+':String(count);button.querySelector('.notice-count').hidden=!count;button.setAttribute('aria-label',count?'Notificações, '+count+' pendente(s)':'Notificações');}}
const recipeView=recipeUI({S,esc,ic,btn,back,title,meta,field,form,section,empty,show,go,toast,commitPatch,resetSelection});
const workoutView=workoutUI({S,today,root,render,esc,ic,btn,back,title,meta,row,field,form,section,empty,show,go,toast,commitPatch});
const bodyUI=measurementsUI({S,today,esc,ic,btn,back,title,meta,field,form,section,empty,show,toast,commitPatch});
function render(){
 bodyUI.dispose();
 syncNav();
 const routeKey=`${S.tab}:${S.page||''}:${S.tab==='diet'?S.dietTab:S.tab==='recipes'?S.recipeTab:''}`;
 const isRouteChange=routeKey!==lastRouteKey;
 lastRouteKey=routeKey;
 let html='';
 if(S.page)html=detail(S.page);
 else if(S.tab==='home')html=home();
 else if(S.tab==='diet')html=diet();
 else if(S.tab==='recipes')html=recipes();
 else if(S.tab==='exercise')html=workoutView.home();
 else html=settings();
 main.innerHTML='<section class="screen'+(isRouteChange?' screen--enter':'')+'">'+syncBanner()+html+'</section>';
 persist();
 bodyUI.mount();workoutView.mount();
 refreshBell();notificationControl.tick();
}
function home(){
 const sorted=a=>[...a].sort((x,y)=>((x.date||'')+(x.time||'')).localeCompare((y.date||'')+(y.time||'')));const measure=sorted(S.measurements.filter(x=>x.part==='Peso')).at(-1),pending=upcomingReminders(S),suppToday=S.supplements.filter(x=>x.date===today).length;
 let html=title('Minha rotina','', '<span class="date-chip">'+esc(dateLabel(today))+'</span>');
 html+=routine.homeHero();
 html+='<div class="home-food-grid"><button class="editorial-card food-editorial" data-action="go-suggestions"><img src="/editorial/breakfast.webp" alt="Tigela com aveia, frutas e castanhas" width="600" height="400" decoding="sync" fetchpriority="high"><span class="editorial-copy"><strong>O que preparar hoje?</strong><span>Explore sugestões '+ic('chevron-right')+'</span></span></button><button type="button" class="bento-tile quick-meal-card" data-action="quick-meal"><div class="tile-head"><span class="tile-icon">'+ic('utensils')+'</span>'+ic('plus')+'</div><strong class="tile-value">Registrar refeição</strong></button></div>';
 html+='<div class="bento">'+tile('appointments','calendar-days','Compromissos',sorted(S.appointments).find(x=>x.date>=today)?.name||'Sua agenda',sorted(S.appointments).find(x=>x.date>=today)?dateFormat(sorted(S.appointments).find(x=>x.date>=today).date):'Ver próximos')+tile('measurements','ruler','Medidas',measure?measure.value+' '+measure.unit:S.bodyMeasurements.length?S.bodyMeasurements.length+' registro(s)':'Sem registros','Registrar medidas')+tile('reminders','bell-ring','Lembretes',pending.length?pending.length+' pendente(s)':'Organizar','Gerenciar')+tile('supplements','pill','Suplementos',suppToday?suppToday+' hoje':'Registrar','Consumos e histórico')+wide('care','heart-pulse','Cuidados','Dicas e notas','blue-soft')+wide('symptoms','clipboard-list','Diário de sintomas',S.symptoms.length?S.symptoms.length+' registro(s)':'Registre como está se sentindo')+'</div>';
 html+=row('utensils','Alimentação de hoje',new Set(S.consumed.filter(x=>x.date===today).map(x=>x.meal)).size+' refeição(ões) registrada(s)','nav','diet');
 return html;
}
function tabbar(kind,labels,active){
 return '<div class="tabs" role="tablist" aria-label="'+(kind==='diet-tab'?'Alimentação':'Catálogo')+'">'+labels.map(x=>'<button role="tab" aria-selected="'+(active===x)+'" data-action="'+kind+'" data-value="'+esc(x)+'">'+esc(x)+'</button>').join('')+'</div>';
}
function diet(){
 let html=title('Alimentação')+tabbar('diet-tab',['Dieta','Sugestões'],S.dietTab);
 if(S.dietTab==='Sugestões'){
 html+='<div class="editorial-banner"><img src="/editorial/lunch.webp" alt="Tigela de salada" width="600" height="400" decoding="sync" fetchpriority="high"><div><h2>Alimentação no dia a dia</h2></div></div>'+section('Como você está hoje?')+'<div class="context-grid">'+contexts.map((c,i)=>'<button class="context cursor-interaction" data-action="context" data-value="'+i+'"><span class="tile-icon">'+ic(c.icon)+'</span><h3>'+esc(c.title)+'</h3>'+meta(c.desc)+'</button>').join('')+'</div><div class="detail-hint">Guias práticos de organização cotidiana. Para metas e condutas individuais, converse com seu nutricionista ou médico.</div>';
 return html;
 }
 const entries=S.consumed.filter(x=>x.date===S.date),planned=[...S.planned.filter(x=>x.date===S.date),...planUIInstance.forDate(S.date)];
 html+='<div class="date-line"><button type="button" class="secondary cursor-interaction" data-action="date" data-value="-1" aria-label="Dia anterior">'+ic('chevron-left')+'</button><strong>'+esc(dateLabel(S.date))+'</strong><button type="button" class="secondary cursor-interaction" data-action="date" data-value="1" aria-label="Próximo dia">'+ic('chevron-right')+'</button></div>';
 const n=totals(entries);
 html+='<div class="mfp-card"><div class="section-head"><h2>Resumo nutricional</h2><span class="tag">Consumido</span></div><span class="large-number">'+format(n.energy_kcal,0)+' kcal</span><span class="meta">Estimativa dos alimentos registrados, sem meta automática.</span><div class="macro-grid">'+[['Proteínas','protein_g'],['Carboidratos','carbs_g'],['Gorduras','fat_g']].map(([k,p])=>'<div class="macro"><span>'+k+'</span><strong>'+format(n[p])+' g</strong></div>').join('')+'</div></div>';

 
 html+=section('Refeições',btn('diet-tab','Sugestões','Sugestões','action-text'))+'<div class="meal-list">'+meals.map((m,i)=>{let e=entries.filter(x=>x.meal===i),p=planned.filter(x=>x.meal===i);return row('utensils',m,e.length?e.map(x=>x.name).join(', '):p.length?p.length+' item(ns) planejado(s)':'Adicionar alimento ou receita','meal',i,ic('plus'));}).join('')+'</div>';
 return html;
}
function listCatalog(){
 const q=S.search.trim().normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
 return S.recipeTab==='Alimentos'?searchFoods(q):[...recipeData,...S.custom].filter(x=>!q||x.name.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().includes(q));
}
function catalogRows(){
 return listCatalog().map(x=>{
  const choose='<button class="list-row cursor-interaction" data-action="choose" data-value="'+esc(x.id)+'" aria-pressed="'+S.selected.has(x.id)+'"><span class="recipe-art">'+ic(x.icon)+'</span><span class="text-group"><strong>'+esc(x.name)+'</strong>'+meta(x.id.startsWith('a')?x.kind+' · '+format(x.energy_kcal,0)+' kcal / 100 g':x.kind+' · '+format(x.nutrition.energy_kcal/x.yield,0)+' kcal / porção')+'</span><span class="check-circle">'+ic('check')+'</span></button>';
  return S.page!=='picker'&&S.recipeTab==='Receitas'&&S.custom.some(r=>r.id===x.id)?'<div class="catalog-managed-row">'+choose+'<button type="button" class="trash" data-action="recipe-detail" data-value="'+esc(x.id)+'" aria-label="Abrir ficha de '+esc(x.name)+'">'+ic('book-open')+'</button></div>':choose;
 }).join('')||empty('Nenhum item encontrado.');
}
function recipes(picker=false){
 let html=picker?back(S.quickMeal?'Home':'Alimentação')+title(S.quickMeal?'Registrar refeição':meals[S.meal],'Selecione alimentos ou receitas'):title('Receitas','Catálogo e receitas pessoais');
 if(!picker&&S.recipeTab==='Receitas'&&!S.search)html+='<div class="editorial-banner recipe-banner"><img src="/editorial/breakfast.webp" alt="Aveia e frutas em uma tigela" width="600" height="400" decoding="sync" fetchpriority="high"><div><h2>Na sua cozinha</h2></div></div>';
 html+=tabbar('recipe-tab',['Receitas','Alimentos'],S.recipeTab)+'<label class="search">'+ic('search')+'<input type="search" name="search" aria-label="Buscar no catálogo" placeholder="'+(S.recipeTab==='Receitas'?'Buscar receitas':'Buscar alimento na TACO')+'" value="'+esc(S.search)+'"></label>';
 html+='<div class="action-sticky">'+(S.selected.size?btn('review-selection','Adicionar '+S.selected.size+' item(ns) à refeição'):'')+(S.recipeTab==='Alimentos'?btn('new-recipe',ic('plus')+' Criar receita com selecionados','','secondary'):btn('recipe-foods',ic('plus')+' Nova receita','','secondary'))+'</div>';
 html+='<div class="list" id="mfp-catalog-rows">'+catalogRows()+'</div>';
 html+='<p class="smallprint">TACO 4ª ed. NEPA/UNICAMP e referências TBCA. Estimativas por peso comestível. Receitas pessoais calculadas automaticamente pelos ingredientes.</p>';
 return html;
}
function settings(){
 let accountHtml='';
 if(cloudSnap.authenticated&&cloudSnap.account){
  const u=cloudSnap.account.user;
  const accUrl=cloudSnap.account.accountUrl||'https://account.satortenet.com';
  accountHtml=section('Conta e sincronização')
   +'<div class="mfp-card cloud-account-card"><div class="text-group"><strong>'+esc(u.displayName||u.email)+'</strong>'+meta(u.email)+'</div><span class="tag">'+esc(formatSyncLabel(cloudSnap))+'</span></div>'
   +(cloudSnap.syncEnabled?row('refresh-cw','Sincronizar agora',formatSyncLabel(cloudSnap),'cloud-sync-now'):'')
   +'<a class="list-row cursor-interaction" href="'+esc(accUrl)+'/" target="_blank" rel="noopener noreferrer"><span class="tile-icon">'+ic('external-link')+'</span><span class="text-group"><strong>Gerenciar conta Satortenet</strong>'+meta('Segurança, senha e licenças')+'</span><span class="chev">'+ic('chevron-right')+'</span></a>'
   +row('log-out','Sair da conta','Limpa a cópia local deste aparelho','cloud-logout');
 }
 return title('Configurações')+accountHtml+section('Módulos')+routine.settings()+row('smartphone','Instalar aplicativo','Adicionar à tela inicial','install')+row('calendar-clock','Lembretes','Organizar agenda','routine-open','reminders')+row('bell-ring','Notificações','Consultar avisos e permissões','routine-open','notifications')+((S.mealPlanVersions.length||S.mealRepeatVersions.length)?row('calendar-days','Histórico das repetições','Consultar revisões da alimentação','plan-history'):'')+row('shield-check','Privacidade','Dados e controle','privacy')+row('info','Sobre o MyFitPenPal','Versão 1.0 · Fontes e créditos','about');
}
const editable=personalKeys;
const recordTarget=(kind,x)=>kind+':'+x.id;
const entries=(data,kind)=>data.length?data.map(x=>'<div class="list-row"><span class="text-group"><strong>'+esc(x.name||x.type||x.part||'Registro')+'</strong>'+meta([x.date?dateFormat(x.date):'',x.time||'',x.value?x.value+' '+(x.unit||''):'',x.level||'',x.note||''].filter(Boolean).join(' · '))+'</span>'+(editable.includes(kind)?btn('edit',ic('pencil'),recordTarget(kind,x),'trash')+btn('delete',ic('trash-2'),recordTarget(kind,x),'trash'):'')+'</div>').join(''):empty('Nenhum registro ainda.');
const recordPage=(kind,x)=>kind==='measurements'?(x.part==='Peso'?'weight':'measure-legacy'):kind==='notes'?'care':kind;
const recordLabels={appointments:'compromisso',measurements:'medida',symptoms:'sintoma',notes:'anotação'};
function findPersonal(kind,id){if(!personalKeys.includes(kind))return null;return S[kind].find(x=>x.id===id)}
function personalAction(action,v){const [kind,id]=v.split(':'),x=findPersonal(kind,id);if(!x){toast('Registro não encontrado.');return}S.edit={kind,id,returnPage:recordPage(kind,x)};show(action==='edit'?'edit-record':'delete-record');}
function detail(p){
 const special=routine.detail(p)??planUIInstance.detail(p)??bodyUI.detail(p)??recipeView.detail(p)??workoutView.detail(p);if(special!==null)return special;
 if(p==='edit-record'){
 const {kind,id}=S.edit,x=findPersonal(kind,id);if(!x)return back('Voltar')+title('Registro indisponível');let content='';
 const date=field('Data','date','date',x.date||today);const time=field('Horário','time','time',x.time||'09:00');
 if(kind==='appointments')content=field('Título','name','text',x.name)+date+time;
 if(kind==='measurements')content=field('Valor ('+x.unit+')','value','text',x.value)+date;
 if(kind==='symptoms')content=select('Sintoma','type',symptomNames,symptomNames.indexOf(x.type))+select('Intensidade','level',severityNames,severityNames.indexOf(x.level))+date;
 if(['symptoms','notes'].includes(kind))content+='<label class="field">Anotação<textarea name="note" rows="3">'+esc(x.note||'')+'</textarea></label>';
 return back('Voltar')+title('Editar '+recordLabels[kind])+form('edit-record',content,'Salvar alterações');
 }

 if(p==='delete-record'){const {kind,id}=S.edit,x=findPersonal(kind,id);return back('Voltar')+title('Excluir '+recordLabels[kind],x?.name||x?.type||x?.part||'Registro')+'<div class="mfp-card">'+meta('Este registro será removido do histórico.')+btn('confirm-delete-record','Excluir','','danger')+btn('back','Cancelar','','secondary')+'</div>';}
 if(p==='picker')return recipes(true);
 if(p==='meal-detail'){
 const items=(kind)=>S[kind].map((x,i)=>({x,i})).filter(({x})=>x.date===S.date&&x.meal===S.meal).map(({x,i})=>'<div class="list-row"><span class="text-group"><strong>'+esc(x.name)+'</strong>'+meta(x.qty?format(Number(x.qty))+' '+x.unit+' · '+format(x.nutrition.energy_kcal,0)+' kcal':'Sem quantidade')+(planUIInstance.hasRepeat(x)?'<span class="tag">Recorrente</span>':'')+'</span><button class="trash" data-action="edit-meal" data-value="'+kind+':'+i+'" aria-label="Editar quantidade">'+ic('pencil')+'</button>'+(kind==='planned'&&S.date<=today?'<button class="trash" data-action="consume-planned" data-value="'+i+'" aria-label="Registrar como consumido">'+ic('check')+'</button>':'')+'<button class="trash" data-action="delete-meal" data-value="'+kind+':'+i+'" aria-label="Remover item">'+ic('trash-2')+'</button></div>').join('')||empty('Nenhum item.');
 const rec=planUIInstance.forDate(S.date).filter(x=>x.meal===S.meal);
 const recurringRows=rec.map(x=>'<div class="list-row recurring-row"><span class="text-group"><strong>'+esc(x.name)+'</strong>'+meta(format(x.qty)+' '+x.unit+' · '+format(x.nutrition.energy_kcal,0)+' kcal')+'<span class="tag">Recorrente</span></span><button type="button" class="trash" data-action="plan-occurrence-edit" data-value="'+esc(x.id)+'" aria-label="Editar repetição">'+ic('pencil')+'</button>'+(S.date<=today?'<button type="button" class="trash" data-action="plan-occurrence-consume" data-value="'+esc(x.id)+'" aria-label="Registrar recorrente como consumido">'+ic('check')+'</button>':'')+'<button type="button" class="trash" data-action="plan-occurrence-skip" data-value="'+esc(x.id)+'" aria-label="Remover alimento repetido">'+ic('trash-2')+'</button></div>').join('');
 return back('Dieta')+title(meals[S.meal],dateLabel(S.date))+section('Planejado')+recurringRows+(rec.length&&!S.planned.some(x=>x.date===S.date&&x.meal===S.meal)?'':items('planned'))+planUIInstance.skipped(S.date).filter(x=>x.meal===S.meal).map(x=>'<div class="list-row"><span class="text-group"><strong>'+esc(x.name)+'</strong>'+meta('Removido neste dia')+'</span>'+btn('plan-occurrence-restore','Restaurar',x.id,'action-text')+'</div>').join('')+section('Consumido')+items('consumed')+btn('open-picker',ic('plus')+' Adicionar alimento ou receita')+'<p class="smallprint">Marque como consumido somente o que realmente registrou.</p>';
 }
 if(p==='context'){
 const c=contexts[S.context];
 return back('Sugestões')+title(c.title,c.desc)+
  '<div class="mfp-card"><h2>Ideias práticas de preparo</h2><ul class="install-steps">'+c.items.map(it=>'<li>'+esc(it)+'</li>').join('')+'</ul></div>'+
  '<div class="mfp-card"><h2>Orientações de organização</h2><ul class="install-steps">'+c.tips.map(it=>'<li>'+esc(it)+'</li>').join('')+'</ul></div>'+
  '<div class="detail-hint">Orientações gerais de organização alimentar. Não substituem prescrição individual. Se houver dor intensa ou vômitos persistentes, procure atendimento médico.</div>'+
  btn('nav','Consultar catálogo de alimentos','recipes','secondary');
 }
 if(p==='review-selection'){
 const picked=[...recipeData,...foodData,...S.custom].filter(x=>S.selected.has(x.id));
 const quick=S.source==='picker'&&S.quickMeal,plannedDate=S.source==='picker'?S.date:today;
 const mealSelect=quick?'<label class="field">Refeição<select name="meal" required><option value="" disabled selected>Selecione a refeição</option>'+opts(meals,-1)+'</select></label>':select('Refeição','meal',meals,S.source==='picker'?S.meal:0);
 return back('Catálogo')+title('Adicionar à refeição')+form('meal-add',picked.map(x=>'<div class="text-group"><strong>'+esc(x.name)+'</strong>'+field(x.id.startsWith('a')?'Quantidade (g)':'Quantidade (porções)','qty-'+x.id,'number',x.id.startsWith('a')?'100':'1')+'</div>').join('')+mealSelect+'<input type="hidden" name="planned-date" value="'+esc(plannedDate)+'">'+toggleField('consumed','Consumido','consumption-date',quick)+'<p class="meta" id="planned-date-label" '+(quick?'hidden':'')+'>Planejado para '+esc(dateLabel(plannedDate))+'</p><div id="consumption-date" class="meal-disclosure" '+(quick?'':'hidden')+'>'+brDateField({label:'Data do consumo',name:'date',value:plannedDate>today?today:plannedDate,max:today,required:true,disabled:!quick})+'</div>'+toggleField('repeat','Repetir outros dias','meal-repeat-days')+'<div id="meal-repeat-days" class="meal-disclosure" hidden>'+weekField()+'<p class="meta" id="repeat-start-label"></p></div>','Salvar na Dieta');
 }
 if(p==='appointments'){const upcoming=sortedPersonal(S.appointments.filter(x=>x.date>=today)).reverse(),past=sortedPersonal(S.appointments.filter(x=>x.date<today));return back('Home')+title('Compromissos')+btn('home-panel',ic('plus')+' Novo compromisso','appointment-add')+section('Hoje e próximos')+entries(upcoming,'appointments')+(past.length?section('Anteriores')+entries(past,'appointments'):'');}
 if(p==='appointment-add')return back('Agenda')+title('Novo compromisso')+form('appointment',field('Título','name','text','','Ex.: Consulta nutricional')+field('Data','date','date',today)+field('Horário','time','time','09:00'),'Salvar compromisso');
 if(p==='measure-add')return back('Peso')+title('Registrar peso')+form('measure',field('Valor (kg)','value','number','','Ex.: 80,0')+field('Data','date','date',today),'Registrar');
 if(p==='symptoms')return back('Home')+title('Diário de sintomas')+btn('home-panel',ic('plus')+' Novo registro','symptom-add')+entries(sortedPersonal(S.symptoms),'symptoms')+'<div class="detail-hint">Dor abdominal intensa e persistente: procure atendimento imediato. Sintomas persistentes: converse com sua equipe de saúde.</div>';
 if(p==='symptom-add')return back('Sintomas')+title('Como está se sentindo?')+form('symptom',select('Sintoma','type',['Enjoo','Constipação','Diarreia','Sensação de estômago cheio','Refluxo','Outro'])+select('Intensidade','level',['Leve','Moderada','Intensa'])+field('Data','date','date',today)+'<label class="field">Observação<textarea name="note" rows="2"></textarea></label>','Registrar')+'<p class="smallprint">Este registro não é uma avaliação médica.</p>';
 if(p==='care')return back('Home')+title('Cuidados','Informação e anotações pessoais')+row('utensils','Alimentação','Organização e sugestões práticas','go-suggestions')+row('heart-pulse','Pele e bem-estar','Cuidados simples do dia a dia','care-content','Pele e bem-estar')+row('dumbbell','Saúde muscular','Força, constância e autonomia','care-content','Saúde muscular')+section('Minhas anotações')+form('note','<label class="field">Nova anotação<textarea name="note" required rows="3" placeholder="Escreva sua anotação..."></textarea></label>','Salvar anotação')+entries(sortedPersonal(S.notes),'notes');
 if(p==='care-content'){
  const topic=S.careTopic||'Pele e bem-estar';
  const guide=careGuides[topic]||careGuides['Pele e bem-estar'];
  return back('Cuidados')+title(topic,guide.subtitle)+'<div class="mfp-card"><ul class="install-steps">'+guide.points.map(pt=>'<li>'+esc(pt)+'</li>').join('')+'</ul></div><div class="detail-hint">Conteúdo educativo de rotina pessoal. Não substitui avaliação de profissionais de saúde.</div>';
 }
 if(p==='privacy'){
  if(cloudSnap.authenticated&&cloudSnap.syncEnabled){
   return back('Configurações')+title('Privacidade e dados')+
    '<div class="mfp-card"><p class="note-text">Seus registros ficam protegidos em um banco de dados dedicado com isolamento por usuário (RLS), sem anúncios ou rastreadores de publicidade. Uma cópia local permanece neste aparelho para uso offline.</p>'+
    '<p class="meta">Status: '+esc(formatSyncLabel(cloudSnap))+'</p>'+
    btn('export',ic('download')+' Exportar meus registros (JSON)','','secondary')+
    btn('cloud-sync-now',ic('refresh-cw')+' Sincronizar agora','','secondary')+
    btn('clear-local-copy','Limpar cópia deste aparelho','','secondary')+
    btn('open-delete-cloud','Excluir todos os meus dados (LGPD)','','danger')+'</div>';
  }
  return back('Configurações')+title('Privacidade')+'<div class="mfp-card"><p class="note-text">Seus registros ficam salvos neste navegador até você conectar sua conta para sincronização em nuvem. Não há anúncios nem rastreadores de publicidade. Quem tem acesso ao aparelho pode consultar os registros.</p>'+btn('export','Exportar meus registros','','secondary')+btn('clear-demo','Apagar todos os registros','','secondary')+'</div>';
 }
 if(p==='delete-cloud-data')return back('Privacidade')+title('Excluir todos os dados','Ação permanente (LGPD)')+'<div class="mfp-card"><p class="note-text">Isso apaga permanentemente todos os seus registros salvos na nuvem e neste aparelho. Sua conta e sua licença continuam ativas.</p>'+form('delete-cloud-data','<label class="field">Digite EXCLUIR para confirmar<input name="confirm" type="text" autocomplete="off" placeholder="EXCLUIR" required></label>','Excluir permanentemente')+'</div>';
function installPlatformInfo(){
 const ua=(navigator.userAgent||'').toLowerCase();
 const isStandalone=(typeof window.matchMedia==='function'&&window.matchMedia('(display-mode: standalone)').matches)||window.navigator.standalone===true;
 const isIos=/iphone|ipad|ipod/.test(ua);
 const isAndroid=/android/.test(ua);
 return {isStandalone,isIos,isAndroid};
}
if(p==='install'){
  const {isStandalone,isIos,isAndroid}=installPlatformInfo();
  const statusBanner=isStandalone?'<div class="mfp-card install-status"><strong>Aplicativo instalado</strong><p class="meta">Você já está abrindo o MyFitPenPal pela tela inicial deste aparelho.</p></div>':'';
  const nativeBtn=installPrompt&&!isStandalone?'<div class="mfp-card install-native-card"><strong>Instalação rápida disponível</strong><p class="meta">Toque no botão abaixo para adicionar o ícone à tela inicial em segundos.</p>'+btn('install-native','Instalar aplicativo agora')+'</div>':'';
  const iosBadge=isIos&&!isStandalone?'<span class="tag">Seu aparelho</span>':'';
  const androidBadge=isAndroid&&!isStandalone?'<span class="tag">Seu aparelho</span>':'';
  return back('Configurações')+title('Instalar aplicativo','Acesso rápido pela tela inicial')+statusBanner+nativeBtn+
   '<div class="mfp-card install-guide"><div class="section-head"><h2>iPhone (Safari)</h2>'+iosBadge+'</div><ol class="install-steps"><li>Abra <strong>myfitpenpal.satortenet.com</strong> no Safari.</li><li>Toque no ícone <strong>Compartilhar</strong> na barra inferior.</li><li>Role e toque em <strong>Adicionar à Tela de Início</strong>.</li><li>Confirme em <strong>Adicionar</strong> no canto superior direito.</li></ol></div>'+
   '<div class="mfp-card install-guide"><div class="section-head"><h2>Android (Chrome)</h2>'+androidBadge+'</div><ol class="install-steps"><li>Abra <strong>myfitpenpal.satortenet.com</strong> no Google Chrome.</li><li>Toque no menu <strong>três pontos</strong> no canto superior direito.</li><li>Selecione <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.</li><li>Confirme para criar o atalho no aparelho.</li></ol></div>'+
   '<p class="smallprint">Sem loja de aplicativos. Após instalado, o MyFitPenPal abre em tela cheia e mantém sua cópia local para consultas offline.</p>';
 }
 if(p==='about')return back('Configurações')+title('Sobre')+'<div class="mfp-card"><h2>MyFitPenPal · V1.0</h2><p class="meta">Aplicativo privado de organização de rotina, alimentação, medidas e treinos. Não substitui acompanhamento médico, nutricional ou de educador físico e não orienta doses, esquemas ou interrupções de tratamento.</p><h2>Créditos e fontes</h2><p class="meta">NEPA/UNICAMP, TACO 4ª edição e referências TBCA (alimentos brasileiros).</p><p><a href="/licenses/taco.txt">Licença do catálogo</a> · <a href="/licenses/poppins.txt">Poppins</a> · <a href="/licenses/lucide.txt">Lucide</a> · <a href="/licenses/react-muscle-highlighter.txt">Mapa corporal</a> · <a href="/licenses/react.txt">React</a> · <a href="/editorial/credits.txt">Fotografias</a></p></div>';
 return back()+title('Minha rotina');
}
function resetSelection(){S.selected.clear();S.search='';}
function returnBack(){
 const p=S.page;
 if(routine.back(p)||planUIInstance.back(p)||bodyUI.back(p)||recipeView.back(p)||workoutView.back(p))return;
 if(p==='edit-record'||p==='delete-record')show(S.edit.returnPage);
 else if(p==='picker'){resetSelection();if(S.quickMeal){S.quickMeal=false;go('home')}else show('meal-detail');}
 else if(p==='meal-detail'){go('diet');}
 else if(p==='apply-context'){show('context');}
 else if(p==='context'){S.dietTab='Sugestões';go('diet');}
 else if(p==='review-selection')show(S.source==='picker'?'picker':null);
 else if(p==='appointment-add')show('appointments');
 else if(p==='measure-add')show('weight');
 else if(p==='symptom-add')show('symptoms');
 else if(p==='care-content')show('care');
 else if(p==='about'||p==='privacy'||p==='install')go('settings');
 else if(p==='delete-cloud-data')show('privacy');
 else go('home');
}
root.addEventListener('click',ev=>{
 const b=ev.target.closest('button[data-action]');if(!b||!root.contains(b))return;
 const a=b.dataset.action,v=b.dataset.value;
 if(routine.action(a,v)||planUIInstance.action(a,v)||bodyUI.action(a,v)||recipeView.action(a,v)||workoutView.action(a,v))return;
 if(a==='plan-occurrence-restore'){const x=planUIInstance.skipped(S.date).find(i=>i.id===v);if(x){try{const old=S.mealPlanExceptions;S.mealPlanExceptions=restoreMealOccurrence(S,x);if(!persist()){S.mealPlanExceptions=old;return}render();toast('Item restaurado neste dia.')}catch(e){toast(e.message)}}return;}
 if(a==='plan-occurrence-consume'||a==='plan-occurrence-edit'||a==='plan-occurrence-skip'){
  const x=planUIInstance.forDate(S.date).find(i=>i.id===v);if(!x)return;
  if(a==='plan-occurrence-edit'){planUIInstance.openRecord('occurrence',x);return}
  if(a==='plan-occurrence-skip'){planUIInstance.openRecord('occurrence',x,true);return}
  if(S.date>today){toast('Registre apenas consumo já realizado.');return}
  if(S.planned.some(i=>i.date===S.date&&identity(i)===identity(x))){toast('Já existe um registro avulso deste alimento. Remova-o antes de consumir a repetição.');return}
  const old=S.consumed;S.consumed=[...old,{...x,id:crypto.randomUUID()}];if(!persist()){S.consumed=old;return}render();toast('Consumo registrado.');return
 }
 if(a==='nav'){S.quickMeal=false;resetSelection();go(v);}
 else if(a==='home-panel'){if(['dose','reminders','supplements','notifications'].includes(v)){routine.action('routine-open',v);return}S.tab='home';show(v);}
 else if(a==='back')returnBack();
 else if(a==='diet-tab'){S.dietTab=v;go('diet');}
 else if(a==='recipe-tab'){S.recipeTab=v;S.search='';render();}
 else if(a==='recipe-foods'){S.recipeTab='Alimentos';S.search='';render();toast('Selecione os ingredientes da sua receita.');}
 else if(a==='context'){S.context=+v;show('context');}
 
 
 else if(a==='go-suggestions'){S.dietTab='Sugestões';go('diet');}
 else if(a==='date'){let d=new Date(S.date+'T12:00:00');d.setDate(d.getDate()+Number(v));S.date=localDate(d);render();}
 else if(a==='meal'){S.meal=+v;show('meal-detail');}
 else if(a==='quick-meal'){S.quickMeal=true;S.source='picker';S.date=today;S.dietTab='Dieta';S.recipeTab='Alimentos';resetSelection();go('diet','picker');}
 else if(a==='open-picker'){S.quickMeal=false;S.source='picker';S.recipeTab='Receitas';resetSelection();show('picker');}
 else if(a==='choose'){S.selected.has(v)?S.selected.delete(v):S.selected.add(v);render();}
 else if(a==='review-selection'){if(S.selected.size){S.source=S.page==='picker'?'picker':'recipes';show('review-selection');}}
 else if(a==='consume-planned'){if(S.date>today){toast('Registre apenas consumo já realizado.');return;}const item=S.planned[+v];if(item){if(planUIInstance.forDate(item.date).some(x=>identity(x)===identity(item))){toast('Este alimento também está na repetição. Remova o registro avulso antes de consumir.');return}const p=S.planned,c=S.consumed;S.planned=p.filter((x,i)=>i!==+v);S.consumed=[...c,item];if(!persist()){S.planned=p;S.consumed=c;return;}render();toast('Consumo registrado.');}}
 else if(a==='care-content'){S.careTopic=v;show('care-content');}
 else if(['privacy','about','install'].includes(a))show(a);
 else if(a==='install-native'){if(installPrompt){installPrompt.prompt();installPrompt=null}else toast('Use o menu do navegador para instalar.');}
 else if(a==='export'){
  if(cloudSnap.authenticated&&cloudSnap.syncEnabled){
   cloud.exportCloudData().then(blob=>{
    const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='MyFitPenPal-dados-pessoais.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Arquivo exportado.');
   }).catch(()=>{
    const data=Object.fromEntries(persisted.map(k=>[k,S[k]]));const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='MyFitPenPal-registros.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Exportado da cópia local.');
   });
  }else{
   const data=Object.fromEntries(persisted.map(k=>[k,S[k]]));const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='MyFitPenPal-registros.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
 }
 else if(a==='cloud-sync-now'){cloud.syncNow().then(res=>{if(res?.ok)toast('Sincronizado com sucesso.');else if(res?.offline)toast('Sem conexão. Dados mantidos neste aparelho.');});}
 else if(a==='cloud-migrate'){cloud.migrateLocalToCloud();}
 else if(a==='cloud-discard-local'){if(confirm('Descartar os registros locais deste aparelho e começar zerado?'))cloud.discardLocalAndStartFresh();}
 else if(a==='cloud-use-remote'){if(confirm('Substituir os registros deste aparelho pela versão da nuvem?'))cloud.acceptCloudVersion();}
 else if(a==='cloud-use-local'){if(confirm('Sobrescrever a versão da nuvem com os registros deste aparelho?'))cloud.forceLocalVersion();}
 else if(a==='cloud-logout'){cloud.logout().then(()=>{location.href='/';});}
 else if(a==='clear-local-copy'){if(!confirm('Limpar a cópia local deste navegador? Seus registros salvos na nuvem continuarão intactos.'))return;cloud.clearLocalOnly();toast('Cópia local limpa.');}
 else if(a==='open-delete-cloud'){show('delete-cloud-data');}
 else if(a==='edit-meal'||a==='delete-meal'){const [kind,i]=v.split(':');const x=S[kind]?.[+i];if(x)planUIInstance.openRecord(kind,x,a==='delete-meal');}
 else if(a==='edit'||a==='delete'){personalAction(a,v);}
 else if(a==='confirm-delete-record'){try{const {kind,id,returnPage}=S.edit;if(!findPersonal(kind,id))throw Error('Registro não encontrado.');if(commitPatch({[kind]:removeById(S[kind],id)})){show(returnPage);toast('Registro excluído.')}}catch(e){toast(e.message)}}
 else if(a==='clear-demo'){if(!confirm('Apagar todos os registros deste aparelho? Esta ação não pode ser desfeita.'))return;const cleared=Object.fromEntries(persisted.map(k=>[k,k==='preferences'?{applicationsEnabled:true}:k==='workoutDraft'?null:[]]));if(commitPatch(cleared)){try{localStorage.removeItem(notificationStorageKey)}catch{}resetSelection();render();toast('Registros apagados.');}}
});
root.addEventListener('input',ev=>{
 const el=ev.target;
 const recipeResult=recipeView.input(el);if(recipeResult){if(recipeResult==='icons')refreshIcons();return}if(workoutView.input(el))return;
 if(el.name==='search'){
  S.search=el.value; const list=root.querySelector('#mfp-catalog-rows');if(list){list.innerHTML=catalogRows();refreshIcons();}
 }
});
root.addEventListener('change',ev=>{
 const el=ev.target,n=el.name,f=el.closest('form[data-form]');
 if(routine.change(el)||(f&&planUIInstance.change(f,el)))return;
 if(f?.dataset.form==='meal-add'){
  if(n==='consumed'){
   setDisclosure(f,'consumption-date',el.checked);
   f.querySelector('#planned-date-label').hidden=el.checked;
  }
  if(n==='repeat')setDisclosure(f,'meal-repeat-days',el.checked);
  if(f.elements.repeat.checked){
   if(f.elements.meal.value===''){f.querySelector('#repeat-start-label').textContent='Selecione a refeição.';return;}
   const date=f.elements.consumed.checked?f.elements.date.value:f.elements['planned-date'].value;
   try{const d=mealEffective(S,{meal:+f.elements.meal.value,today,sourceDate:date});f.querySelector('#repeat-start-label').textContent='Próximas refeições planejadas a partir de '+dateFormat(d)}catch{f.querySelector('#repeat-start-label').textContent='Selecione uma data válida.'}
  }
  return;
 }

});
root.addEventListener('submit',ev=>{
 const f=ev.target.closest('form[data-form]');if(!f)return;ev.preventDefault();
 const F=Object.fromEntries(new FormData(f)),kind=f.dataset.form;
 if(routine.submit(kind,F)||planUIInstance.submit(kind,F,f)||bodyUI.submit(kind,F)||recipeView.submit(kind,F)||workoutView.submit(kind,F))return;

 if(kind==='delete-cloud-data'){
  if(String(F.confirm||'').trim()!=='EXCLUIR'){toast('Digite EXCLUIR exatamente para confirmar.');return;}
  cloud.deleteAllCloudData().then(()=>{go('settings');toast('Todos os dados foram excluídos.');}).catch(e=>toast(e.message));
  return;
 }
 if(kind==='edit-record'||['appointment','measure','symptom','note'].includes(kind)){
  try{
   const updating=kind==='edit-record',k=updating?S.edit.kind:{appointment:'appointments',measure:'measurements',symptom:'symptoms',note:'notes'}[kind],id=updating?S.edit.id:null;
   const list=savePersonal(S,k,F,{recordId:id,today});
   if(commitPatch({[k]:list})){show(updating?S.edit.returnPage:k==='measurements'?'weight':k==='notes'?'care':k);toast(updating?'Registro atualizado.':'Registro salvo.')}
  }catch(e){toast(e.message)}
  return;
 }
 else if(kind==='meal-add'){
  try{
   if(F.meal===undefined||F.meal==='')throw Error('Selecione a refeição.');
   const consumed=F.consumed==='on',repeat=F.repeat==='on',date=consumed?F.date:F['planned-date'],meal=+F.meal;
   const chosen=[...recipeData,...foodData,...S.custom].filter(x=>S.selected.has(x.id));
   const items=chosen.map(x=>{const qty=positive(F['qty-'+x.id]);if(!qty)throw Error('Informe quantidades válidas.');return {id:crypto.randomUUID(),sourceId:x.id,name:x.name,meal,qty,unit:x.id.startsWith('a')?'g':'porção',nutrition:calculate(x,qty)}});
   if(consumed&&S.consumed.some(x=>x.date===date&&items.some(i=>identity(i)===identity(x)))&&!confirm('Já existe consumo de um dos alimentos nesta refeição. Registrar outra porção?'))return;
   const result=registerMeal(S,{date,today,meal,items,consumed,repeat,days:selectedDays(f)});
   const keys=['planned','consumed','mealPlanExceptions','mealRepeatVersions'],prior=Object.fromEntries(keys.map(k=>[k,S[k]]));
   keys.forEach(k=>S[k]=result[k]);
   if(!persist()){Object.assign(S,prior);return;}
   S.quickMeal=false;S.date=date;S.meal=meal;S.dietTab='Dieta';resetSelection();go('diet','meal-detail');
   toast(repeat?'Registro salvo. Repetição a partir de '+dateFormat(result.effective):consumed?'Consumo registrado.':'Refeição planejada.');
   return;
  }catch(e){toast(e.message);return;}
 }



});
let installPrompt=null;window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;if(S.page==='install')render()});
wireBrDateInputs(root);
render();
cloud.init();
window.addEventListener('online',()=>{if(cloudSnap.authenticated&&cloudSnap.syncEnabled)cloud.syncNow();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&cloud.isDirty())cloud.syncNow();});
function openNotifications(){routine.action('routine-open','notifications')}
if(new URL(location.href).searchParams.get('agenda')==='1')openNotifications();
if(import.meta.env.PROD&&'serviceWorker' in navigator){
 navigator.serviceWorker.register('/sw.js').then(()=>notificationControl.tick()).catch(()=>toast('Modo offline indisponível neste navegador.'));
 navigator.serviceWorker.addEventListener('message',e=>{
  if(e.data?.type==='mfp-notifications')openNotifications();
  if(e.data?.type==='mfp-push-subscription-changed'){notificationControl.ensureRemoteSubscription().catch(()=>{});}
 });
}
// Refresh only the badge when there is an active form; never erase unsaved inputs.
let lastAgendaSignature=JSON.stringify(routine.agenda());
function refreshAgenda(){
 const signature=JSON.stringify(routine.agenda());
 if(signature!==lastAgendaSignature){lastAgendaSignature=signature;refreshBell();if((!S.page&&S.tab==='home')||['notifications','dose','reminders'].includes(S.page))render();}
 notificationControl.tick();
}
window.setInterval(refreshAgenda,15000);
window.setInterval(()=>workoutView.tick(),1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshAgenda()});
})();
