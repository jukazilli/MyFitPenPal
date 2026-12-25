import test from 'node:test';
import assert from 'node:assert/strict';
import {publishVersion, recurringForDate, upsertException, normalizeItems, resizeItem, diffVersions} from '../src/recurrence.mjs';
const rice={id:'row-rice',sourceId:'a3',name:'Arroz cozido',meal:2,qty:100,unit:'g',nutrition:{energy_kcal:128,protein_g:2.5,carbs_g:28.1,fat_g:.2}};
const raw={...rice,id:'row-raw',sourceId:'a4',name:'Arroz cru'};
const days=[1,2,3,4,5,6,7],today='2026-12-25';
const publish=(v,items,effective='2026-12-26',days2=days,extra={})=>publishVersion(v,{items,effective,days:days2},{today,expectedId:v.at(-1)?.id||null,...extra});
test('Recurring snapshot is daily, date-bounded and independent of future revisions',()=>{
 const first=publish([], [rice]);const a=recurringForDate(first.versions,[],[],'2026-12-26')[0];
 const second=publish(first.versions,[resizeItem(rice,150),raw],'2026-12-28');
 assert.equal(second.diff.modified.length,1);assert.equal(second.diff.added.length,1);
 assert.equal(recurringForDate(second.versions,[],[],'2026-12-25').length,0);
 assert.equal(recurringForDate(second.versions,[],[],'2026-12-26')[0].qty,100);
 assert.equal(recurringForDate(second.versions,[],[],'2026-12-28').find(x=>x.sourceId==='a3').qty,150);
 assert.equal(a.nutrition.energy_kcal,128);
});
test('Identity, duplicates, moving meal, and no-op',()=>{
 const x=normalizeItems([rice,resizeItem(rice,50),raw]);
 assert.equal(x.length,2);assert.equal(x.find(i=>i.sourceId==='a3').qty,150);
 const first=publish([], [rice,raw]);
 assert.equal(publish(first.versions,[raw,rice],'2026-12-28').noop,true);
 const changed=publish(first.versions,[{...rice,meal:3}],'2026-12-28');
 assert.equal(changed.diff.removed.length,1);assert.equal(changed.diff.moved.length,1);
 const sameName={...rice,id:'other',sourceId:'a5'};
 assert.equal(diffVersions({items:[rice]},{items:[sameName]}).added.length,1);
});
test('Single-day exceptions and actual consumption are independent across days',()=>{
 const v=publish([], [rice]).versions,a=recurringForDate(v,[],[],'2026-12-26')[0];
 let e=upsertException([],a,'resize',75);
 const r=recurringForDate(v,e,[],'2026-12-26')[0];assert.equal(r.qty,75);
 assert.equal(recurringForDate(v,e,[r],'2026-12-26').length,0);
 assert.equal(recurringForDate(v,e,[r],'2026-12-27')[0].qty,100);
 e=upsertException(e,a,'skip');assert.equal(recurringForDate(v,e,[],'2026-12-26').length,0);
 assert.equal(recurringForDate(v,e,[],'2026-12-27')[0].qty,100);
});
test('Pause, resume, future conflicts and stale revisions',()=>{
 const first=publish([], [rice]).versions;
 assert.throws(()=>publish(first,[rice],'2026-12-25'),/vigência/);
 assert.equal(publish(first,[raw],'2026-12-26').versions.length,2);
 assert.throws(()=>publish(first,[rice],'2026-12-24'),/vigência/);
 assert.throws(()=>publish(first,[rice],'2026-12-28',days,{expectedId:'stale'}),/mudou/);
 assert.throws(()=>publish(first,[raw],'2026-12-28',days,{protectedDates:['2026-12-29']}),/data futura/);
 assert.throws(()=>publish(first,[rice],'2026-12-29',[8]),/Dias/);
 const paused=publish(first,[rice],'2026-12-28',[]).versions;
 assert.equal(recurringForDate(paused,[],[],'2026-12-28').length,0);
 const resumed=publish(paused,[rice],'2026-12-29',[2]).versions;
 assert.equal(recurringForDate(resumed,[],[],'2026-12-29').length,1);
 assert.equal(recurringForDate(resumed,[],[],'2026-12-30').length,0);
});
test('Legacy identities cannot accidentally merge same names; invalid nutrition fails closed',()=>{
 const legacy={...rice,sourceId:undefined};
 assert.equal(normalizeItems([legacy,rice]).length,2);
 assert.throws(()=>publish([], [{...rice,nutrition:{}}]),/Composição/);
});
