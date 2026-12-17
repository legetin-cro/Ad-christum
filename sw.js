'use strict';
const PREFIX='ad-christum:'+self.registration.scope+':', CACHE=PREFIX+'1.2.0';
const CORE=['./','./index.html','./style.css','./app.js','./kateheze.js','./manifest.webmanifest','./icon.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{let u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return;e.respondWith((async()=>{let c=await caches.open(CACHE);try{const r=await fetch(e.request,{cache:'no-cache'});if(r.ok)await c.put(e.request,r.clone());return r}catch{let cached=await c.match(e.request);if(cached)return cached;if(e.request.mode==='navigate'){let page=await c.match('./index.html');if(page)return page}return new Response('Sadržaj nije dostupan bez interneta. Ponovno pokušaj kada budeš povezan.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})}})())});
