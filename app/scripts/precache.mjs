import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const files = (await readdir('dist', { recursive: true }))
  .filter((x) => !x.endsWith('sw.js') && /\.(html|js|css|woff2?|png|webp|webmanifest|txt)$/.test(x))
  .sort();
const hash = createHash('sha256');
for (const f of files) hash.update(await readFile('dist/' + f));
const version = hash.digest('hex').slice(0, 16);
const paths = ['/', ...files.map((f) => '/' + f.replaceAll('\\', '/'))];

await writeFile(
  'dist/sw.js',
  `const CACHE='mfp-app-${version}',PATHS=${JSON.stringify(paths)};
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting().then(()=>caches.open(CACHE).then(c=>c.addAll(PATHS)))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const name of await caches.keys())if(name.startsWith('mfp-app-')&&name!==CACHE)await caches.delete(name);await self.clients.claim()})()));
self.addEventListener('push',e=>{
  let data={title:'MyFitPenPal',body:'Você tem um aviso pendente na sua rotina. Toque para abrir.',tag:'mfp-routine',url:'/?agenda=1'};
  if(e.data){
    try{const parsed=e.data.json();if(parsed&&typeof parsed==='object')data={...data,...parsed};}
    catch{const text=e.data.text();if(text)data.body=text;}
  }
  const options={
    body:data.body,
    icon:'/icons/icon-192.png',
    badge:'/icons/icon-192.png',
    tag:data.tag||'mfp-routine',
    renotify:true,
    data:{url:data.url||'/?agenda=1',route:'notifications'}
  };
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(clients=>{
    const focused=clients.find(c=>c.visibilityState==='visible'&&c.focused);
    if(focused&&data.tag!=='mfp-push-test'){
      focused.postMessage({type:'mfp-notifications',tag:data.tag});
      return undefined;
    }
    return self.registration.showNotification(data.title||'MyFitPenPal',options);
  }));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const target=(e.notification.data&&e.notification.data.url)||'/?agenda=1';
  e.waitUntil((async()=>{
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const client=windows.find(c=>{try{return new URL(c.url).origin===location.origin}catch{return false}});
    if(client){await client.focus();client.postMessage({type:'mfp-notifications'});}
    else if(self.clients.openWindow){await self.clients.openWindow(target);}
  })());
});
self.addEventListener('pushsubscriptionchange',()=>{
  self.clients.matchAll({type:'window',includeUncontrolled:true}).then(clients=>{
    for(const c of clients)c.postMessage({type:'mfp-push-subscription-changed'});
  });
});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/')||u.pathname.startsWith('/exercises-media/'))return;
  if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match('/')));return;}
  if(PATHS.includes(u.pathname))e.respondWith(caches.match(u.pathname).then(r=>r||fetch(e.request)));
});
`,
);
console.log('Offline shell:', paths.length, 'paths; version', version);
