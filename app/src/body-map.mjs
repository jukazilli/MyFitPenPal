import {createElement as h} from 'react';
import {createRoot} from 'react-dom/client';
import Body from 'react-muscle-highlighter';
import {buildHighlighterData,summarizeParts,SLUG_TO_PART,DISABLED_SLUGS} from './measurements.mjs';

export function mountMap(element,{rows,side,gender,onPart}){
 const data=buildHighlighterData(summarizeParts(rows)).map(x=>({...x,styles:{
  fill:x.styles.fill==='#26394f'?'#9DBEF4':x.styles.fill==='#171a20'?'#E7ECF4':'#D1DCEB',
  stroke:'#F8FAFD',strokeWidth:0.9
 }}));
 const root=createRoot(element);
 root.render(h(Body,{data,side,gender,scale:1.4,disabledParts:DISABLED_SLUGS,border:'#C9D5E6',defaultFill:'#E7ECF4',defaultStroke:'#F8FAFD',onBodyPartPress:p=>{if(SLUG_TO_PART[p.slug])onPart(SLUG_TO_PART[p.slug])}}));
 return ()=>root.unmount();
}
