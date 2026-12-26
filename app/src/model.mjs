import {foodCatalog,searchFoodCatalog} from './diet-food-catalog.mjs';
export const nutrients=['energy_kcal','protein_g','carbs_g','fat_g'];
export const foods=foodCatalog.map(f=>({...f,id:'a'+f.id,kind:f.category,icon:'utensils'}));
export const getFood=id=>foods.find(f=>f.id===id);
export const searchFoods=(query)=>searchFoodCatalog(query).map(f=>getFood('a'+f.id));
export const zero=()=>Object.fromEntries(nutrients.map(k=>[k,0]));
export function positive(value){const n=Number(String(value).replace(',','.'));return Number.isFinite(n)&&n>0&&n<=100000?n:null;}
export function totals(entries){return entries.reduce((sum,e)=>{for(const k of nutrients)sum[k]+=Number(e.nutrition?.[k]??0);return sum},zero())}
export function calculate(item, amount){
 if(!positive(amount))throw new Error('Quantidade inválida');
 const basis=item.id.startsWith('a')?100:item.yield;
 if(!positive(basis))throw new Error('Rendimento inválido');
 const source=item.id.startsWith('a')?item:item.nutrition;
 return Object.fromEntries(nutrients.map(k=>[k,Number(source[k])*amount/basis]));
}
export function makeRecipe(name,ingredients,yieldCount,method=''){
 const title=String(name??'').trim(),yieldValue=positive(yieldCount);
 if(!title||!yieldValue||!Array.isArray(ingredients)||!ingredients.length)throw new Error('Informe ingredientes, nome e rendimento.');
 const seen=new Set(),normalized=ingredients.map(i=>{const f=getFood(i.id),grams=positive(i.grams);if(!f||!grams||seen.has(i.id))throw new Error('Confira os ingredientes e as quantidades.');seen.add(i.id);return {id:i.id,grams}});
 const entries=normalized.map(i=>({nutrition:calculate(getFood(i.id),i.grams)}));
 return {id:'r-'+crypto.randomUUID(),name:title.slice(0,160),kind:'Receita pessoal',icon:'cooking-pot',ingredients:normalized,yield:yieldValue,method:String(method??'').trim().slice(0,4000),nutrition:totals(entries)};
}
export const format=(n,digits=1)=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:digits}).format(n);
export const storageKey='myfitpenpal:v1';
export const persisted=['dose','reminders','appointments','measurements','symptoms','notes','planned','consumed','custom','workouts','bodyMeasurements','mealPlanVersions','mealRepeatVersions','mealPlanExceptions','applicationSchedules','supplements','preferences','workoutDraft','trainingRoutines'];
export function loadState(storage){try{const data=JSON.parse(storage.getItem(storageKey)||'{}');return Object.fromEntries(persisted.filter(k=>k==='preferences'?data[k]&&typeof data[k]==='object'&&!Array.isArray(data[k]):k==='workoutDraft'?data[k]===null||(data[k]&&typeof data[k]==='object'&&!Array.isArray(data[k])&&Array.isArray(data[k].series)&&Array.isArray(data[k].exercises)):Array.isArray(data[k])).map(k=>[k,data[k]]))}catch{return{}}}
export function saveState(storage,state){storage.setItem(storageKey,JSON.stringify(Object.fromEntries(persisted.map(k=>[k,state[k]]))))}
export function sanitizePersistedState(raw){
 const src=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
 const out={};
 for(const k of persisted){
  const v=src[k];
  if(k==='preferences'){
   out[k]=v&&typeof v==='object'&&!Array.isArray(v)?v:{};
  }else if(k==='workoutDraft'){
   out[k]=v&&typeof v==='object'&&!Array.isArray(v)&&Array.isArray(v.series)&&Array.isArray(v.exercises)?v:null;
  }else{
   out[k]=Array.isArray(v)?v:[];
  }
 }
 return out;
}
export function hasMeaningfulLocalData(state){
 const clean=sanitizePersistedState(state);
 for(const k of persisted){
  if(k==='preferences'){
   for(const [pk,pv] of Object.entries(clean.preferences)){
    if(pk==='applicationsEnabled'&&pv===true)continue;
    if(pv!==undefined&&pv!==null)return true;
   }
  }else if(k==='workoutDraft'){
   if(clean.workoutDraft!==null)return true;
  }else if(clean[k].length>0){
   return true;
  }
 }
 return false;
}
