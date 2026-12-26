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
 if(!name.trim()||!positive(yieldCount)||!ingredients.length)throw new Error('Informe ingredientes, nome e rendimento.');
 const entries=ingredients.map(i=>{let f=getFood(i.id);if(!f||!positive(i.grams))throw new Error('Ingrediente inválido');return {nutrition:calculate(f,i.grams)}});
 return {id:'r-'+crypto.randomUUID(),name:name.trim(),kind:'Receita pessoal',icon:'cooking-pot',ingredients,yield:Number(yieldCount),method,nutrition:totals(entries)};
}
export const format=(n,digits=1)=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:digits}).format(n);
export const storageKey='myfitpenpal:v1';
export const persisted=['dose','reminders','appointments','measurements','symptoms','notes','planned','consumed','custom','workouts','bodyMeasurements','mealPlanVersions','mealRepeatVersions','mealPlanExceptions','applicationSchedules','supplements','preferences'];
export function loadState(storage){try{const data=JSON.parse(storage.getItem(storageKey)||'{}');return Object.fromEntries(persisted.filter(k=>k==='preferences'?data[k]&&typeof data[k]==='object'&&!Array.isArray(data[k]):Array.isArray(data[k])).map(k=>[k,data[k]]))}catch{return{}}}
export function saveState(storage,state){storage.setItem(storageKey,JSON.stringify(Object.fromEntries(persisted.map(k=>[k,state[k]]))))}
