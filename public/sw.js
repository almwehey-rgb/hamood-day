const cache='hamood-shell-v16'
const files=['/','/app.js','/model.js','/ui.js','/demo.js','/adult.js','/icons.js','/lang.js','/style.css','/Readex.ttf','/logo.svg','/football.png','/players.png','/tiles.png','/ps5.png','/machboos.png','/reward-tiles.png','/voice.js','/badges.js','/reward-map.png','/speech.js','/narrator.js','/clips.js','/voice-kw-marin-1.bin','/voice-kw-marin-2.bin','/voice-kw-marin-3.bin','/voice-kw-marin-4.bin','/voice-kw-marin-5.bin','/voice-kw-marin-6.bin','/voice-kw-marin-7.bin']
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(Promise.all([self.clients.claim(),caches.delete('hamood-shell-v1'),caches.delete('hamood-shell-v2'),caches.delete('hamood-shell-v3'),caches.delete('hamood-shell-v4'),caches.delete('hamood-shell-v5'),caches.delete('hamood-shell-v6'),caches.delete('hamood-shell-v7'),caches.delete('hamood-shell-v8'),caches.delete('hamood-shell-v9'),caches.delete('hamood-shell-v10'),caches.delete('hamood-shell-v11'),caches.delete('hamood-shell-v12'),caches.delete('hamood-shell-v13'),caches.delete('hamood-shell-v14'),caches.delete('hamood-shell-v15')])))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||u.origin!==location.origin||u.search||!files.includes(u.pathname))return
 if(u.pathname.startsWith('/voice-kw-')){
  e.respondWith(caches.open(cache).then(async c=>(await c.match(e.request))||fetch(e.request)))
  return
 }
 e.respondWith(fetch(e.request).then(r=>{
 if(r.ok){const copy=r.clone();caches.open(cache).then(c=>c.put(e.request,copy))}
 return r
 }).catch(()=>caches.match(e.request)))
})
