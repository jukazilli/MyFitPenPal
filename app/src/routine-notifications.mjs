// Local, opt-in device notices. The persistent calendar works without this API.
// No medication name, dose, symptoms or private notes leave the app UI.
export const notificationStorageKey='myfitpenpal:notice-seen:v1';
export const notificationKey=x=>[x.kind,x.id,x.date,x.time].join('|');
export function unreadDue(due,seen){const keys=new Set(seen);return due.filter(x=>!keys.has(notificationKey(x)))}
export function notificationController({state,agenda,commit,render,toast,btn,meta}){
 const supported=()=>typeof Notification!=='undefined'&&'serviceWorker' in navigator&&window.isSecureContext;
 let busy=false;
 const loadSeen=()=>{try{const v=JSON.parse(localStorage.getItem(notificationStorageKey)||'[]');return Array.isArray(v)?v:[]}catch{return []}};
 const keySet=()=>state.preferences?.deviceNotices===true;
 const view=()=>{
  if(!supported())return '<div class="mfp-card">'+meta('Avisos do dispositivo indisponíveis neste navegador. A agenda continua funcionando.')+'</div>';
  const enabled=keySet()&&Notification.permission==='granted';
  return '<div class="mfp-card"><h2>Notificações do dispositivo</h2>'+meta(enabled?'Ativadas enquanto o aplicativo está aberto.':'Desativadas. Os avisos continuam disponíveis aqui.')+btn('routine-device-notifications',enabled?'Desativar avisos':'Ativar avisos','','secondary')+'</div>';
 };
 async function toggle(){
  if(busy||!supported())return;
  busy=true;
  try{
   if(keySet()&&Notification.permission==='granted'){
    if(commit({preferences:{...state.preferences,deviceNotices:false}})){render();toast('Avisos desativados.')}
    return;
   }
   const permission=await Notification.requestPermission();
   if(permission!=='granted'){toast('Permissão não concedida. Use os avisos do aplicativo.');return;}
   if(commit({preferences:{...state.preferences,deviceNotices:true}})){render();toast('Avisos ativados enquanto o app estiver aberto.');}
  }catch{toast('Não foi possível ativar avisos neste navegador.')}
  finally{busy=false;tick()}
 }
 let ticking=false;
 async function tick(){
  if(ticking||busy||!supported()||!keySet()||Notification.permission!=='granted')return;
  ticking=true;
  const notify=async()=>{
   const reg=await navigator.serviceWorker.getRegistration();
   if(!reg?.active||!keySet())return;
   const seen=loadSeen(),due=unreadDue(agenda().due,seen);
   if(!due.length)return;
   try{
    await reg.showNotification('MyFitPenPal',{body:'Você tem itens pendentes na sua rotina. Abra o aplicativo para consultar.',icon:'/icons/icon-192.png',tag:'myfitpenpal-routine',data:{route:'notifications'}});
    localStorage.setItem(notificationStorageKey,JSON.stringify([...new Set([...seen,...due.map(notificationKey)])].slice(-2000)));
   }catch{/* Unsupported browser, revoked permission or storage failure. In-app agenda remains usable. */}
  };
  try{if(navigator.locks)await navigator.locks.request('mfp-notifications',{ifAvailable:true},lock=>lock?notify():undefined);else await notify()}catch{}finally{ticking=false}
 }
 return {view,toggle,tick};
}
