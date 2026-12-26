import {getFood,searchFoods,makeRecipe,format} from './model.mjs';
import {removeById,replaceById} from './personal-records.mjs';

export function recipeUI({S,esc,ic,btn,back,title,meta,field,form,section,empty,show,go,toast,commitPatch,resetSelection}){
 const api={};
 const current=()=>S.custom.find(x=>x.id===S.recipeDetail);
 const editDraft=()=>S.recipeDraft;
 const searchResults=()=>searchFoods(S.ingredientSearch||'').slice(0,80);
 const ingredientRows=()=>searchResults().map(x=>'<button class="list-row" data-action="recipe-ingredient-toggle" data-value="'+esc(x.id)+'" aria-pressed="'+S.ingredientSelection.has(x.id)+'"><span class="recipe-art">'+ic(x.icon)+'</span><span class="text-group"><strong>'+esc(x.name)+'</strong>'+meta(format(x.energy_kcal,0)+' kcal / 100 g')+'</span><span class="check-circle">'+ic('check')+'</span></button>').join('')||empty('Nenhum alimento encontrado.');
 const start=(r=null,source=S.source)=>{
  const ingredients=r?r.ingredients.map(i=>({...i,grams:String(i.grams)})):[...S.selected].filter(id=>getFood(id)).map(id=>({id,grams:'100'}));
  S.recipeDraft={id:r?.id||null,name:r?.name||'',ingredients,yield:String(r?.yield||1),method:r?.method||'',source};show('recipe-editor');
 };
 const leave=()=>{const d=editDraft();if(!d)return go('recipes');if(d.id){S.recipeDetail=d.id;show('recipe-detail')}else show(d.source==='picker'?'picker':null);S.recipeDraft=null;};
 api.detail=p=>{
  if(p==='recipe-detail'){
   const r=current();if(!r)return back('Receitas')+title('Receita indisponível');
   return back('Receitas')+title(r.name)+'<div class="mfp-card recipe-detail"><h2>Ingredientes</h2>'+r.ingredients.map(i=>'<p>'+esc(getFood(i.id)?.name||'Ingrediente indisponível')+' · '+format(i.grams)+' g</p>').join('')+'<h2>Preparo</h2><p>'+esc(r.method||'Sem instruções registradas')+'</p><p class="meta">Rendimento: '+format(r.yield)+' porção(ões) · '+format(r.nutrition.energy_kcal/r.yield,0)+' kcal/porção</p></div>'+btn('recipe-edit',ic('pencil')+' Editar receita',r.id,'primary')+btn('recipe-delete','Excluir receita',r.id,'secondary');
  }
  if(p==='recipe-editor'){
   const d=editDraft();if(!d)return back('Receitas')+title('Receita indisponível');
   return back(d.id?'Receita':'Catálogo')+title(d.id?'Editar receita':'Nova receita')+form('recipe-save',field('Nome','name','text',d.name,'Nome da receita')+section('Ingredientes',btn('recipe-ingredients','Adicionar','','action-text'))+(d.ingredients.map(i=>'<div class="recipe-ingredient"><div class="section-head"><strong>'+esc(getFood(i.id)?.name||'Ingrediente indisponível')+'</strong><button type="button" class="trash" data-action="recipe-ingredient-remove" data-value="'+esc(i.id)+'" aria-label="Remover ingrediente '+esc(getFood(i.id)?.name||'')+'">'+ic('trash-2')+'</button></div>'+field('Quantidade do ingrediente (g)','grams-'+i.id,'number',i.grams)+'</div>').join('')||empty('Adicione pelo menos um ingrediente.'))+field('Rendimento total (porções)','yield','number',d.yield)+'<label class="field">Modo de preparo (opcional)<textarea name="method" rows="3">'+esc(d.method)+'</textarea></label>'+(d.id?'<p class="smallprint">Esta edição altera sua ficha. Refeições já registradas e repetições existentes mantêm a composição salva.</p>':''),d.id?'Salvar alterações':'Salvar receita');
  }
  if(p==='recipe-ingredients'){
   return back('Receita')+title('Adicionar ingredientes')+'<label class="search">'+ic('search')+'<input type="search" name="ingredient-search" aria-label="Buscar ingrediente" placeholder="Buscar na TACO" value="'+esc(S.ingredientSearch)+'"></label>'+btn('recipe-ingredient-add','Adicionar selecionados')+'<div class="list" id="ingredient-results">'+ingredientRows()+'</div>';
  }
  if(p==='recipe-delete-confirm'){
   const r=current();return back('Receita')+title('Excluir receita',r?.name||'')+'<div class="mfp-card">'+meta('A ficha será removida da biblioteca. Refeições e repetições já registradas serão preservadas.')+btn('recipe-delete-confirm','Excluir','','danger')+btn('back','Cancelar','','secondary')+'</div>';
  }
  return null;
 };
 api.action=(a,v)=>{
  if(a==='recipe-detail'){S.recipeDetail=v;show('recipe-detail');return true}
  if(a==='recipe-edit'){const r=S.custom.find(x=>x.id===v);if(r)start(r,'recipes');else toast('Receita não encontrada.');return true}
  if(a==='new-recipe'){if(![...S.selected].some(id=>getFood(id))){toast('Selecione pelo menos um alimento.');return true}S.source=S.page==='picker'?'picker':'recipes';start();return true}
  if(a==='recipe-ingredients'){S.ingredientSearch='';S.ingredientSelection=new Set();show('recipe-ingredients');return true}
  if(a==='recipe-ingredient-toggle'){if(!getFood(v))return true;S.ingredientSelection.has(v)?S.ingredientSelection.delete(v):S.ingredientSelection.add(v);show('recipe-ingredients');return true}
  if(a==='recipe-ingredient-add'){
   if(!S.ingredientSelection.size){toast('Selecione pelo menos um ingrediente.');return true}
   const d=editDraft();for(const id of S.ingredientSelection)if(!d.ingredients.some(i=>i.id===id))d.ingredients.push({id,grams:'100'});
   show('recipe-editor');return true;
  }
  if(a==='recipe-ingredient-remove'){const d=editDraft();d.ingredients=d.ingredients.filter(i=>i.id!==v);show('recipe-editor');return true}
  if(a==='recipe-delete'){S.recipeDetail=v;show('recipe-delete-confirm');return true}
  if(a==='recipe-delete-confirm'){
   try{if(commitPatch({custom:removeById(S.custom,S.recipeDetail)})){S.selected.delete(S.recipeDetail);go('recipes');toast('Receita excluída.')}}catch(e){toast(e.message)}return true;
  }
  return false;
 };
 api.input=el=>{
  if(el.name==='ingredient-search'){S.ingredientSearch=el.value;const results=document.getElementById('ingredient-results');if(results){results.innerHTML=ingredientRows();return 'icons'}return true}
  if(el.form?.dataset.form!=='recipe-save')return false;
  const d=editDraft();if(['name','yield','method'].includes(el.name))d[el.name]=el.value;
  else if(el.name.startsWith('grams-')){const i=d.ingredients.find(x=>x.id===el.name.slice(6));if(i)i.grams=el.value;}
  return true;
 };
 api.submit=(kind,F)=>{
  if(kind!=='recipe-save')return false;
  try{
   const d=editDraft(),old=d.id&&S.custom.find(x=>x.id===d.id);if(d.id&&!old)throw Error('A receita não está mais disponível.');
   const created=makeRecipe(F.name,d.ingredients.map(i=>({id:i.id,grams:F['grams-'+i.id]})),F.yield,F.method);
   const r=old?{...created,id:old.id}:created;
   if(!commitPatch({custom:replaceById(S.custom,r)}))return true;
   if(old){S.recipeDetail=r.id;show('recipe-detail');toast('Receita atualizada.')}
   else{resetSelection();S.recipeTab='Receitas';if(d.source==='picker')show('picker');else go('recipes');toast('Receita salva.')}
   S.recipeDraft=null;
  }catch(e){toast(e.message)}
  return true;
 };
 api.back=p=>{
  if(p==='recipe-ingredients'){show('recipe-editor');return true}
  if(p==='recipe-editor'){leave();return true}
  if(p==='recipe-delete-confirm'){show('recipe-detail');return true}
  if(p==='recipe-detail'){go('recipes');return true}
  return false;
 };
 return api;
}
