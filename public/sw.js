const cache='hamood-shell-v17'
const files=['/','/app.js','/model.js','/ui.js','/demo.js','/adult.js','/icons.js','/lang.js','/style.css','/Readex.ttf','/logo.svg','/manifest.webmanifest','/apple-touch-icon.png','/icon-192.png','/icon-512.png','/icon-maskable.png','/football.png','/players.png','/tiles.png','/ps5.png','/machboos.png','/reward-tiles.png','/voice.js','/badges.js','/reward-map.png','/speech.js','/narrator.js','/clips.js','/voice-kw-marin-1.bin','/voice-kw-marin-2.bin','/voice-kw-marin-3.bin','/voice-kw-marin-4.bin','/voice-kw-marin-5.bin','/voice-kw-marin-6.bin','/voice-kw-marin-7.bin']
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const names=await caches.keys()
 await Promise.all(names.filter(k=>k.startsWith('hamood-shell-v')&&k!==cache).map(k=>caches.delete(k)))
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url)
 if(req.method!=='GET'||u.origin!==location.origin)return
 // Never store API responses, private media, or sign-in URLs with query strings.
 const home=req.mode==='navigate'&&(u.pathname==='/'||u.pathname==='/index.html')
 if(!home&&(u.search||!files.includes(u.pathname)))return
 e.respondWith((async()=>{
  const store=await caches.open(cache)
  if(u.pathname.startsWith('/voice-kw-')){
   const audio=await store.match(req)
   if(audio)return audio
  }
  try{
   const result=await fetch(req)
   if(result.ok&&!result.redirected&&!u.search&&files.includes(u.pathname)){
    await store.put(req,result.clone()).catch(()=>{})
   }
   return result
  }catch{
   return (await store.match(home?'/':req))||Response.error()
  }
 })())
})
