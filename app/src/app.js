import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-700.css';
import './style.css';
import {createIcons,Activity,Apple,ArrowLeft,Bell,BellRing,BookOpen,Calendar,CalendarClock,CalendarDays,Check,ChevronLeft,ChevronRight,ClipboardList,Coffee,CookingPot,Droplets,Dumbbell,HeartPulse,House,Info,Pencil,Play,Plus,Ruler,Salad,Search,Settings,ShieldCheck,Smartphone,Trash2,Utensils} from 'lucide';
const lucideIcons={Activity,Apple,ArrowLeft,Bell,BellRing,BookOpen,Calendar,CalendarClock,CalendarDays,Check,ChevronLeft,ChevronRight,ClipboardList,Coffee,CookingPot,Droplets,Dumbbell,HeartPulse,House,Info,Pencil,Play,Plus,Ruler,Salad,Search,Settings,ShieldCheck,Smartphone,Trash2,Utensils};
import {planUI,toggleField,weekField,setDisclosure,selectedDays} from './plan-view.mjs';
import {registerMeal,mealEffective,identity,restoreMealOccurrence} from './meal-repeat.mjs';
import {measurementsUI} from './measurement-view.mjs';
import {foods,searchFoods,getFood,calculate,totals,makeRecipe,format,positive,loadState,saveState,storageKey,persisted} from './model.mjs';

(()=>{
const root=document.getElementById('mfp-motion');
if(!root)return;
const main=root.querySelector('.mfp-main'),nav=root.querySelector('.mfp-nav'),toastEl=root.querySelector('.mfp-toast');
const icons={home:'house',diet:'utensils',exercise:'dumbbell',recipes:'book-open',settings:'settings'};
const tabs=[['home','Home'],['diet','Alimentação'],['exercise','Exercícios'],['recipes','Receitas'],['settings','Config.']];
const meals=['Café da manhã','Lanche da manhã','Almoço','Café da tarde','Lanche da tarde','Jantar','Ceia'];
const contexts=[
 {title:'Dias com enjoo',icon:'coffee',desc:'Escolhas por tolerância e preparo',items:['Preparação com sabor suave','Opção de refeição nutritiva','Bebida de acordo com tolerância']},
 {title:'Pouco apetite',icon:'apple',desc:'Variedade e adequação nutricional',items:['Opção de café da manhã','Refeição nutritiva','Lanche prático']},
 {title:'Conforto intestinal',icon:'heart-pulse',desc:'Contextos distintos, sem regras universais',items:['Preparação para avaliação','Opção culinária alternativa','Bebida para avaliar']},
 {title:'Alimentação equilibrada',icon:'salad',desc:'Hábitos e variedade de alimentos',items:['Café da manhã','Refeição principal','Lanche']},
 {title:'Saúde muscular',icon:'dumbbell',desc:'Adequação alimentar e força',items:['Opção de refeição','Lanche','Refeição principal']},
 {title:'Bebidas e hidratação',icon:'droplets',desc:'Água e opções de bebidas',items:['Bebida','Outra opção de bebida','Opção complementar']}
];
const recipeData=[];
const foodData=foods;
const plans=[
 {name:'Treino em casa',desc:'Exercícios sem equipamentos',icon:'house',style:'',ex:['Sentar e levantar','Elevação de braços','Mobilidade de ombros']},
 {name:'Treino na academia',desc:'Exercícios de fortalecimento',icon:'dumbbell',style:'dark',ex:['Remada na máquina','Leg press','Supino na máquina']},
 {name:'Saúde muscular',desc:'Movimento e força',icon:'activity',style:'',ex:['Sentar e levantar','Remada na máquina','Mobilidade de ombros']}
];
const day0=new Date();const localDate=d=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
const today=localDate(day0);
const S={tab:'home',page:null,dietTab:'Dieta',recipeTab:'Receitas',date:today,meal:0,selected:new Set(),search:'',context:0,chosenContexts:new Set(),source:'recipes',plan:0,exercise:0,active:false,done:new Set(),seriesValues:{},dose:[],reminders:[],appointments:[],measurements:[],bodyMeasurements:[],mealPlanVersions:[],mealRepeatVersions:[],mealPlanExceptions:[],symptoms:[],notes:[],planned:[],consumed:[],custom:[],preferences:{},workouts:[],returnPage:null};
Object.assign(S,loadState(localStorage));
let storageWarning=false;
const stateJSON=()=>JSON.stringify(Object.fromEntries(persisted.map(k=>[k,S[k]])));
let baseline=stateJSON(), storedBaseline=localStorage.getItem(storageKey);
function persist(){try{
 const next=stateJSON();if(next===baseline)return true;
 if(localStorage.getItem(storageKey)!==storedBaseline)throw Error('Há mudanças em outra aba.');
 saveState(localStorage,S);baseline=next;storedBaseline=localStorage.getItem(storageKey);storageWarning=false;return true;
}catch{storageWarning=true;toast('Não foi possível salvar. Se houver outra aba aberta, exporte os registros e recarregue.');return false;}}
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const ic=n=>'<i data-lucide="'+esc(n)+'" aria-hidden="true"></i>';
const dateFormat=d=>d?new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'short'}).format(new Date(d+'T12:00:00')):'Não registrada';
const dateLabel=d=>d===today?'Hoje, '+dateFormat(d):dateFormat(d);
const btn=(action,label,value='',cls='primary')=>'<button type="button" '+(label.startsWith('<i')&&cls==='trash'?'aria-label="'+(action.includes('edit')?'Editar':'Remover')+'" ':'')+'class="'+cls+' cursor-interaction" data-action="'+action+'" data-value="'+esc(value)+'">'+label+'</button>';
const back=(name='Voltar')=>btn('back',ic('arrow-left')+esc(name),'','back');
const title=(a,b='',side='')=>'<div class="page-heading"><div><h1>'+esc(a)+'</h1>'+(b?'<p class="subheading">'+esc(b)+'</p>':'')+'</div>'+side+'</div>';
const meta=t=>'<span class="meta">'+esc(t)+'</span>';
const tile=(key,icon,label,value,sub,extra='')=>'<button class="bento-tile '+extra+' cursor-interaction" data-action="home-panel" data-value="'+key+'"><div class="tile-head"><span class="tile-icon">'+ic(icon)+'</span>'+ic('chevron-right')+'</div><div class="text-group"><span class="tile-label">'+esc(label)+'</span><strong class="tile-value">'+esc(value)+'</strong>'+meta(sub)+'</div></button>';
const wide=(key,icon,label,sub,extra='')=>'<button class="bento-tile tile-wide '+extra+' cursor-interaction" data-action="home-panel" data-value="'+key+'"><span class="tile-icon">'+ic(icon)+'</span><span class="text-group"><strong class="tile-label">'+esc(label)+'</strong>'+meta(sub)+'</span>'+ic('chevron-right')+'</button>';
const field=(label,name,type='text',val='',ph='')=>'<label class="field">'+esc(label)+'<input name="'+name+'" type="'+type+'" '+(type==='number'?'min="0.01" max="100000" step="any"':'')+' value="'+esc(val)+'" placeholder="'+esc(ph)+'" required></label>';
const opts=(arr,selected=0)=>arr.map((n,i)=>'<option value="'+i+'" '+(i===selected?'selected':'')+'>'+esc(n)+'</option>').join('');
const select=(label,name,arr,selected=0)=>'<label class="field">'+esc(label)+'<select name="'+name+'">'+opts(arr,selected)+'</select></label>';
const form=(kind,contents,button='Salvar')=>'<form class="mfp-card fields" data-form="'+kind+'">'+contents+'<button type="submit" class="primary">'+esc(button)+'</button></form>';
const section=(name,right='')=>'<div class="section-head"><h2>'+esc(name)+'</h2>'+right+'</div>';
const empty=t=>'<p class="empty">'+esc(t)+'</p>';
const row=(icon,label,sub,action,value='',end='')=>'<button class="list-row cursor-interaction" data-action="'+action+'" data-value="'+esc(value)+'"><span class="tile-icon">'+ic(icon)+'</span><span class="text-group"><strong>'+esc(label)+'</strong>'+meta(sub)+'</span>'+(end||'<span class="chev">'+ic('chevron-right')+'</span>')+'</button>';
function refreshIcons(){createIcons({icons:lucideIcons,attrs:{width:16,height:16}});}
let toastTimer;function toast(t){toastEl.textContent=t;toastEl.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.hidden=true,2500);}
function go(tab,page=null){S.tab=tab;S.page=page;render();window.scrollTo(0,0);}
function show(page){const changed=S.page!==page;S.page=page;render();if(changed)window.scrollTo(0,0);}
const planUIInstance=planUI({S,today,meals,esc,back,title,meta,field,form,empty,dateFormat,show,go,toast,persist});
const bodyUI=measurementsUI({S,today,esc,ic,btn,back,title,meta,field,form,section,empty,show,toast});
function render(){
 bodyUI.dispose();
 nav.innerHTML=tabs.map(([key,label])=>'<button type="button" class="nav-button cursor-interaction" data-action="nav" data-value="'+key+'" '+(S.tab===key?'aria-current="page"':'')+'><span class="nav-icon">'+ic(icons[key])+'</span>'+label+'</button>').join('');
 let html='';
 if(S.page)html=detail(S.page);
 else if(S.tab==='home')html=home();
 else if(S.tab==='diet')html=diet();
 else if(S.tab==='recipes')html=recipes();
 else if(S.tab==='exercise')html=exercise();
 else html=settings();
 main.innerHTML='<section class="screen">'+html+'</section>';
 persist();
 refreshIcons();
 bodyUI.mount();
}
function home(){
 const sorted=a=>[...a].sort((x,y)=>((x.date||'')+(x.time||'')).localeCompare((y.date||'')+(y.time||'')));const last=sorted(S.dose).at(-1),next=sorted(S.reminders).find(x=>x.type==='Aplicação'&&x.date+'T'+x.time>=localDate(new Date())+'T'+new Date().toTimeString().slice(0,5)),measure=sorted(S.measurements.filter(x=>x.part==='Peso')).at(-1);
 let html=title('Minha rotina','', '<span class="date-chip">'+esc(dateLabel(today))+'</span>');
 html+='<div class="hero-dose"><div class="tile-head"><span class="tile-icon">'+ic('calendar-clock')+'</span><span class="tile-label">Próxima aplicação</span></div><div><h2>'+esc(next?dateFormat(next.date)+' · '+next.time:'Não configurada')+'</h2><p class="meta">'+esc(last?'Último registro: '+dateFormat(last.date):'Configure conforme sua prescrição.')+'</p></div><div class="dose-actions">'+btn('home-panel',ic('plus')+' Registrar aplicação','dose','white')+btn('home-panel',ic('calendar')+' Lembrete','reminder-add','outline')+'</div></div>';
 html+='<button class="editorial-card food-editorial" data-action="go-suggestions"><img src="/editorial/breakfast.webp" alt="Tigela com aveia, frutas e castanhas"><span class="editorial-copy"><strong>O que preparar hoje?</strong><span>Explore alimentos e sugestões '+ic('chevron-right')+'</span></span></button>';
 html+='<div class="bento">'+tile('appointments','calendar-days','Compromissos',sorted(S.appointments).find(x=>x.date>=today)?.name||'Sua agenda',sorted(S.appointments).find(x=>x.date>=today)?dateFormat(sorted(S.appointments).find(x=>x.date>=today).date):'Ver próximos')+tile('measurements','ruler','Medidas',measure?measure.value+' '+measure.unit:S.bodyMeasurements.length?S.bodyMeasurements.length+' registro(s)':'Sem registros','Registrar medidas')+tile('reminders','bell-ring','Lembretes',S.reminders.length?S.reminders.length+' ativo(s)':'Organizar','Gerenciar')+tile('care','heart-pulse','Cuidados','Dicas e notas','Consultar','blue-soft')+wide('symptoms','clipboard-list','Diário de sintomas',S.symptoms.length?S.symptoms.length+' registro(s)':'Registre como está se sentindo')+'</div>';
 html+=row('utensils','Alimentação de hoje',new Set(S.consumed.filter(x=>x.date===today).map(x=>x.meal)).size+' refeição(ões) registrada(s)','nav','diet');
 return html;
}
function tabbar(kind,labels,active){
 return '<div class="tabs" role="tablist" aria-label="'+(kind==='diet-tab'?'Alimentação':'Catálogo')+'">'+labels.map(x=>'<button role="tab" aria-selected="'+(active===x)+'" data-action="'+kind+'" data-value="'+esc(x)+'">'+esc(x)+'</button>').join('')+'</div>';
}
function diet(){
 let html=title('Alimentação')+tabbar('diet-tab',['Dieta','Sugestões'],S.dietTab);
 if(S.dietTab==='Sugestões'){
 html+='<div class="editorial-banner"><img src="/editorial/lunch.webp" alt="Tigela de salada"><div><h2>Alimentação no dia a dia</h2></div></div>'+section('Como você está hoje?')+'<div class="context-grid">'+contexts.map((c,i)=>'<button class="context cursor-interaction" data-action="context" data-value="'+i+'"><span class="tile-icon">'+ic(c.icon)+'</span><h3>'+esc(c.title)+'</h3>'+meta(c.desc)+'</button>').join('')+'</div><div class="detail-hint">Coleções em curadoria. Não são dietas prescritas nem tratamentos de sintomas.</div>';
 return html;
 }
 const entries=S.consumed.filter(x=>x.date===S.date),planned=[...S.planned.filter(x=>x.date===S.date),...planUIInstance.forDate(S.date)];
 html+='<div class="date-line">'+btn('date',ic('chevron-left'),'-1','secondary')+'<strong>'+esc(dateLabel(S.date))+'</strong>'+btn('date',ic('chevron-right'),'1','secondary')+'</div>';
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
 return listCatalog().map(x=>'<button class="list-row cursor-interaction" data-action="choose" data-value="'+esc(x.id)+'" aria-pressed="'+S.selected.has(x.id)+'"><span class="recipe-art">'+ic(x.icon)+'</span><span class="text-group"><strong>'+esc(x.name)+'</strong>'+meta(x.id.startsWith('a')?x.kind+' · '+format(x.energy_kcal,0)+' kcal / 100 g':x.kind+' · '+format(x.nutrition.energy_kcal/x.yield,0)+' kcal / porção')+'</span><span class="check-circle">'+ic('check')+'</span></button>').join('')||empty('Nenhum item encontrado.');
}
function recipes(picker=false){
 let html=picker?back('Alimentação')+title(meals[S.meal],'Selecione alimentos ou receitas'):title('Receitas','Catálogo e receitas pessoais');
 if(!picker&&S.recipeTab==='Receitas'&&!S.search)html+='<div class="editorial-banner recipe-banner"><img src="/editorial/breakfast.webp" alt="Aveia e frutas em uma tigela"><div><h2>Na sua cozinha</h2></div></div>';
 html+=tabbar('recipe-tab',['Receitas','Alimentos'],S.recipeTab)+'<label class="search">'+ic('search')+'<input type="search" name="search" aria-label="Buscar no catálogo" placeholder="'+(S.recipeTab==='Receitas'?'Buscar receitas':'Buscar alimento na TACO')+'" value="'+esc(S.search)+'"></label>';
 html+='<div class="action-sticky">'+(S.selected.size?btn('review-selection','Adicionar '+S.selected.size+' item(ns) à refeição'):'')+(S.recipeTab==='Alimentos'?btn('new-recipe',ic('plus')+' Criar receita com selecionados','','secondary'):btn('recipe-foods',ic('plus')+' Nova receita','','secondary'))+'</div>';
 html+='<div class="list" id="mfp-catalog-rows">'+catalogRows()+'</div>';
 if(S.recipeTab==='Receitas'&&!picker&&!S.search&&S.custom.length)html+=section('Minhas fichas')+S.custom.map((r,i)=>row('book-open',r.name,'Ver ingredientes e preparo','recipe-detail',i)).join('');
 if(S.recipeTab==='Receitas'&&!picker&&!S.search)html+=section('Ficha piloto em pesquisa')+row('cooking-pot','Panqueca de banana e aveia','Rascunho · teste de preparo pendente','pilot');
 html+='<p class="smallprint">TACO 4ª ed. NEPA/UNICAMP; ovo mexido: TBCA BRC0065J. Estimativas por peso comestível. Receitas pessoais calculadas pelos ingredientes. Fichas oficiais ainda em curadoria.</p>';
 return html;
}
function exercise(){
 return title('Exercícios','Escolha uma categoria')+plans.map((p,i)=>'<button class="exercise-card '+(i<2?'photo-card':'')+' '+p.style+' cursor-interaction" data-action="plan" data-value="'+i+'">'+(i<2?'<img src="/editorial/'+(i===0?'home-workout':'gym')+'.webp" alt="">':'')+'<div class="text-group"><strong>'+esc(p.name)+'</strong><span class="meta">'+esc(p.desc)+'</span><span class="meta">Ver exercícios '+ic('chevron-right')+'</span></div>'+(i<2?'':'<span class="exercise-symbol">'+ic(p.icon)+'</span>')+'</button>').join('')+(S.active?btn('workout-resume','Retomar treino','','secondary'):'')+section('Histórico de sessões')+entries(S.workouts,'workouts')+'<p class="smallprint">Categorias de registro; planos e vídeos em curadoria. Utilize os exercícios orientados ao seu caso.</p>';
}
function settings(){
 return title('Configurações')+row('smartphone','Instalar aplicativo','Adicionar à tela inicial','install')+row('calendar-clock','Lembretes','Agenda local · sem push nesta versão','home-panel','reminders')+((S.mealPlanVersions.length||S.mealRepeatVersions.length)?row('calendar-days','Histórico das repetições','Consultar revisões da alimentação','plan-history'):'')+row('shield-check','Privacidade','Dados e controle','privacy')+row('info','Sobre o MyFitPenPal','Versão de desenvolvimento','about');
}
const editable=['dose','reminders','appointments','measurements','symptoms','notes'];
const editButton=(kind,i)=>editable.includes(kind)?'<button class="trash" type="button" data-action="edit" data-value="'+kind+':'+i+'" aria-label="Editar">'+ic('pencil')+'</button>':'';
const entries=(data,kind)=>data.length?data.map((x,i)=>'<div class="list-row"><span class="text-group"><strong>'+esc(x.name||x.type||x.part||'Aplicação')+'</strong>'+meta([x.date?dateFormat(x.date):'',x.time||'',x.value?x.value+' '+(x.unit||''):'',x.level||'',x.note||'',x.series?x.series.length+' série(s)':''].filter(Boolean).join(' · '))+'</span>'+editButton(kind,i)+'<button class="trash" type="button" data-action="delete" data-value="'+kind+':'+i+'" aria-label="Excluir">'+ic('trash-2')+'</button></div>').join(''):empty('Nenhum registro ainda.');
function detail(p){
 const special=planUIInstance.detail(p)??bodyUI.detail(p);if(special!==null)return special;
 if(p==='edit-record'){
 const {kind,i}=S.edit,x=S[kind][i];let content='';
 const date=field('Data','date','date',x.date||today);const time=field('Horário','time','time',x.time||'09:00');
 if(kind==='dose')content=date+time+field('Medicamento (informado por você)','name','text',x.name);
 if(kind==='reminders')content=select('Tipo','type',['Aplicação','Consulta','Hidratação','Outro'],['Aplicação','Consulta','Hidratação','Outro'].indexOf(x.type))+date+time;
 if(kind==='appointments')content=field('Título','name','text',x.name)+date+time;
 if(kind==='measurements')content=field('Valor ('+x.unit+')','value','text',x.value)+date;
 if(kind==='symptoms')content=select('Sintoma','type',['Enjoo','Constipação','Diarreia','Sensação de estômago cheio','Refluxo','Outro'],['Enjoo','Constipação','Diarreia','Sensação de estômago cheio','Refluxo','Outro'].indexOf(x.type))+select('Intensidade','level',['Leve','Moderada','Intensa'],['Leve','Moderada','Intensa'].indexOf(x.level))+date;
 if(['dose','symptoms','notes'].includes(kind))content+='<label class="field">Anotação<textarea name="note" rows="3">'+esc(x.note||'')+'</textarea></label>';
 return back('Voltar')+title('Editar registro')+form('edit-record',content,'Salvar alterações');
 }

 if(p==='recipe-detail'){const r=S.custom[S.recipeDetail];return back('Receitas')+title(r.name)+ '<div class="mfp-card recipe-detail"><h2>Ingredientes</h2>'+r.ingredients.map(i=>'<p>'+esc(getFood(i.id)?.name)+' · '+format(i.grams)+' g</p>').join('')+'<h2>Preparo</h2><p>'+esc(r.method||'Sem instruções registradas')+'</p><p class="meta">Rendimento: '+format(r.yield)+' porção(ões) · '+format(r.nutrition.energy_kcal/r.yield,0)+' kcal/porção</p></div>'+btn('delete-recipe','Excluir receita','','secondary');}
 if(p==='pilot')return back('Receitas')+title('Panqueca de banana e aveia','Ficha piloto CM01 · não validada para publicação')+'<div class="mfp-card recipe-detail"><h2>Ingredientes do lote de teste</h2><p>80 g banana prata sem casca<br>50 g ovo sem casca<br>20 g aveia em flocos</p><h2>Preparo em teste</h2><p>Amassar a banana, misturar com ovo e aveia e cozinhar em frigideira antiaderente até o ovo estar totalmente cozido. Rendimento e necessidade de untar ainda não medidos.</p><p class="meta">Estimativa do lote: '+format(totals([182,489,7].map((id,i)=>({nutrition:calculate(getFood('a'+id),[80,50,20][i])}))).energy_kcal,1)+' kcal. Não é uma porção recomendada. Contém ovo; verificar glúten no rótulo da aveia.</p><p class="meta">Fonte de técnica: Alece, p.14. Valores do catálogo TACO. Consulta e teste documental RD04-C.</p></div>';
 if(p==='picker')return recipes(true);
 if(p==='meal-detail'){
 const items=(kind)=>S[kind].map((x,i)=>({x,i})).filter(({x})=>x.date===S.date&&x.meal===S.meal).map(({x,i})=>'<div class="list-row"><span class="text-group"><strong>'+esc(x.name)+'</strong>'+meta(x.qty?format(Number(x.qty))+' '+x.unit+' · '+format(x.nutrition.energy_kcal,0)+' kcal':'Sem quantidade')+(planUIInstance.hasRepeat(x)?'<span class="tag">Recorrente</span>':'')+'</span><button class="trash" data-action="edit-meal" data-value="'+kind+':'+i+'" aria-label="Editar quantidade">'+ic('pencil')+'</button>'+(kind==='planned'?'<button class="trash" data-action="consume-planned" data-value="'+i+'" aria-label="Registrar como consumido">'+ic('check')+'</button>':'')+'<button class="trash" data-action="delete-meal" data-value="'+kind+':'+i+'" aria-label="Remover item">'+ic('trash-2')+'</button></div>').join('')||empty('Nenhum item.');
 const rec=planUIInstance.forDate(S.date).filter(x=>x.meal===S.meal);
 const recurringRows=rec.map(x=>'<div class="list-row recurring-row"><span class="text-group"><strong>'+esc(x.name)+'</strong>'+meta(format(x.qty)+' '+x.unit+' · '+format(x.nutrition.energy_kcal,0)+' kcal')+'<span class="tag">Recorrente</span></span><button type="button" class="trash" data-action="plan-occurrence-edit" data-value="'+esc(x.id)+'" aria-label="Editar repetição">'+ic('pencil')+'</button><button type="button" class="trash" data-action="plan-occurrence-consume" data-value="'+esc(x.id)+'" aria-label="Registrar recorrente como consumido">'+ic('check')+'</button><button type="button" class="trash" data-action="plan-occurrence-skip" data-value="'+esc(x.id)+'" aria-label="Remover alimento repetido">'+ic('trash-2')+'</button></div>').join('');
 return back('Dieta')+title(meals[S.meal],dateLabel(S.date))+section('Planejado')+recurringRows+(rec.length&&!S.planned.some(x=>x.date===S.date&&x.meal===S.meal)?'':items('planned'))+planUIInstance.skipped(S.date).filter(x=>x.meal===S.meal).map(x=>'<div class="list-row"><span class="text-group"><strong>'+esc(x.name)+'</strong>'+meta('Removido neste dia')+'</span>'+btn('plan-occurrence-restore','Restaurar',x.id,'action-text')+'</div>').join('')+section('Consumido')+items('consumed')+btn('open-picker',ic('plus')+' Adicionar alimento ou receita')+'<p class="smallprint">Marque como consumido somente o que realmente registrou.</p>';
 }
 if(p==='context'){
 const c=contexts[S.context];return back('Sugestões')+title(c.title,'Coleção em curadoria')+'<div class="detail-hint">Ainda não há sugestões revisadas para este contexto. Não altere sua alimentação com base em um cardápio automático. Converse com sua equipe de saúde se tiver sintomas persistentes ou dificuldade em comer ou beber.</div>'+btn('nav','Consultar catálogo de alimentos','recipes','secondary');
 }
 if(p==='review-selection'){
 const picked=[...recipeData,...foodData,...S.custom].filter(x=>S.selected.has(x.id));
 const plannedDate=S.source==='picker'?S.date:today;
 return back('Catálogo')+title('Adicionar à refeição')+form('meal-add',picked.map(x=>'<div class="text-group"><strong>'+esc(x.name)+'</strong>'+field(x.id.startsWith('a')?'Quantidade (g)':'Quantidade (porções)','qty-'+x.id,'number',x.id.startsWith('a')?'100':'1')+'</div>').join('')+select('Refeição','meal',meals,S.source==='picker'?S.meal:0)+'<input type="hidden" name="planned-date" value="'+esc(plannedDate)+'">'+toggleField('consumed','Consumido','consumption-date')+'<p class="meta" id="planned-date-label">Planejado para '+esc(dateLabel(plannedDate))+'</p><div id="consumption-date" class="meal-disclosure" hidden><label class="field">Data do consumo<input name="date" type="date" max="'+today+'" value="'+esc(plannedDate>today?today:plannedDate)+'" required disabled></label></div>'+toggleField('repeat','Repetir outros dias','meal-repeat-days')+'<div id="meal-repeat-days" class="meal-disclosure" hidden>'+weekField()+'<p class="meta" id="repeat-start-label"></p></div>','Salvar na Dieta');
 }
 if(p==='new-recipe'){
 const picked=foodData.filter(x=>S.selected.has(x.id));
 return back('Catálogo')+title('Nova receita')+form('recipe-add',field('Nome','name','text','','Nome da receita')+picked.map(x=>'<div class="text-group"><strong>'+esc(x.name)+'</strong>'+field('Quantidade do ingrediente (g)','grams-'+x.id,'number','100')+'</div>').join('')+field('Rendimento total (porções)','yield','number','1')+'<label class="field">Modo de preparo (opcional)<textarea name="method" rows="3"></textarea></label>','Salvar receita');
 }
 if(p==='plan'){
 const plan=plans[S.plan];return back('Exercícios')+title(plan.name,plan.desc)+'<div class="list">'+plan.ex.map((e,i)=>row('dumbbell',e,'Ver execução','exercise-detail',i)).join('')+'</div>'+btn('workout-start','Registrar minha sessão')+'<p class="smallprint">Registre apenas exercícios que você já conhece ou que seu profissional orientou. Sem prescrição de carga, séries ou repetições.</p>';
 }
 if(p==='exercise-detail'||p==='workout'){
 const plan=plans[S.plan],e=plan.ex[S.exercise],isActive=p==='workout';
 const key=S.plan+':'+S.exercise;
 const rows=Array.from({length:2},(_,i)=>{let id=key+':'+i,v=S.seriesValues[id]||{load:'',reps:''};return '<div class="series-row"><span>'+(i+1)+'</span><input inputmode="decimal" aria-label="Carga da série '+(i+1)+'" data-series="'+id+'" data-field="load" value="'+esc(v.load)+'" placeholder="—"><input inputmode="numeric" aria-label="Repetições da série '+(i+1)+'" data-series="'+id+'" data-field="reps" value="'+esc(v.reps)+'" placeholder="—"><button data-action="series" data-value="'+id+'" aria-label="Concluir série '+(i+1)+'" aria-pressed="'+S.done.has(id)+'">'+ic('check')+'</button></div>';}).join('');
 return back('Plano')+title(e,isActive?'Registro de execução':plan.name)+'<div class="video-frame"><button type="button" data-action="video-info" aria-label="Vídeo de demonstração">'+ic('play')+'</button><span class="meta">Demonstração em curadoria</span></div>'+(isActive?'<div class="mfp-card"><h2>Registrar execução</h2><div class="series-row meta"><span>Série</span><span>kg</span><span>Reps</span><span></span></div>'+rows+'</div><div class="inline-row">'+btn('exercise-next','Próximo exercício','','secondary')+btn('workout-finish','Finalizar','','primary mfp-primary-inline')+'</div>':btn('workout-start','Registrar minha sessão'))+'<p class="smallprint">O vídeo ainda não foi selecionado. A interface será integrada ao player autorizado após curadoria.</p>';
 }
 if(p==='workout-summary')return back('Exercícios')+title('Sessão concluída')+'<div class="mfp-card"><h2>'+esc(plans[S.plan].name)+'</h2><p class="large-number">'+S.done.size+' série(s)</p>'+meta('Registro neste dispositivo')+'</div>'+btn('nav','Voltar aos exercícios','exercise');
 if(p==='dose')return back('Home')+title('Registrar aplicação','Registre apenas o que já realizou.')+form('dose',field('Data','date','date',today)+field('Horário','time','time','08:00')+field('Medicamento (informado por você)','name','text','','Nome')+'<label class="field">Observação opcional<textarea name="note" rows="2"></textarea></label>','Registrar')+section('Histórico')+entries(S.dose,'dose');
 if(p==='reminders')return back('Home')+title('Lembretes',S.reminders.length+' ativo(s)')+btn('home-panel',ic('plus')+' Novo lembrete','reminder-add')+entries(S.reminders,'reminders');
 if(p==='reminder-add')return back('Lembretes')+title('Novo lembrete','Horário escolhido por você')+form('reminder',select('Tipo','type',['Aplicação','Consulta','Hidratação','Outro'])+field('Data','date','date',today)+field('Horário','time','time','09:00'),'Salvar lembrete')+'<p class="smallprint">Seu lembrete aparece na agenda local. Notificações push ainda não estão disponíveis. Siga o calendário prescrito por seu profissional.</p>';
 if(p==='appointments')return back('Home')+title('Compromissos','Hoje e próximos')+btn('home-panel',ic('plus')+' Novo compromisso','appointment-add')+entries(S.appointments,'appointments');
 if(p==='appointment-add')return back('Agenda')+title('Novo compromisso')+form('appointment',field('Título','name','text','','Ex.: Consulta nutricional')+field('Data','date','date',today)+field('Horário','time','time','09:00'),'Salvar compromisso');
 if(p==='measure-add')return back('Peso')+title('Registrar peso')+form('measure',field('Valor (kg)','value','number','','Ex.: 80,0')+field('Data','date','date',today),'Registrar');
 if(p==='symptoms')return back('Home')+title('Diário de sintomas')+btn('home-panel',ic('plus')+' Novo registro','symptom-add')+entries(S.symptoms,'symptoms')+'<div class="detail-hint">Dor abdominal intensa e persistente: procure atendimento imediato. Sintomas persistentes: converse com sua equipe de saúde.</div>';
 if(p==='symptom-add')return back('Sintomas')+title('Como está se sentindo?')+form('symptom',select('Sintoma','type',['Enjoo','Constipação','Diarreia','Sensação de estômago cheio','Refluxo','Outro'])+select('Intensidade','level',['Leve','Moderada','Intensa'])+field('Data','date','date',today)+'<label class="field">Observação<textarea name="note" rows="2"></textarea></label>','Registrar')+'<p class="smallprint">Este registro não é uma avaliação médica.</p>';
 if(p==='care')return back('Home')+title('Cuidados','Informação e anotações pessoais')+row('utensils','Alimentação','Coleções e sugestões','go-suggestions')+row('heart-pulse','Pele e bem-estar','Conteúdo em curadoria','care-content','Pele e bem-estar')+row('dumbbell','Saúde muscular','Conteúdo em curadoria','care-content','Saúde muscular')+section('Minhas anotações')+form('note','<label class="field">Nova anotação<textarea name="note" required rows="3" placeholder="Escreva sua anotação..."></textarea></label>','Salvar anotação')+entries(S.notes,'notes');
 if(p==='care-content')return back('Cuidados')+title(S.careTopic||'Cuidados')+'<div class="mfp-card"><h2>Em curadoria</h2><p class="meta">As orientações, referências e revisão profissional serão adicionadas após o discovery.</p></div>';
 if(p==='privacy')return back('Configurações')+title('Privacidade')+'<div class="mfp-card"><p class="note-text">Seus registros ficam neste navegador. Não há conta, sincronização, envio de dados de saúde ou anúncios nesta versão. Quem tem acesso ao aparelho pode consultar registros. Limpar dados do navegador pode apagá-los.</p>'+btn('export','Exportar meus registros','','secondary')+btn('clear-demo','Apagar todos os registros','','secondary')+'</div>';
 if(p==='install')return back('Configurações')+title('Instalar aplicativo')+'<div class="mfp-card"><h2>iPhone</h2><p>Abra no Safari, toque em Compartilhar e em Adicionar à Tela de Início.</p><h2>Android</h2><p>No Chrome, abra o menu e selecione Instalar aplicativo ou Adicionar à tela inicial.</p><p class="meta">Sem loja de aplicativos. A PWA utiliza uma pequena quantidade de armazenamento local.</p>'+btn('install-native','Instalar, se disponível')+'</div>';
 if(p==='about')return back('Configurações')+title('Sobre')+'<div class="mfp-card"><h2>MyFitPenPal · V0.2</h2><p class="meta">Companheiro de rotina, não substitui atendimento profissional. Não orienta doses, esquemas ou interrupções. Recursos de curadoria ainda não disponíveis.</p><h2>Créditos e fontes</h2><p class="meta">NEPA/UNICAMP, TACO 4ª edição; catálogo derivado do The Bulbulks / brolesi/taco e TBCA BRC0065J.</p><p><a href="/licenses/taco.txt">Licença do catálogo</a> · <a href="/licenses/poppins.txt">Poppins</a> · <a href="/licenses/lucide.txt">Lucide</a> · <a href="/licenses/react-muscle-highlighter.txt">Mapa corporal</a> · <a href="/licenses/react.txt">React</a> · <a href="/editorial/credits.txt">Fotografias</a></p></div>';
 return back()+title('Minha rotina');
}
function resetSelection(){S.selected.clear();S.search='';}
function returnBack(){
 const p=S.page;
 if(planUIInstance.back(p)||bodyUI.back(p))return;
 if(p==='edit-record')show(S.edit.kind==='notes'?'care':S.edit.kind);
 else if(p==='pilot'||p==='recipe-detail')go('recipes');
 else if(p==='picker'){resetSelection();show('meal-detail');}
 else if(p==='meal-detail'){go('diet');}
 else if(p==='apply-context'){show('context');}
 else if(p==='context'){S.dietTab='Sugestões';go('diet');}
 else if(p==='review-selection')show(S.source==='picker'?'picker':null);
 else if(p==='new-recipe')show(S.source==='picker'?'picker':null);
 else if(p==='plan'||p==='workout-summary'){go('exercise');}
 else if(p==='workout'||p==='exercise-detail'){show('plan');}
 else if(p==='reminder-add')show('reminders');
 else if(p==='appointment-add')show('appointments');
 else if(p==='measure-add')show('weight');
 else if(p==='symptom-add')show('symptoms');
 else if(p==='care-content')show('care');
 else if(p==='about'||p==='privacy'||p==='install')go('settings');
 else go('home');
}
root.addEventListener('click',ev=>{
 const b=ev.target.closest('button[data-action]');if(!b||!root.contains(b))return;
 const a=b.dataset.action,v=b.dataset.value;
 if(planUIInstance.action(a,v)||bodyUI.action(a,v))return;
 if(a==='plan-occurrence-restore'){const x=planUIInstance.skipped(S.date).find(i=>i.id===v);if(x){try{const old=S.mealPlanExceptions;S.mealPlanExceptions=restoreMealOccurrence(S,x);if(!persist()){S.mealPlanExceptions=old;return}render();toast('Item restaurado neste dia.')}catch(e){toast(e.message)}}return;}
 if(a==='plan-occurrence-consume'||a==='plan-occurrence-edit'||a==='plan-occurrence-skip'){
  const x=planUIInstance.forDate(S.date).find(i=>i.id===v);if(!x)return;
  if(a==='plan-occurrence-edit'){planUIInstance.openRecord('occurrence',x);return}
  if(a==='plan-occurrence-skip'){planUIInstance.openRecord('occurrence',x,true);return}
  if(S.date>today){toast('Registre apenas consumo já realizado.');return}
  if(S.planned.some(i=>i.date===S.date&&identity(i)===identity(x))){toast('Já existe um registro avulso deste alimento. Remova-o antes de consumir a repetição.');return}
  const old=S.consumed;S.consumed=[...old,{...x,id:crypto.randomUUID()}];if(!persist()){S.consumed=old;return}render();toast('Consumo registrado.');return
 }
 if(a==='nav'){resetSelection();go(v);}
 else if(a==='pilot'){show('pilot');}
 else if(a==='recipe-detail'){S.recipeDetail=Number(v);show('recipe-detail');}
 else if(a==='delete-recipe'){if(confirm('Excluir esta receita? Registros anteriores serão preservados.')){S.custom.splice(S.recipeDetail,1);go('recipes');}}
 else if(a==='home-panel'){S.tab='home';show(v);}
 else if(a==='back')returnBack();
 else if(a==='diet-tab'){S.dietTab=v;go('diet');}
 else if(a==='recipe-tab'){S.recipeTab=v;S.search='';render();}
 else if(a==='recipe-foods'){S.recipeTab='Alimentos';S.search='';render();toast('Selecione os ingredientes da sua receita.');}
 else if(a==='context'){S.context=+v;show('context');}
 
 
 else if(a==='go-suggestions'){S.dietTab='Sugestões';go('diet');}
 else if(a==='date'){let d=new Date(S.date+'T12:00:00');d.setDate(d.getDate()+Number(v));S.date=localDate(d);render();}
 else if(a==='meal'){S.meal=+v;show('meal-detail');}
 else if(a==='open-picker'){S.source='picker';S.recipeTab='Receitas';resetSelection();show('picker');}
 else if(a==='choose'){S.selected.has(v)?S.selected.delete(v):S.selected.add(v);render();}
 else if(a==='review-selection'){if(S.selected.size){S.source=S.page==='picker'?'picker':'recipes';show('review-selection');}}
 else if(a==='new-recipe'){if(!foodData.some(x=>S.selected.has(x.id))){toast('Selecione pelo menos um alimento.');return;}S.source=S.page==='picker'?'picker':'recipes';show('new-recipe');}
 else if(a==='plan'){S.plan=+v;S.exercise=0;show('plan');}
 else if(a==='exercise-detail'){S.exercise=+v;show('exercise-detail');}
 else if(a==='workout-start'){S.active=true;S.done.clear();S.seriesValues={};show('workout');}
 else if(a==='workout-resume'){show('workout');}
 else if(a==='exercise-next'){S.exercise=(S.exercise+1)%plans[S.plan].ex.length;show('workout');}
 else if(a==='series'){if(!S.done.has(v)&&!positive(S.seriesValues[v]?.reps)){toast('Informe as repetições realizadas.');return;}S.done.has(v)?S.done.delete(v):S.done.add(v);render();}
 else if(a==='workout-finish'){S.workouts.push({name:plans[S.plan].name,date:today,series:[...S.done].map(k=>({exercise:plans[S.plan].ex[Number(k.split(':')[1])],...S.seriesValues[k]}))});S.active=false;show('workout-summary');}
 else if(a==='video-info'){toast('Vídeo em curadoria; sem mídia validada nesta versão.');}
 else if(a==='consume-planned'){if(S.date>today){toast('Registre apenas consumo já realizado.');return;}const item=S.planned[+v];if(item){if(planUIInstance.forDate(item.date).some(x=>identity(x)===identity(item))){toast('Este alimento também está na repetição. Remova o registro avulso antes de consumir.');return}const p=S.planned,c=S.consumed;S.planned=p.filter((x,i)=>i!==+v);S.consumed=[...c,item];if(!persist()){S.planned=p;S.consumed=c;return;}render();toast('Consumo registrado.');}}
 else if(a==='care-content'){S.careTopic=v;show('care-content');}
 else if(['privacy','about','install'].includes(a))show(a);
 else if(a==='install-native'){if(installPrompt){installPrompt.prompt();installPrompt=null}else toast('Use o menu do navegador para instalar.');}
 else if(a==='export'){const data=Object.fromEntries(persisted.map(k=>[k,S[k]]));const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='MyFitPenPal-registros.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 else if(a==='edit-meal'||a==='delete-meal'){const [kind,i]=v.split(':');const x=S[kind]?.[+i];if(x)planUIInstance.openRecord(kind,x,a==='delete-meal');}
 else if(a==='edit'){const [kind,i]=v.split(':');S.edit={kind,i:Number(i)};show('edit-record');}
 else if(a==='delete'){if(!confirm('Remover este registro?'))return;const [k,i]=v.split(':');if(persisted.includes(k))S[k].splice(+i,1);render();toast('Registro removido.');}
 else if(a==='clear-demo'){if(!confirm('Apagar todos os registros deste aparelho? Esta ação não pode ser desfeita.'))return;persisted.forEach(k=>S[k]=[]);S.active=false;S.done.clear();S.seriesValues={};resetSelection();render();toast('Registros apagados.');}
});
root.addEventListener('input',ev=>{
 const el=ev.target;
 if(el.name==='search'){
  S.search=el.value; const list=root.querySelector('#mfp-catalog-rows');if(list){list.innerHTML=catalogRows();refreshIcons();}
 }else if(el.dataset.series){let k=el.dataset.series;S.seriesValues[k]??={};S.seriesValues[k][el.dataset.field]=el.value;}
});
root.addEventListener('change',ev=>{
 const el=ev.target,n=el.name,f=el.closest('form[data-form]');
 if(f&&planUIInstance.change(f,el))return;
 if(f?.dataset.form==='meal-add'){
  if(n==='consumed'){
   setDisclosure(f,'consumption-date',el.checked);
   f.querySelector('#planned-date-label').hidden=el.checked;
  }
  if(n==='repeat')setDisclosure(f,'meal-repeat-days',el.checked);
  if(f.elements.repeat.checked){
   const date=f.elements.consumed.checked?f.elements.date.value:f.elements['planned-date'].value;
   try{const d=mealEffective(S,{meal:+f.elements.meal.value,today,sourceDate:date});f.querySelector('#repeat-start-label').textContent='Próximas refeições planejadas a partir de '+dateFormat(d)}catch{f.querySelector('#repeat-start-label').textContent='Selecione uma data válida.'}
  }
  return;
 }
 if(n&&n.startsWith('pref-')){S.preferences[n.slice(5)]=el.checked;toast('Preferência atualizada (demo).');}
});
root.addEventListener('submit',ev=>{
 const f=ev.target.closest('form[data-form]');if(!f)return;ev.preventDefault();
 const F=Object.fromEntries(new FormData(f)),kind=f.dataset.form;
 if(planUIInstance.submit(kind,F,f)||bodyUI.submit(kind,F))return;

 if(kind==='edit-record'){
 const {kind:k,i}=S.edit,prev=S[k][i],x={...prev,...F};
 if(k==='reminders')x.type=['Aplicação','Consulta','Hidratação','Outro'][+F.type];
 if(k==='symptoms'){x.type=['Enjoo','Constipação','Diarreia','Sensação de estômago cheio','Refluxo','Outro'][+F.type];x.level=['Leve','Moderada','Intensa'][+F.level]}
 if(k==='measurements'){if(F.date>today){toast('Informe uma data já ocorrida.');return;}const n=positive(F.value);if(!n){toast('Informe uma medida válida.');return;}x.value=String(n).replace('.',',')}
 if(k==='dose'&&(F.date>today||(F.date===today&&F.time>new Date().toTimeString().slice(0,5)))){toast('Registre apenas aplicações já realizadas.');return;}
 S[k][i]=x;show(k==='notes'?'care':k);
 }

 else if(kind==='dose'){if(F.date>today||(F.date===today&&F.time>new Date().toTimeString().slice(0,5))){toast('Registre somente aplicações já realizadas.');return;}S.dose.push(F);go('home');}
 else if(kind==='reminder'){S.reminders.push({type:['Aplicação','Consulta','Hidratação','Outro'][+F.type],date:F.date,time:F.time});show('reminders');}
 else if(kind==='appointment'){S.appointments.push(F);show('appointments');}
 else if(kind==='measure'){
 const value=Number(String(F.value).replace(',','.'));if(!Number.isFinite(value)||value<=0){toast('Informe uma medida válida.');return;}
 if(F.date>today){toast('Informe uma data já ocorrida.');return;}S.measurements.push({part:'Peso',unit:'kg',value:String(value).replace('.',','),date:F.date});show('weight');
 }else if(kind==='symptom'){S.symptoms.push({type:['Enjoo','Constipação','Diarreia','Sensação de estômago cheio','Refluxo','Outro'][+F.type],level:['Leve','Moderada','Intensa'][+F.level],date:F.date,note:F.note});show('symptoms');}
 else if(kind==='note'){if(!F.note.trim())return;S.notes.push({name:'Anotação',date:today,note:F.note});show('care');}
 else if(kind==='meal-add'){
  try{
   const consumed=F.consumed==='on',repeat=F.repeat==='on',date=consumed?F.date:F['planned-date'],meal=+F.meal;
   const chosen=[...recipeData,...foodData,...S.custom].filter(x=>S.selected.has(x.id));
   const items=chosen.map(x=>{const qty=positive(F['qty-'+x.id]);if(!qty)throw Error('Informe quantidades válidas.');return {id:crypto.randomUUID(),sourceId:x.id,name:x.name,meal,qty,unit:x.id.startsWith('a')?'g':'porção',nutrition:calculate(x,qty)}});
   if(consumed&&S.consumed.some(x=>x.date===date&&items.some(i=>identity(i)===identity(x)))&&!confirm('Já existe consumo de um dos alimentos nesta refeição. Registrar outra porção?'))return;
   const result=registerMeal(S,{date,today,meal,items,consumed,repeat,days:selectedDays(f)});
   const keys=['planned','consumed','mealPlanExceptions','mealRepeatVersions'],prior=Object.fromEntries(keys.map(k=>[k,S[k]]));
   keys.forEach(k=>S[k]=result[k]);
   if(!persist()){Object.assign(S,prior);return;}
   S.date=date;S.meal=meal;S.dietTab='Dieta';resetSelection();go('diet','meal-detail');
   toast(repeat?'Registro salvo. Repetição a partir de '+dateFormat(result.effective):consumed?'Consumo registrado.':'Refeição planejada.');
   return;
  }catch(e){toast(e.message);return;}
 }
 else if(kind==='recipe-add'){try{S.custom.push(makeRecipe(F.name,foodData.filter(x=>S.selected.has(x.id)).map(x=>({id:x.id,grams:positive(F['grams-'+x.id])})),F.yield,F.method));resetSelection();S.recipeTab='Receitas';if(S.source==='picker')show('picker');else go('recipes')}catch(e){toast(e.message);return}}

 if(!storageWarning)toast('Registro salvo neste dispositivo.');
});
let installPrompt=null;window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event});
render();
if(import.meta.env.PROD&&'serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js').catch(()=>toast('Modo offline indisponível neste navegador.'))}
})();
