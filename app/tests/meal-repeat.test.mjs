import test from 'node:test';
import assert from 'node:assert/strict';
import {registerMeal,projectMeals,reviseMeal,mealEffective,editMealOccurrence,daysForItem} from '../src/meal-repeat.mjs';
import {publishVersion,upsertException} from '../src/recurrence.mjs';
const today='2026-12-26',sunday='2026-12-27',monday='2026-12-28',tuesday='2026-12-29',wednesday='2026-12-30';
const rice={id:'r',sourceId:'a3',name:'Arroz',meal:2,qty:100,unit:'g',nutrition:{energy_kcal:128,protein_g:2.5,carbs_g:28.1,fat_g:.2}};
const beans={...rice,id:'b',sourceId:'a9',name:'Feijão'};
const eggs={...rice,id:'e',sourceId:'a4',name:'Ovo',meal:0};
const clean=()=>({planned:[],consumed:[],mealPlanVersions:[],mealRepeatVersions:[],mealPlanExceptions:[]});
const register=(s,items,{date=today,consumed=false,repeat=false,days=[],meal=items[0].meal}={})=>({...s,...registerMeal(s,{date,today,meal,items,consumed,repeat,days})});
const projection=(s,date)=>projectMeals(s.mealPlanVersions,s.mealRepeatVersions,s.mealPlanExceptions,s.consumed,date);

test('Four toggle combinations: source entry is explicit, future projections are never actual consumption',()=>{
 let s=register(clean(),[rice]);assert.equal(s.planned.length,1);assert.equal(s.consumed.length,0);assert.equal(s.mealRepeatVersions.length,0);
 s=register(clean(),[rice],{consumed:true,date:'2026-12-25'});assert.equal(s.consumed[0].date,'2026-12-25');assert.equal(s.mealRepeatVersions.length,0);
 s=register(clean(),[rice],{repeat:true,days:[1,3]});assert.equal(s.planned[0].date,today);assert.equal(s.consumed.length,0);assert.equal(projection(s,monday).length,1);assert.equal(projection(s,tuesday).length,0);
 s=register(clean(),[rice],{consumed:true,repeat:true,days:[1,3]});assert.equal(s.consumed.length,1);assert.equal(projection(s,monday).length,1);assert.equal(s.planned.length,0);
 assert.throws(()=>register(clean(),[rice],{consumed:true,date:sunday}),/consumo/);
 assert.throws(()=>register(clean(),[rice],{repeat:true}),/dia de repetição/);
});
test('Independent meals and ingredients on different weekdays; upsert does not duplicate or delete other rules',()=>{
 let s=register(clean(),[rice],{repeat:true,days:[1,3]});
 s=register(s,[eggs],{repeat:true,days:[2,4]});
 s=register(s,[beans],{repeat:true,days:[1,2]});
 assert.deepEqual(projection(s,monday).map(x=>x.name).sort(),['Arroz','Feijão']);
 assert.deepEqual(projection(s,tuesday).map(x=>x.name).sort(),['Feijão','Ovo']);
 s=register(s,[{...rice,qty:150,nutrition:{energy_kcal:192,protein_g:3.75,carbs_g:42.15,fat_g:.3}}],{repeat:true,days:[1]});
 assert.equal(projection(s,monday).filter(x=>x.sourceId===rice.sourceId).length,1);
 assert.equal(projection(s,monday).find(x=>x.sourceId===rice.sourceId).qty,150);
 assert.equal(projection(s,wednesday).find(x=>x.sourceId===rice.sourceId).qty,100);
 assert.equal(projection(s,tuesday).find(x=>x.sourceId===eggs.sourceId).meal,0);
});
test('Legacy plans, consumption refs and exceptions continue intact; modifying one meal inherits other foods',()=>{
 const legacy=publishVersion([],{effective:sunday,days:[1,2,3,4,5,6,7],items:[rice,beans,eggs]},{today}).versions;
 let s={...clean(),mealPlanVersions:legacy};
 const before=projection(s,sunday).find(x=>x.sourceId===rice.sourceId), consumed=projection(s,sunday).find(x=>x.sourceId===eggs.sourceId);
 s.mealPlanExceptions=upsertException([],before,'resize',70);
 s.consumed=[{...consumed,id:'was-consumed'}];
 const r=reviseMeal(s,{meal:2,today,sourceDate:today,items:[rice],days:[1],mode:'replace'});
 s.mealRepeatVersions=r.versions;
 assert.equal(r.effective,monday);
 assert.equal(projection(s,sunday).find(x=>x.sourceId===rice.sourceId).qty,70);
 assert.equal(projection(s,sunday).some(x=>x.sourceId===eggs.sourceId),false);
 assert.equal(projection(s,monday).length,3);
 assert.equal(projection(s,tuesday).some(x=>x.sourceId===rice.sourceId),false);
 assert.equal(projection(s,tuesday).some(x=>x.sourceId===eggs.sourceId),true);
 assert.equal(s.mealPlanVersions.length,1);
});
test('Edit current occurrence only vs current and future; remove future preserves unrelated foods',()=>{
 let s=register(clean(),[rice,beans],{repeat:true,days:[1,2,3]});
 let item=projection(s,monday).find(x=>x.sourceId===rice.sourceId);
 assert.deepEqual(daysForItem(s,item,today),[1,2,3]);
 let e=editMealOccurrence(s,{item,today,qty:50});s={...s,...e};
 assert.equal(projection(s,monday).find(x=>x.sourceId===rice.sourceId).qty,50);
 assert.equal(projection(s,tuesday).find(x=>x.sourceId===rice.sourceId).qty,100);
 item=projection(s,monday).find(x=>x.sourceId===rice.sourceId);
 e=editMealOccurrence(s,{item,today,qty:80,alsoFuture:true,days:[2,3]});s={...s,...e};
 assert.equal(projection(s,monday).find(x=>x.sourceId===rice.sourceId).qty,80);
 assert.equal(projection(s,tuesday).find(x=>x.sourceId===rice.sourceId).qty,80);
 item=projection(s,tuesday).find(x=>x.sourceId===rice.sourceId);
 e=editMealOccurrence(s,{item,today,remove:true,alsoFuture:true});s={...s,...e};
 assert.equal(projection(s,tuesday).some(x=>x.sourceId===rice.sourceId),false);
 assert.equal(projection(s,wednesday).some(x=>x.sourceId===rice.sourceId),false);
 assert.equal(projection(s,wednesday).some(x=>x.sourceId===beans.sourceId),true);
});
test('Future protection is scoped by meal; source dates and manual future snapshots remain intact',()=>{
 let s={...clean(),planned:[{...eggs,date:'2027-01-02'},{...rice,date:tuesday}]};
 assert.equal(mealEffective(s,{meal:2,today,sourceDate:today}),wednesday);
 assert.equal(mealEffective(s,{meal:0,today,sourceDate:today}),'2027-01-03');
 s=register(clean(),[rice],{date:tuesday,repeat:true,days:[3]});
 assert.equal(s.planned[0].date,tuesday);
 assert.equal(s.mealRepeatVersions[0].effective,wednesday);
});
test('Consumption replaces corresponding planned entry or occurrence, not a second invisible copy',()=>{
 let s=register(clean(),[rice],{repeat:true,days:[1]});
 s=register(s,[rice],{consumed:true});assert.equal(s.planned.length,0);assert.equal(s.consumed.length,1);
 const onMonday=registerMeal(s,{date:monday,today:monday,meal:2,items:[rice],consumed:true,repeat:false});
 s={...s,...onMonday};assert.equal(projection(s,monday).length,0);assert.equal(s.consumed.length,2);assert(s.consumed[1].planRef);
});
