import {saveBodyMeasurements,removeById,sortedPersonal} from './personal-records.mjs';
import {brDateTimeFields,isoToBrDate} from './br-date-input.mjs';
import {BODY_PARTS,BODY_CALLOUTS,PART_BY_KEY,parseCm,formatCm,formatDeltaCm,summarizeParts,sortedMeasurements} from './measurements.mjs';
const sideLabel={left:'Esquerdo',right:'Direito',center:'Medida'};
const sides=p=>p.bilateral?['left','right']:['center'];
const timestamp=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)};
const localTimestamp=v=>{const d=new Date(v);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)};
const prettyTime=v=>new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short'}).format(new Date(v));
export function measurementsUI({S,today,esc,ic,btn,back,title,meta,field,form,section,empty,show,toast,commitPatch}){
 let dispose=null;
 S.bodySide='front';S.bodyGender='male';S.bodyPeriod=30;
 const summary=()=>summarizeParts(S.bodyMeasurements,S.bodyPeriod);
 const value=(s,side)=>s.part.bilateral?s[side].latest:s.latest;
 const values=s=>sides(s.part).map(side=>{const x=value(s,side);return x?(s.part.bilateral?side==='left'?'E ':'D ':'')+formatCm(x.value_mm):'—'}).join(' / ');
 function map(){
  const s=summary();
  return '<div class="mfp-card body-card"><div class="body-controls">'+['front','back'].map((v,i)=>btn('body-side',i?'Costas':'Frente',v,S.bodySide===v?'secondary selected-control':'secondary')).join('')+'<span class="spacer"></span>'+['male','female'].map((v,i)=>btn('body-gender',i?'Modelo F':'Modelo M',v,S.bodyGender===v?'secondary selected-control':'secondary')).join('')+'</div><div class="meas-map-wrap"><div class="meas-body-figure" id="body-map"></div>'+BODY_CALLOUTS[S.bodySide].map(c=>'<button type="button" class="meas-callout '+c.side+'" style="--y:'+c.ly/440*100+'%" data-action="body-part" data-value="'+c.key+'"><span>'+esc(PART_BY_KEY[c.key].shortLabel)+'</span><strong>'+values(s[c.key])+'</strong></button>').join('')+'<svg class="meas-leaders" viewBox="0 0 360 440" aria-hidden="true">'+BODY_CALLOUTS[S.bodySide].map(c=>'<path d="M '+(c.side==='left'?88:272)+' '+c.ly+' L '+(c.side==='left'?104:256)+' '+c.ly+' L '+c.ax+' '+c.ay+'"/><circle cx="'+c.ax+'" cy="'+c.ay+'" r="2.4"/>').join('')+'</svg></div>'+meta('Toque em uma região ou no seu nome. Valores em cm.')+'</div>';
 }
 function history(r){return r.length?r.map(x=>'<div class="list-row"><span class="text-group"><strong>'+formatCm(x.value_mm)+' cm'+(x.side!=='center'?' · '+sideLabel[x.side]:'')+'</strong>'+meta(prettyTime(x.measured_at)+(x.note?' · '+x.note:''))+'</span>'+btn('body-edit',ic('pencil'),x.id,'trash')+btn('body-delete',ic('trash-2'),x.id,'trash')+'</div>').join(''):empty('Nenhuma medida registrada.');}
 function chart(s){
  const series=s.part.bilateral?[['Esquerdo','#2859D6',s.left.filtered],['Direito','#149B9D',s.right.filtered]]:[['Medida','#2859D6',s.filtered]];
  const rows=series.flatMap(([, ,r])=>r);if(!rows.length)return empty('Sem registros neste período.');
  const lo=Math.min(...rows.map(r=>r.value_mm)),hi=Math.max(...rows.map(r=>r.value_mm)),margin=Math.max(10,(hi-lo)*.15),min=lo-margin,max=hi+margin;
  const dates=rows.map(x=>Date.parse(x.measured_at)),first=Math.min(...dates),last=Math.max(...dates);
  const x=r=>35+(last===first?145:290*(Date.parse(r.measured_at)-first)/(last-first)),y=r=>125-(r.value_mm-min)/(max-min)*100;
  return '<div class="chart-legend">'+series.map(([name,color])=>'<span><i style="background:'+color+'"></i>'+name+'</span>').join('')+'</div><svg class="measure-chart" role="img" aria-label="Evolução das medidas no período, em centímetros" viewBox="0 0 340 155"><path d="M35 25 H325 M35 75 H325 M35 125 H325" stroke="#DCE5F1" stroke-dasharray="3 4" fill="none"/>'+[max,(max+min)/2,min].map((n,i)=>'<text x="0" y="'+(29+i*50)+'">'+formatCm(n)+'</text>').join('')+series.map(([,c,r])=>'<polyline points="'+r.map(v=>x(v)+','+y(v)).join(' ')+'" stroke="'+c+'" stroke-width="2.5" fill="none"/>'+r.map(v=>'<circle cx="'+x(v)+'" cy="'+y(v)+'" r="4" fill="'+c+'"/>').join('')).join('')+'</svg>';
 }
 const input=(part,side,r=null)=>'<label class="field">'+esc(part.bilateral?sideLabel[side]:part.label)+' (cm)<input name="'+part.key+'-'+side+'" inputmode="decimal" placeholder="—" value="'+esc(r?formatCm(r.value_mm):'')+'"></label>';
 const api={
  dispose(){dispose?.();dispose=null},
  mount(){const el=document.getElementById('body-map');if(!el)return;import('./body-map.mjs').then(({mountMap})=>{if(el.isConnected)dispose=mountMap(el,{rows:S.bodyMeasurements,side:S.bodySide,gender:S.bodyGender,onPart:key=>{S.bodyPart=key;show('body-part')}})}).catch(()=>{if(el.isConnected)el.textContent='Selecione uma região nas legendas.'})},
  detail(p){
   if(p==='measurements'){
    const weights=S.measurements.filter(x=>x.part==='Peso').sort((a,b)=>b.date.localeCompare(a.date));
    const legacy=S.measurements.some(x=>x.part!=='Peso');
    return back('Home')+title('Minhas medidas','Selecione a região do corpo')+map()+btn('body-batch',ic('plus')+' Registrar medidas')+rowWeight()+(legacy?section('Registros anteriores')+btn('measure-legacy','Consultar registros antigos','','secondary'):'');
    function rowWeight(){return '<button class="list-row" data-action="weight"><span class="tile-icon">'+ic('activity')+'</span><span class="text-group"><strong>Peso</strong>'+meta(weights.length?weights[0].value+' kg · Último registro':'Registrar e consultar peso')+'</span>'+ic('chevron-right')+'</button>'}
   }
   if(p==='weight'||p==='measure-legacy'){
    // Keep original indices for edit/delete; never infer missing laterality.
    const r=sortedPersonal(S.measurements).filter(x=>p==='weight'?x.part==='Peso':x.part!=='Peso');
    return back('Medidas')+title(p==='weight'?'Peso':'Registros anteriores')+(p==='weight'?btn('home-panel',ic('plus')+' Registrar peso','measure-add'):'<p class="smallprint">Registros anteriores ao mapa corporal, preservados sem presumir esquerda ou direita.</p>')+r.map(x=>'<div class="list-row"><span class="text-group"><strong>'+esc(x.part)+' · '+esc(x.value)+' '+esc(x.unit)+'</strong>'+meta(isoToBrDate(x.date)||x.date)+'</span>'+btn('edit',ic('pencil'),'measurements:'+x.id,'trash')+btn('delete',ic('trash-2'),'measurements:'+x.id,'trash')+'</div>').join('')+(r.length?'':empty('Nenhum registro.'));
   }
   if(p==='body-part'){
    const s=summary()[S.bodyPart],part=s.part;
    return back('Medidas')+title(part.label)+ '<div class="mfp-card"><div class="macro-grid measures-latest">'+sides(part).map(side=>{const v=value(s,side),delta=part.bilateral?s[side].deltaMm:s.deltaMm;return '<div class="macro"><span>'+sideLabel[side]+'</span><strong>'+(v?formatCm(v.value_mm)+' cm':'—')+'</strong>'+meta(delta!==null?'Variação: '+formatDeltaCm(delta):'Sem comparação')+'</div>'}).join('')+'</div>'+btn('body-record',ic('plus')+' Registrar região')+'</div>'+section('Evolução')+'<div class="mfp-card"><div class="body-controls">'+[[30,'30d'],[90,'90d'],[365,'1 ano'],[0,'Tudo']].map(([d,l])=>btn('body-period',l,d,S.bodyPeriod===d?'secondary selected-control':'secondary')).join('')+'</div>'+chart(s)+'</div>'+section('Histórico')+history(s.entries);
   }
   if(p==='body-delete-confirm'){const x=S.bodyMeasurements.find(x=>x.id===S.bodyDelete);return back('Região')+title('Excluir medida',x?PART_BY_KEY[x.part]?.label+' · '+formatCm(x.value_mm)+' cm':'Registro')+'<div class="mfp-card">'+meta('O valor será removido do histórico e do gráfico.')+btn('body-delete-confirm','Excluir','','danger')+btn('back','Cancelar','','secondary')+'</div>';}
   if(p==='body-record'||p==='body-batch'||p==='body-edit'){
    const edit=p==='body-edit'?S.bodyMeasurements.find(x=>x.id===S.bodyEdit):null;
    if(p==='body-edit'&&!edit)return back('Região')+title('Registro indisponível');
    const parts=p==='body-batch'?BODY_PARTS:[PART_BY_KEY[edit?.part||S.bodyPart]];
    return back(p==='body-batch'?'Medidas':'Região')+title(p==='body-batch'?'Registrar medidas':edit?'Editar medida':parts[0].label,'Preencha somente o que você mediu.')+form('body-record',brDateTimeFields({dateLabel:'Data',timeLabel:'Horário',name:'measured_at',value:edit?localTimestamp(edit.measured_at):timestamp()})+parts.map(part=>'<div class="measure-entry"><h3>'+esc(part.label)+'</h3><div class="'+(part.bilateral&&!edit?'field-pair':'')+'">'+(edit?[edit.side]:sides(part)).map(side=>input(part,side,edit)).join('')+'</div></div>').join('')+'<label class="field">Observação (opcional)<textarea name="note" rows="2">'+esc(edit?.note||'')+'</textarea></label>',edit?'Salvar alteração':'Registrar');
   }
   return null;
  },
  action(a,v){
   if(a==='body-side'){S.bodySide=v;show('measurements');return true}
   if(a==='body-gender'){S.bodyGender=v;show('measurements');return true}
   if(a==='body-part'){S.bodyPart=v;show('body-part');return true}
   if(a==='body-period'){S.bodyPeriod=Number(v);show('body-part');return true}
   if(a==='body-batch'||a==='body-record'||a==='weight'||a==='measure-legacy'){show(a);return true}
   if(a==='body-edit'){if(!S.bodyMeasurements.some(x=>x.id===v)){toast('Registro não encontrado.');return true}S.bodyEdit=v;show('body-edit');return true}
   if(a==='body-delete'){const row=S.bodyMeasurements.find(x=>x.id===v);if(row){S.bodyDelete=v;show('body-delete-confirm')}return true}
   if(a==='body-delete-confirm'){try{if(commitPatch({bodyMeasurements:removeById(S.bodyMeasurements,S.bodyDelete)})){show('body-part');toast('Medida excluída.')}}catch(e){toast(e.message)}return true}
   return false;
  },
  submit(kind,F){
   if(kind!=='body-record')return false;
   try{
    const recordId=S.page==='body-edit'?S.bodyEdit:null,partKey=S.page==='body-record'?S.bodyPart:null;
    const bodyMeasurements=saveBodyMeasurements(S.bodyMeasurements,F,{recordId,partKey});
    if(commitPatch({bodyMeasurements})){show(S.page==='body-batch'?'measurements':'body-part');toast('Medidas salvas.')}
   }catch(e){toast(e.message)}
   return true;
  },
  back(p){
   if(['weight','measure-legacy','body-batch','body-part'].includes(p)){show('measurements');return true}
   if(['body-record','body-edit','body-delete-confirm'].includes(p)){show('body-part');return true}
   return false;
  }
 };
 return api;
}
