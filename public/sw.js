const CACHE='cintre-shell-v2-19',DATA='cintre-data-v1',MEDIA='cintre-media-v1',SHELL=['/','/style.css','/app.js','/manifest.json','/icon-192.png','/icon-512.png','/icon-maskable-512.png','/apple-touch-icon.png','/favicon.png'],API_CACHEABLE=/^\/api\/(catalog|shops|item\/|reviews|config|sponsor)/;
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>![CACHE,DATA,MEDIA].includes(k)).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
async function trim(name,max){try{const c=await caches.open(name),keys=await c.keys();if(keys.length>max)await Promise.all(keys.slice(0,keys.length-max).map(k=>c.delete(k)))}catch{}}
async function apiOffline(request){const c=await caches.open(DATA);try{const r=await fetch(request);if(r.ok){c.put(request,r.clone()).then(()=>trim(DATA,120)).catch(()=>{})}return r}catch(err){const hit=await c.match(request);if(!hit)throw err;const h=new Headers(hit.headers);h.set('x-cintre-offline','1');const body=await hit.blob();return new Response(body,{status:hit.status,statusText:hit.statusText,headers:h})}}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match('/')));return}
if(u.origin===location.origin&&API_CACHEABLE.test(u.pathname)){e.respondWith(apiOffline(e.request));return}
if(e.request.destination==='image'){e.respondWith(caches.open(MEDIA).then(c=>c.match(e.request).then(hit=>{if(hit)return hit;return fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone()).then(()=>trim(MEDIA,300)).catch(()=>{});return r})})));return}
if(u.origin!==location.origin)return;
if(SHELL.includes(u.pathname))e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}return r}).catch(()=>caches.match(e.request)))});

self.addEventListener('push',e=>{let p={};try{p=e.data?.json()||{}}catch{}e.waitUntil(self.registration.showNotification(String(p.title||'Cintre').slice(0,80),{body:String(p.body||'Une nouvelle notification t’attend.').slice(0,180),icon:'/icon-192.png',badge:'/icon-192.png',data:{url:/^\/#[a-z-]{1,30}$/.test(String(p.url))?p.url:'/#notifications'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(async windows=>{for(const w of windows){if(new URL(w.url).origin===self.location.origin){await w.focus();await w.navigate(e.notification.data?.url||'/#notifications');return}}await clients.openWindow(e.notification.data?.url||'/#notifications')}))});
