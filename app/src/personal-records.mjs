import {positive} from './model.mjs';
import {validDate} from './recurrence.mjs';
import {validWhen,normalizedName} from './routine-records.mjs';
import {BODY_PARTS,isValidPartSide,parseCm} from './measurements.mjs';

export const symptomNames=['Enjoo','Constipação','Diarreia','Sensação de estômago cheio','Refluxo','Outro'];
export const severityNames=['Leve','Moderada','Intensa'];
export const personalKeys=['appointments','measurements','symptoms','notes'];
const text=(v,max)=>String(v??'').trim().slice(0,max);
export const sortedPersonal=(list)=>[...list].sort((a,b)=>((b.date||'')+(b.time||'')).localeCompare((a.date||'')+(a.time||'')));
export function migratePersonal(s){
 return Object.fromEntries([...personalKeys,'workouts','bodyMeasurements'].map(k=>[k,(s[k]||[]).map(x=>({...x,id:typeof x.id==='string'&&x.id?x.id:crypto.randomUUID()}))]));
}
const locate=(list,id)=>{const x=id?list.find(x=>x.id===id):null;if(id&&!x)throw Error('O registro não está mais disponível.');return x};
export function replaceById(list,x){return list.some(y=>y.id===x.id)?list.map(y=>y.id===x.id?x:y):[...list,x]}
export function removeById(list,id){locate(list,id);if(!id)throw Error('Registro inválido.');return list.filter(x=>x.id!==id)}
const enumValue=(options,v)=>{if(!/^\d+$/.test(String(v))||!options[Number(v)])throw Error('Selecione uma opção válida.');return options[Number(v)]};
const dateOf=(v,today,allowFuture=false)=>{
 if(!validDate(v)||(!allowFuture&&v>today))throw Error(allowFuture?'Informe uma data válida.':'Informe uma data já ocorrida.');
 return v;
};
export function savePersonal(s,key,F,{recordId=null,today}={}){
 if(!personalKeys.includes(key)||!validDate(today))throw Error('Registro inválido.');
 const old=locate(s[key],recordId),id=old?.id||crypto.randomUUID();
 let x;
 if(key==='appointments'){
  const name=text(F.name,160);
  if(!name)throw Error('Informe o título do compromisso.');
  if(!validWhen(F.date,F.time))throw Error('Informe data e horário válidos.');
  x={...old,id,name,date:F.date,time:F.time};
  if(s[key].some(y=>y.id!==id&&normalizedName(y.name)===normalizedName(name)&&y.date===x.date&&y.time===x.time))throw Error('Já existe este compromisso no mesmo horário.');
 }else if(key==='measurements'){
  const date=dateOf(F.date,today),value=positive(F.value);
  if(!value)throw Error('Informe uma medida válida.');
  x={...old,id,part:old?.part||'Peso',unit:old?.unit||'kg',value:String(value).replace('.',','),date};
  if(s[key].some(y=>y.id!==id&&y.part===x.part&&y.unit===x.unit&&y.date===date))throw Error('Já existe uma medida deste tipo nesta data. Edite o registro existente.');
 }else if(key==='symptoms'){
  x={...old,id,type:enumValue(symptomNames,F.type),level:enumValue(severityNames,F.level),date:dateOf(F.date,today),note:text(F.note,1000)};
  if(s[key].some(y=>y.id!==id&&y.type===x.type&&y.level===x.level&&y.date===x.date&&text(y.note,1000)===x.note))throw Error('Já existe um registro igual neste dia.');
 }else{
  const note=text(F.note,4000);
  if(!note)throw Error('Escreva uma anotação.');
  x={...old,id,name:old?.name||'Anotação',date:old?.date||today,note};
 }
 return replaceById(s[key],x);
}

export function saveBodyMeasurements(rows,F,{recordId=null,partKey=null,now=Date.now()}={}){
 const edit=locate(rows,recordId),when=new Date(F.measured_at);
 if(!F.measured_at||!Number.isFinite(+when)||+when>now)throw Error('Informe uma data e hora já ocorridas.');
 const measured_at=when.toISOString(),added=[];
 for(const part of BODY_PARTS){
  if(edit&&part.key!==edit.part||!edit&&partKey&&part.key!==partKey)continue;
  for(const side of part.bilateral?['left','right']:['center']){
   if(edit&&side!==edit.side)continue;
   const raw=String(F[part.key+'-'+side]??'').trim();if(!raw)continue;
   const value_mm=parseCm(raw);if(value_mm===null||!isValidPartSide(part.key,side))throw Error('Confira o valor de '+part.label+' em centímetros.');
   if(rows.some(x=>x.id!==edit?.id&&x.part===part.key&&x.side===side&&Date.parse(x.measured_at)===+when))throw Error('Já existe esta medida nesse horário. Edite o registro existente.');
   added.push({id:edit?.id||crypto.randomUUID(),part:part.key,side,value_mm,measured_at,note:text(F.note,1000)});
  }
 }
 if(!added.length)throw Error('Preencha pelo menos uma medida.');
 if(edit&&added.length!==1)throw Error('Edite uma medida por vez.');
 return edit?replaceById(rows,added[0]):[...rows,...added];
}
