'use strict';

const SCOPE = self.registration.scope;
const PREFIX = 'ad-christum:'+SCOPE+':';
const CACHE = PREFIX+'2.0.1';
const CATALOG = new URL('content/catalog.json', SCOPE).href;
const CORE = ['./','index.html','app.js','style.css','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','assets/emaus.jpg'];
let syncing;
const offline = () => new Response('Sadržaj još nije spremljen za izvanmrežni rad.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});

async function updateCatalog(cache) {
  const prior = await cache.match(CATALOG);
  try {
    const response = await fetch(CATALOG,{cache:'no-store'});
    if (!response.ok) throw Error();
    const data = await response.clone().json();
    if (!Array.isArray(data.lekcije)) throw Error();
    const files = new Set(data.lekcije.flatMap(l=>[l.pdf,...l.slike.map(i=>i.datoteka)]));
    await Promise.all([...files].map(async name=>{
      if(!/^[a-f0-9]{64}\.(pdf|jpg|webp|png)$/.test(name))throw Error();
      const url = new URL('content/media/'+name,SCOPE).href;
      if(await cache.match(url))return;
      const asset = await fetch(url,{cache:'reload'});
      if(!asset.ok)throw Error();
      const hash=await crypto.subtle.digest('SHA-256',await asset.clone().arrayBuffer());
      const hex=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
      if(!name.startsWith(hex+'.'))throw Error();
      await cache.put(url,asset);
    }));
    await cache.put(CATALOG,response.clone());
    return response;
  }catch(error){if(prior)return prior;throw error;}
}
function synchronize(cache){
  if(!syncing)syncing=updateCatalog(cache).finally(()=>{syncing=null;});
  return syncing.then(response=>response.clone());
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(CORE.map(path=>new Request(new URL(path,SCOPE),{cache:'reload'})));
  await synchronize(cache);
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CACHE)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request, url=new URL(req.url);
  if(req.method!=='GET'||!url.href.startsWith(SCOPE))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(url.href===CATALOG){try{return await synchronize(cache);}catch{return offline();}}
    const saved=await cache.match(req);
    if(saved)return saved;
    if(req.mode==='navigate' && (url.pathname===new URL(SCOPE).pathname || url.pathname===new URL('index.html',SCOPE).pathname))return await cache.match(new URL('index.html',SCOPE).href)||offline();
    try{return await fetch(req);}catch{return offline();}
  })());
});
self.addEventListener('message',event=>{
  if(event.data==='izdanje' && event.ports[0])event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    const cached=await cache.match(CATALOG);
    event.ports[0].postMessage(cached?(await cached.json()).izdanje:null);
  })());
});
