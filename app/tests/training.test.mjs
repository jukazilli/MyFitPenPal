import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../src/training.mjs';
import {loadState,saveState} from '../src/model.mjs';
const now=Date.parse('2026-12-26T12:00:00Z'),today='2026-12-26';
import {readFileSync} from 'node:fs';
const manifest=JSON.parse(readFileSync(new URL('../src/exercise-media-manifest.json',import.meta.url),'utf8'));
function personal(){let g=T.copyRoutine(T.suggestions[1]);return {g,t:g.trainings[0]}}
test('Sugestões, cópia isolada e CRUD de treinos com IDs e revisão',()=>{
 const {g,t}=personal();assert.equal(T.suggestions.length,6);assert.notEqual(t.id,T.suggestions[1].trainings[0].id);
 const origName=t.name;
 const updated=T.saveTraining([g],g.id,{...t,name:'Treino alterado',days:[1,3,3]});
 assert.equal(updated[0].trainings[0].revision,1);assert.deepEqual(updated[0].trainings[0].days,[1,3]);assert.equal(t.name,origName);
 assert.throws(()=>T.saveTraining([g],g.id,{...t,exercises:[]}),/exercício/);
});
test('Confirmação valida carga/reps, inicia descanso, editar cancela confirmação e temporizador',()=>{
 const {g,t}=personal();let d=T.beginSession(t,g.id,[],now),r=d.series[0];
 assert.throws(()=>T.confirmSessionSet(d,r.id,now),/carga/);
 d=T.updateSessionSet(d,r.id,'load','10,5');d=T.updateSessionSet(d,r.id,'reps','4');d=T.setRest(d,r.id,30,now);
 d=T.confirmSessionSet(d,r.id,now);assert.equal(d.restUntil,now+30000);assert.equal(T.sessionStats(d).volume,42);
 d=T.updateSessionSet(d,r.id,'reps','5');assert.equal(d.restUntil,null);assert.equal(T.sessionStats(d).done,0);
 assert.throws(()=>T.sessionRecord(d,'Teste',today,now),/pelo menos/);
 d=T.confirmSessionSet(d,r.id,now);d=T.confirmSessionSet(d,r.id,now);assert.equal(d.restOwner,null);
});
test('Sessão independente, IDs intactos, aplicação estrutural opt-in sem copiar cargas executadas',()=>{
 const {g,t}=personal();const origSets=t.exercises[0].sets.length;let d=T.beginSession(t,g.id,[],now),r=d.series[0];d=T.updateSessionSet(d,r.id,'load','12');d=T.updateSessionSet(d,r.id,'reps','4');d=T.confirmSessionSet(d,r.id,now);
 assert.equal(T.hasStructureChanges(d,t),false);
 d=T.addSessionSet(d,r.exerciseId);d=T.moveExercise(d,r.exerciseId,1);
 const changed=T.applyStructure([g],d),updated=changed[0].trainings[0];
 assert.equal(updated.exercises[1].id,r.exerciseId);assert.equal(updated.exercises[1].sets.length,origSets+1);assert.equal(updated.exercises[1].sets[0].load,'');
 assert.equal(updated.exercises[1].sets[0].id,t.exercises[0].sets[0].id);assert.equal(t.exercises[0].sets.length,origSets);
 const record=T.sessionRecord(d,'Registro',today,now+60000);assert.equal(record.series[0].load,'12');assert.equal(record.duration,60);
 assert.throws(()=>T.applyStructure(changed,d),/mudou/);
 assert.equal(T.applyStructure([g],T.beginSession(t,g.id,[],now))[0],g);
 const second=T.beginSession(t,g.id,[record],now+120000);assert.equal(second.series[0].previousLoad,'12');assert.equal(second.series[0].load,'');
});
test('Remover exercício/série limpa descanso e não afeta outros exercícios',()=>{
 const {g,t}=personal();let d=T.beginSession(t,g.id,[],now);const origTotal=d.series.length;const r=d.series[0];
 d=T.setRest(d,r.id,25,now);d=T.updateSessionSet(d,r.id,'load','0');d=T.updateSessionSet(d,r.id,'reps','2');d=T.confirmSessionSet(d,r.id,now);
 d=T.removeSessionSet(d,r.id);assert.equal(d.restOwner,null);assert.equal(d.series.length,origTotal-1);
 for(let i=0;i<d.series.filter(s=>s.exerciseId===d.exercises[0].id).length;i++){if(d.series.filter(s=>s.exerciseId===d.exercises[0].id).length>1)d=T.removeSessionSet(d,d.series.find(s=>s.exerciseId===d.exercises[0].id).id);}
 assert.throws(()=>T.removeSessionSet(d,d.series.find(s=>s.exerciseId===d.exercises[0].id).id),/pelo menos/);
 d=T.replaceExercise(d,d.exercises[0].id,'chair');assert.equal(d.exercises[0].type,'bw');assert.equal(d.exercises[1].id,t.exercises[1].id);
});
test('Migração de rascunho antigo e exportação/persistência da nova estrutura',()=>{
 const old={id:'draft',name:'Legado',exercises:['Sentar e levantar'],series:[{id:'r',exerciseIndex:0,load:'',reps:'5',done:true}]};
 const d=T.migrateTrainingDraft(old);assert.equal(d.series[0].reps,'5');assert.equal(d.startedAt,null);assert.equal(T.migrateTrainingDraft(d),d);
 const {g}=personal(),store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 saveState(storage,{trainingRoutines:[g],workoutDraft:d});assert.deepEqual(loadState(storage),{trainingRoutines:[g],workoutDraft:d});
});

test('Catálogo completo de 148 exercícios com grupos, dicas e WebP animado verificado no manifesto',()=>{
 assert.ok(T.exerciseCatalog.length>=140,`Esperado >=140 exercícios, recebido ${T.exerciseCatalog.length}`);
 for(const ex of T.exerciseCatalog){
  assert.ok(T.exerciseGroups.includes(ex.group),`Grupo inválido em ${ex.id}`);
  assert.ok(ex.gif===`/exercises-media/${ex.id}.webp`,`GIF inválido em ${ex.id}`);
  assert.ok(ex.cue&&ex.cue.length>=20,`Dica ausente em ${ex.id}`);
  assert.ok(manifest[ex.id],`Manifesto R2 ausente para ${ex.id}`);
 }
 for(const s of T.suggestions){
  for(const tr of s.trainings){
   assert.ok(tr.exercises.length>=3,`Treino ${tr.name} com poucos exercícios`);
   for(const e of tr.exercises){
    assert.ok(manifest[e.catalogId],`Exercício ${e.catalogId} em ${tr.name} sem WebP no R2`);
   }
  }
 }
 for(const legacyId of ['chair','arms','mobility','row','leg','press']){
  assert.ok(T.exerciseCatalog.some(x=>x.id===legacyId),`ID legado ausente: ${legacyId}`);
 }
 const resolved=T.resolveExerciseCatalogItem({catalogId:'leg',name:'Leg press antigo'});
 assert.equal(resolved?.gif,'/exercises-media/leg.webp');
});

test('Descanso padrão 01:30 (90s), ajuste +/-15s e auto-encerramento',()=>{
 assert.equal(T.DEFAULT_REST_SECONDS,90);
 assert.equal(T.newSet().rest,90);
 const {g,t}=personal();
 let d=T.beginSession(t,g.id,[],now);
 const r=d.series[0];
 assert.equal(r.rest,90);
 d=T.updateSessionSet(d,r.id,'load','20');
 d=T.updateSessionSet(d,r.id,'reps','10');
 d=T.confirmSessionSet(d,r.id,now);
 assert.equal(d.restTotal,90);
 assert.equal(d.restUntil,now+90000);
 d=T.adjustRest(d,15,now);
 assert.equal(d.restUntil,now+105000);
 assert.equal(d.restTotal,105);
 d=T.adjustRest(d,-200,now);
 assert.equal(d.restUntil,null);
 assert.equal(d.restOwner,null);
 d=T.beginSession(t,g.id,[],now);
 const r2=d.series[0];
 d=T.updateSessionSet(d,r2.id,'load','20');
 d=T.updateSessionSet(d,r2.id,'reps','10');
 d=T.confirmSessionSet(d,r2.id,now);
 assert.equal(T.clearExpiredRest(d,now+89000),null);
 const expired=T.clearExpiredRest(d,now+90000);
 assert.equal(expired?.restUntil,null);
 assert.equal(expired?.restOwner,null);
});
