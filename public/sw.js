const cache='hamood-shell-v74'
const files=['/','/app.js','/sequence.js','/marin-welcome.mp3','/marin-day.mp3','/marin-rewards.mp3','/marin-extrasTitle.mp3','/marin-help.mp3','/marin-break.mp3','/marin-done.mp3','/outfits.js','/boutique.js','/upgrade.css','/coach.js','/reward-event.js','/match.js','/reward-spend.js','/live.js','/bedtime.js','/box.js','/box.css','/child.css','/pages.js','/voice-box-marin.bin','/companion.js','/iphone.js','/phone-rule.js','/model.js','/ui.js','/journey.js','/demo.js','/adult.js','/icons.js','/lang.js','/style.css','/family.css','/Readex.ttf','/logo.svg','/manifest.webmanifest','/apple-touch-icon.png','/icon-192.png','/icon-512.png','/icon-maskable.png','/ronaldo.jpg','/football.png','/players.png','/tiles.png','/play-games.png','/ps5.png','/machboos.png','/reward-tiles.png','/voice.js','/badges.js','/designer.js','/estimator.js','/pricing.js','/flex.js','/today.js','/family-days.js','/stories.js','/bedtime-books.js','/salem.js','/salem.css','/salem.png','/sports-day.png','/asa.js','/story-library.js','/reference-stories.js','/series.js','/story-art.js','/movie.js','/reward-map.png','/monkey-treasure.png','/speech.js','/narrator.js','/clips.js','/voice-kw-marin-1.bin','/voice-kw-marin-2.bin','/voice-kw-marin-3.bin','/voice-kw-marin-4.bin','/voice-kw-marin-5.bin','/voice-kw-marin-6.bin','/voice-kw-marin-7.bin']
// Install the offline UI first. Large public artwork and narration are cached as used.
const shell=files.filter(p=>!p.endsWith('.bin')&&(!p.endsWith('.png')||/^\/(apple-touch-icon|icon-)/.test(p)))
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(shell)).then(()=>self.skipWaiting())))
const messages={bedtime:'🌙 حان وقت النوم. تصبح على خير!',activity:'عندك شغلة جديدة الحين، اضغط وشوفها ⭐',help:'في طلب مساعدة أو استراحة',done:'في إنجاز جديد',reward:'في طلب مكافأة',checkin:'خذ لك لحظة تطمّن عليه',task:'وصلتك مهمة صوتية',greeting:'وصلتك رسالة تشجيع',test:'الإشعارات شغّالة على هالجهاز'}
self.addEventListener('push',event=>event.waitUntil((async()=>{
 let kind,when,treasure
 try{({kind,when,treasure}=event.data.json())}catch{}
 const reward=kind==='rewardTime'&&typeof when==='string'&&when.length<100
 await self.registration.showNotification('يوم حمود',{
  body:reward?'🎁 تغيّر موعد مكافأتك! الموعد اليديد '+when:Object.hasOwn(messages,kind)?messages[kind]:'عندك تحديث جديد',
  icon:reward&&treasure?'/monkey-treasure.png':'/icon-192.png',dir:'rtl',lang:'ar',data:{kind},
  ...(reward?{tag:'reward-time',renotify:true}:kind==='activity'?{tag:'current-activity'}:kind==='bedtime'?{tag:'bedtime'}:{})
 })
 for(const client of await self.clients.matchAll({type:'window'}))client.postMessage('sync')
})()))
self.addEventListener('notificationclick',event=>event.waitUntil((async()=>{
 event.notification.close()
 const [app]=await self.clients.matchAll({type:'window'})
 const reward=event.notification.data?.kind==='rewardTime'
 if(app){await app.focus();app.postMessage(reward?'openRewards':['activity','bedtime'].includes(event.notification.data?.kind)?'openActivity':'sync')}
 else await self.clients.openWindow(reward?'/?show=rewards':event.notification.data?.kind==='task'?'/?tasks=voice':'/')
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const names=await caches.keys()
 const previous=names.filter(k=>k.startsWith('hamood-shell-v')&&k!==cache).at(-1)
 if(previous){
  const old=await caches.open(previous),next=await caches.open(cache)
  for(const path of files.filter(p=>!shell.includes(p))){
   const saved=await old.match(path)
   if(saved?.status===200)await next.put(path,saved).catch(()=>{})
  }
 }
 await Promise.all(names.filter(k=>k.startsWith('hamood-shell-v')&&k!==cache).map(k=>caches.delete(k)))
 await self.clients.claim()
})()))
// Only small, public, bundled clips reach this handler. Keep media byte probes
// identical online and offline, including seeks and suffix requests.
async function cachedClip(audio,range){
 if(!range)return audio
 const match=/^bytes=(\d*)-(\d*)$/i.exec(range.trim())
 if(!match||(!match[1]&&!match[2]))return audio
 const data=await audio.arrayBuffer(),size=data.byteLength
 const first=match[1]?Number(match[1]):Math.max(size-Number(match[2]),0)
 const last=match[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1
 if(first>last||first>=size)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}})
 return new Response(data.slice(first,last+1),{status:206,headers:{
  'Content-Type':'audio/mpeg','Accept-Ranges':'bytes',
  'Content-Length':String(last-first+1),'Content-Range':'bytes '+first+'-'+last+'/'+size
 }})
}
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url)
 if(req.method!=='GET'||u.origin!==location.origin)return
 // Never store API responses, private media, or sign-in URLs with query strings.
 const home=req.mode==='navigate'&&(u.pathname==='/'||u.pathname==='/index.html')
 if(!home&&(u.search||!files.includes(u.pathname)))return
 e.respondWith((async()=>{
  const store=await caches.open(cache)
  if(u.pathname.startsWith('/marin-')&&u.pathname.endsWith('.mp3')){
   const saved=await store.match(u.pathname)
   if(saved?.status===200)return cachedClip(saved,req.headers.get('Range'))
  }
  if(u.pathname.startsWith('/voice-')&&u.pathname.endsWith('.bin')){
   const audio=await store.match(req)
   if(audio)return audio
  }
  try{
   const result=await fetch(req)
   if(result.status===200&&!result.redirected&&!u.search&&files.includes(u.pathname)){
    await store.put(req,result.clone()).catch(()=>{})
   }
   return result
  }catch{
   return (await store.match(home?'/':req))||Response.error()
  }
 })())
})


