// Pure transitions. The server supplies the actor, time, request ID and locked revision.
import {isBadge,isPicture,rememberRewards,normal} from './badges.js'
import {eventFor,eventTime,validEvent,timeOrder,pastEvent} from './reward-event.js'
import {outfit,owns,dressed} from './outfits.js'
import {bedtimeRow} from './stories.js'
import {bedtimeBooks} from './bedtime-books.js'
import {dayType} from './asa.js'
import {taskEstimate} from './pricing.js'
export const rewardIcons=['paintkit','bricks','penalty','treasure']
export const bonusIcons=['tent','cinema','slide','robot','wheel','racers']
export const moods=['happy','sad','tired','excited','angry','bored','worried','proud','sleepy']
export const sideTasks=[
 {icon:'shower',emoji:'🚿',ar:'أتسبّح',en:'Take a shower',mins:15},
 {icon:'changeClothes',emoji:'👕',ar:'أبدّل ملابسي',en:'Change clothes',mins:5},
 {icon:'toothbrush',emoji:'🪥',ar:'أفرّش أسناني',en:'Brush my teeth',mins:5},
 {icon:'washHands',emoji:'🧼',ar:'أغسل إيدي',en:'Wash my hands',mins:2},
 {icon:'water',emoji:'💧',ar:'أشرب ماي',en:'Drink water',mins:2},
 {icon:'makeBed',emoji:'🛏️',ar:'أرتّب سريري',en:'Make my bed',mins:5},
 {icon:'toyBasket',emoji:'🧸',ar:'ألمّ ألعابي',en:'Put my toys away',mins:10},
 {icon:'packBag',emoji:'🎒',ar:'أجهّز جنطتي',en:'Pack my bag',mins:5},
 {icon:'helpHome',emoji:'🏠',ar:'أساعد بالبيت',en:'Help at home',mins:10}
]
// Custom presets are household data. A scheduled occurrence is a separate snapshot.
export const sideKey=task=>task.id||task.icon
export const sideList=f=>[...(f.customSides||[]),...sideTasks]
const validPoints=n=>n==='auto'||Number.isInteger(n)&&n>=0&&n<=5
function rememberPoints(f,key,value){
 f.sideStars??={}
 if(value==='auto')delete f.sideStars[key]
 else f.sideStars[key]=value
}
export const sideEstimate=(name,minutes)=>taskEstimate(name,normal(name),{minutes}).cost
export const sideGoal=x=>x?.id?.startsWith('once-')&&x.goal?.id===x.id
export const goalPoints=x=>sideGoal(x)?x.goal.points??1:1
export const icons=['car','food','toys','boy','blocks','moon','bag','ball','gift','screen','art','sun','ps5','machboos',...bonusIcons,...rewardIcons,...sideTasks.map(r=>r.icon),'ronaldo']
// Changing games never changes the slot, its completion or any review.
export const canChooseGame=x=>!!x?.options?.length&&(
 ['open','needs_help','withdrawn'].includes(x.state)||x.state==='done'&&!x.goal
)
// Order matches the 4 × 4 play sheet. The last cell is the custom-game icon.
export const choices={
 ball:['كرة القدم','Football'],blocks:['مكعبات','Blocks'],art:['رسم وتلوين','Colouring'],car:['سيارات','Cars'],
 bike:['السيكل','Bike'],scooter:['السكوتر','Scooter'],puzzle:['البازل','Puzzle'],figures:['اللعب بالشخصيات','Action figures'],
 basketball:['كرة السلة','Basketball'],tent:['بناء خيمة','Build a tent'],bubbles:['فقاعات الصابون','Bubbles'],jump:['النط والحركة','Jump around'],
 ps5:['السوني','PlayStation'],dad:['ألعب مع بابا','Play with Dad'],mom:['ألعب مع ماما','Play with Mum']
}
export const gameKeys=Object.keys(choices)
export const gameIcons=[...gameKeys,'robot']
export const gameList=c=>[...gameKeys.map(id=>({id,icon:id,ar:choices[id][0],en:choices[id][1]})),...c.games||[]]
export const gameOptions=x=>x.id==='play'&&!x.gameSet&&x.options?.join(',')==='ball,blocks,art'?[...gameKeys]:x.options
export const gameNames=(f,now)=>{
 const {date}=local(now,f.config.zone)
 const enabled=new Set([...(f.config.school||[]),...(f.config.holiday||[]),...(f.days?.[date]||[])].flatMap(r=>gameOptions(r)||[]))
 return gameList(f.config).filter(g=>enabled.has(g.id)).map(g=>g.ar)
}
export function playTarget(rows,minute){
 const slots=rows.filter(x=>x.end>minute&&canChooseGame(x))
 return slots.find(x=>x.start<=minute&&(['play','play-am','free-play'].includes(x.id)||x.id.startsWith('once-')))||slots.find(x=>x.id==='play')||slots[0]
}
export const colors=['#127555','#2468a7','#b13d39','#7548a7']
export const assert=(ok,code='INVALID')=>{if(!ok)throw Error(code)}
export function local(now,zone){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(x=>[x.type,x.value]))
 const date=[parts.year,parts.month,parts.day].join('-')
 return {date,minute:+parts.hour*60 + +parts.minute,weekday:new Date(date).getUTCDay()}
}
export const plus=(date,n)=>new Date(Date.parse(date)+86400000*n).toISOString().slice(0,10)
export const hm=n=>[Math.floor(n/60),n%60].map(v=>String(v).padStart(2,'0')).join(':')
export const minutes=str=>Number(str.split(':')[0])*60+Number(str.split(':')[1])
export function item(id,start,end,icon,ar,en,extra={}){
 return {id,start,end,icon,ar,en,mode:'fixed',options:[],goal:'',group:'',remind:0,...extra}
}
export function defaults(){
 const school=[item('ready',390,435,'sun','أجهّز نفسي','Get ready'),item('school',435,810,'bag','المدرسة والمواصلات','School and travel'),item('lunch',810,870,'machboos','غدا وراحة','Lunch and rest'),item('play',870,945,'ball','وقت اللعب','Play time',{options:[...gameKeys],gameSet:true}),item('tidy',945,960,'toys','أرتّب ألعابي','Tidy my toys',{mode:'duration',duration:10,goal:'tidy'}),item('snack',960,990,'food','وقت السناك','Snack time'),item('screen',990,1020,'screen','وقت الشاشة','Screen time',{remind:5,goal:'return'}),item('reward',1020,1035,'gift','وقت المكافأة','Reward time'),item('dinner',1035,1110,'food','لعب وعشا','Play and dinner'),item('sleep',1110,1170,'moon','أستعد للنوم','Get ready for bed')]
 const holiday=[item('ready',480,540,'sun','فطور وتجهيز','Breakfast and getting ready'),item('build',540,570,'blocks','أبني برج','Build a tower',{group:'pair'}),item('paint',570,600,'art','أرسم','Draw',{group:'pair'}),...structuredClone(school.slice(2))]
 return {zone:'Asia/Kuwait',deviceType:'tablet',nap:false,week:[0,1,2,3,4],school,holiday,bed:1170,from:1020,to:1035,
 goals:[{id:'tidy',ar:'حط خمس ألعاب بالسلة',en:'Put five toys in the basket',help:'',active:true},{id:'return',ar:'سلّم الجهاز بعد التنبيه',en:'Hand back the device after the alert',help:'',active:true}],
 rewards:[{id:'car',ar:'سباق السيارات',en:'Toy car race',icon:'car',cost:2,active:true},{id:'blocks',ar:'تحدّي المكعبات',en:'Block challenge',icon:'blocks',cost:2,active:true},{id:'art',ar:'لوحة بالألوان',en:'Painting time',icon:'art',cost:1,active:true}]}
}
export function family(name,child,zone='Asia/Kuwait'){
 return {name,child,config:{...defaults(),zone},version:0,days:{},exceptions:{},published:false,
 profile:{locale:'ar',avatar:0,color:0,number:0,sound:true,target:'car',ready:false},help:[],orders:[],audit:[],notes:'',balance:0}
}
const valid=(s,n=80)=>typeof s==='string'&&s.trim()&&s.length<=n
const texts=x=>valid(x.ar)&&valid(x.en)
const time=n=>Number.isInteger(n)&&n>=0&&n<1440
const unique=rows=>rows.every(x=>valid(x.id,50)&&/^[\w-]+$/.test(x.id))&&new Set(rows.map(x=>x.id)).size===rows.length
// Guest reports share the child request inbox. The ledger is still adult-only.
export const guestReport=(f,date)=>f.help.find(h=>h.type==='guest'&&h.date===date)
export const movieRequest=f=>f.help?.find(h=>h.type==='movieRequest'&&h.revision===f.movie?.revision)
export const movieCues=['شغّل المقطع','أطلب من أهلي','ناطر موافقة أهلي','تبي تستخدم نجمتين عشان تشوفه مرة ثانية؟','أشوفه مرة ثانية بنجمتين']
export const guestTask={ar:'أسلّم على الرياييل',en:'Greet our guests'}
export const morningSteps=[
 {id:'dress',ar:'ألبس ملابسي',en:'Get dressed',emoji:'👕'},
 {id:'wash',ar:'أغسل ويهي',en:'Wash my face',emoji:'💧'},
 {id:'brush',ar:'أفرّش أسناني',en:'Brush my teeth',emoji:'🪥'},
 {id:'greet',ar:'أقول صباح الخير',en:'Say good morning',emoji:'👋'}
]
export const opportunities=rows=>rows.flatMap(x=>x.steps||[x])
export function checkRows(rows,c){
 const enabledGames=new Set(gameList(c).map(g=>g.id))
 assert(Array.isArray(rows)&&rows.length<=40&&unique(rows))
 let end=0
 for(const x of rows){
  assert(time(x.start)&&time(x.end)&&x.end>x.start&&x.end<=c.bed&&texts(x)&&icons.includes(x.icon))
  assert(x.start>=end,'OVERLAP');end=x.end
  assert(x.mode==='fixed'||(x.mode==='duration'&&Number.isInteger(x.duration)&&x.duration>0&&x.duration<=x.end-x.start))
  assert(time(x.remind)&&x.remind<=x.end-x.start)
  assert(Array.isArray(x.options)&&new Set(x.options).size===x.options.length&&x.options.every(o=>enabledGames.has(o)))
  assert(!x.goal||c.goals.some(g=>g.id===x.goal))
  if(['screen','moon','food','machboos','bag'].includes(x.icon))assert(!x.group&&!x.options.length&&x.mode==='fixed')
  if(x.morning)assert(x.morning===true&&x.id==='ready'&&!x.goal&&!x.options.length&&!x.group&&x.mode==='fixed')
  if(x.group)assert(x.group==='pair')
 }
 const pair=rows.filter(x=>x.group)
 assert(!pair.length||pair.length===2&&pair[0].end===pair[1].start&&pair[0].end-pair[0].start===pair[1].end-pair[1].start)
}
export function validate(c){
 try{local(0,c.zone)}catch{throw Error('ZONE')}
 assert(['tablet','phone','desktop'].includes(c.deviceType||'tablet')&&(!c.nap||(time(c.napStart)&&time(c.napEnd)&&c.napStart<c.napEnd)))
 assert(c.week.every(time)&&c.week.every(n=>n<7)&&time(c.bed)&&time(c.from)&&time(c.to)&&c.from<c.to&&c.to<=c.bed,'WINDOW')
 assert(c.goals.length<=2&&unique(c.goals)&&c.goals.every(x=>texts(x)&&typeof x.help==='string'&&x.help.length<250))
 assert(c.rewards.length<=30&&unique(c.rewards)&&c.rewards.every(x=>validEvent(x.event)&&(!x.event||eventTime(x.event,c.zone)!=null)&&texts(x)&&(icons.includes(x.icon)||x.icon==='footballPS5'||isBadge(x.icon)||isPicture(x.icon))&&Number.isInteger(x.cost)&&x.cost>0&&x.cost<=50))
 if(c.games!==undefined)assert(Array.isArray(c.games)&&unique(c.games)&&c.games.every(g=>/^game-[a-f0-9-]{36}$/.test(g.id)&&valid(g.ar,32)&&g.en===g.ar&&gameIcons.includes(g.icon)))
 checkRows(c.school,c);checkRows(c.holiday,c)
}
function occurrence(row,config,date){
 const goal=config.goals.find(g=>g.active&&g.id===row.goal)
 return {id:row.id,morning:!!row.morning,key:date+'_'+row.id,ar:row.ar,en:row.en,icon:row.icon,start:row.start,end:row.end,options:[...gameOptions(row)],gameSet:true,group:row.group,mode:row.mode,duration:row.mode==='duration'?row.duration:null,remind:row.remind,goal:goal?{ar:goal.ar,en:goal.en,id:goal.id}:null,state:'open',elapsed:0}
}
export function prepare(f,now){
 const c=f.config,{date,minute}=local(now,c.zone)
 if(f.published&&!f.days[date]&&c.week) f.days[date]=(f.exceptions[date]||c[dayType(f,date)]).map(x=>occurrence(x,c,date))
 if(f.feeling?.until<=now)delete f.feeling
 if(!f.profile.medals){
  const legacy=medalBook(f)
  if(legacy.through)f.profile.medals=legacy
 }
 const cutoff=plus(date,-90)
 for(const days of [f.days,f.exceptions])for(const d of Object.keys(days))if(d<cutoff)delete days[d]
 f.help=f.help.filter(h=>!h.closed||h.at>now-90*86400000)
 const rows=f.days[date]||[]
 // Upgrade only the old stock trio. Explicit parent selections and past slots stay intact.
 for(const x of rows)if(x.end>minute&&x.id==='play'&&!x.gameSet){
  x.options=gameOptions(x);x.gameSet=true
 }
 for(const x of rows)if(x.resumeGame&&x.start<=minute&&minute<x.end){
  if(!x.choice&&x.options.includes(x.resumeGame)){
   x.choice=x.resumeGame
   const custom=c.games?.find(g=>g.id===x.choice)
   if(custom)x.customChoice={...custom}
  }
  delete x.resumeGame
 }
 for(const x of rows)if(x.morning){
  if(!x.steps)x.steps=morningSteps.map(goal=>({key:x.key+'.'+goal.id,goal,state:'open'}))
  for(const step of x.steps)step.start=x.start
  x.state=x.steps.every(s=>s.state==='approved'||s.state==='pending')?'done':'open'
 }
 return {date,minute,rows,current:rows.find(x=>x.start<=minute&&minute<x.end),next:rows.find(x=>x.start>minute)}
}
export function asSchedule(rows){
 // Same-minute completions belong to the daily record, not the editable timetable.
 return rows.filter(x=>!x.historyOnly).map(({id,start,end,icon,ar,en,options,group,mode,duration,remind,goal,morning})=>
  item(id,start,end,icon,ar,en,{options,gameSet:true,group,mode,duration,remind,morning:!!morning,goal:goal?.id||''}))
}
// A template can also retime upcoming activities, but only with explicit confirmation.
export function todayTimes(f,config,now){
 const {date,minute}=local(now,f.config.zone)
 const rows=f.days[date],type=dayType(f,date,config)
 if(!f.published||!rows||f.exceptions[date]||config.zone!==f.config.zone||
    type!==dayType(f,date))return null
 const changes=[]
 const updated=rows.map(x=>{
  const old=f.config[type].find(r=>r.id===x.id),next=config[type].find(r=>r.id===x.id)
  if(!old||!next||x.state!=='open'||x.start<=minute||next.start<=minute||
     (old.start===next.start&&old.end===next.end)||(x.start===next.start&&x.end===next.end))return x
  changes.push({id:x.id,start:next.start,end:next.end})
  return {...x,start:next.start,end:next.end}
 }).sort((a,b)=>a.start-b.start)
 if(!changes.length)return null
 checkRows(asSchedule(updated),{...config,bed:Math.min(config.bed,f.flex?.date===date?f.flex.bed:config.bed)})
 return {date,changes,updated}
}
export const isConsole=x=>x?.icon==='ps5'&&x.mode==='fixed'&&x.goal?.id==='return'
export function consoleCue(rows,minute){
 const row=rows.find(x=>isConsole(x)&&['open','needs_help','withdrawn'].includes(x.state)&&
   minute>=Math.max(x.start,x.end-x.remind)&&minute<x.end+5)
 if(!row)return null
 return {row,ended:minute>=row.end}
}
export function remaining(x,now,zone){
 const fixed=(x.end-local(now,zone).minute)*60000-now%60000
 return Math.max(0,Math.min(fixed,x.mode==='duration'?x.duration*60000-x.elapsed-(x.started?now-x.started:0):Infinity))
}
export const achievements=rows=>opportunities(rows).filter(x=>x.state==='approved').length
export const badgeIcons=['ball','bricks','treasure','racers','paintkit','tent','robot','wheel']
export const boxTreats=['treasure','penalty','bricks','racers','paintkit','tent','toys','cinema','park']
export function waitingTreats(f){
 return Object.entries(f.days).flatMap(([day,rows])=>rows.filter(r=>boxTreats.includes(r.boxTreat)&&!r.treatDone)
  .map(r=>({day,activity:r.boxTreat}))).sort((a,b)=>b.day.localeCompare(a.day))
}
export const earnedBadge=rows=>rows.find(row=>Number.isInteger(row.badge)&&badgeIcons[row.badge])?.badge
export function boxStatus(f,rows){
 const goal=f.boxGoal??3,count=achievements(rows),pick=earnedBadge(rows)
 const pending=opportunities(rows).filter(x=>x.state==='pending').length
 return {goal,count,pick,pending,opened:pick!=null,ready:pick!=null||count>=goal,left:Math.max(0,goal-count)}
}
// Preserve totals past the schedule retention window. Older days only stored the badge on a row.
export function medalBook(f){
 const saved=f.profile.medals
 const counts=badgeIcons.map((_,i)=>saved?.counts[i]||0)
 let through=saved?.through||'',last=saved?.last
 for(const day of Object.keys(f.days).sort()){
  if(day<=through)continue
  const pick=earnedBadge(f.days[day])
  if(pick!=null){counts[pick]++;through=day;last=pick}
 }
 return {counts,through,last}
}
function awardBadge(f,rows,date,seed){
 const box=boxStatus(f,rows)
 if(box.opened)return
 assert(rows.length&&box.ready,'FORBIDDEN')
 const book=medalBook(f)
 assert(book.through<date,'EXPIRED')
 const low=Math.min(...book.counts)
 let pool=book.counts.map((_,i)=>i).filter(i=>book.counts[i]===low)
 if(pool.length>1)pool=pool.filter(i=>i!==book.last)
 const pick=f.boxPlans?.[date]??pool[seed%pool.length]
 rows[0].badge=pick
 const activity=f.treatPlans?.[date]
 if(boxTreats.includes(activity))rows[0].boxTreat=activity
 book.counts[pick]++
 f.profile.medals={counts:book.counts,through:date,last:pick}
}
export function weekProgress(f,date,minute=1440){
 return Array.from({length:7},(_,i)=>{
  const day=plus(date,i-6),rows=f.days[day]||[]
  const tasks=opportunities(rows).filter(x=>x.goal&&(day!==date||x.start<=minute))
  return {day,total:tasks.length,approved:achievements(tasks),pending:tasks.filter(x=>x.state==='pending').length}
 })
}
export function routineStatus(x,minute){
 const tasks=x.steps||[x]
 if(tasks.every(t=>t.state==='approved'||(!t.goal&&t.state==='done')))return 'finishedTask'
 if(tasks.some(t=>t.state==='pending'))return 'awaitParent'
 if(tasks.some(t=>t.state==='needs_help'))return 'tryTogether'
 if(minute>=x.end)return 'elapsedSlot'
 return x.start<=minute?'home':''
}
export function jarAmount(f){
 const reward=f.jar&&f.config.rewards.find(r=>r.active&&r.id===f.jar.id)
 return reward?Math.min(f.jar.amount,reward.cost,f.balance):0
}
export const spendable=(f,id)=>f.balance-(id&&id===f.jar?.id?0:jarAmount(f))
export const jarLimit=f=>Math.max(0,f.balance-(f.movie?.replayApproved?2:0))
const guestWin=(f,d)=>guestReport(f,d)?.state==='approved'
const totalWins=f=>f.wins??(achievements(Object.values(f.days).flat())+f.help.filter(h=>h.type==='guest'&&h.state==='approved').length)
export function journey(f,date,minute){
 if(f.journey)return f.journey
 const days=weekProgress(f,date,minute)
 for(const d of days){
  const greeting=guestReport(f,d.day)
  if(greeting?.state==='approved')d.approved++
  if(greeting?.state==='pending')d.pending++
 }
 const memories=[]
 for(const d of Object.keys(f.days).concat(f.help.filter(h=>h.type==='guest').map(h=>h.date)).filter((d,i,a)=>d<=date&&a.indexOf(d)===i).sort().reverse()){
  const goals=opportunities(f.days[d]||[]).filter(x=>x.goal&&x.state==='approved').map(x=>x.goal)
  if(guestWin(f,d))goals.push(guestTask)
  if(goals.length)memories.push({day:d,goals:goals.map(({ar,en})=>({ar,en}))})
  if(memories.length===14)break
 }
 const q=f.challenge
 let challenge
 if(q&&q.start>=plus(date,-90)){
  const end=plus(q.start,6)
  const child=Array.from({length:7},(_,i)=>plus(q.start,i)).filter(d=>d<=date&&(achievements(f.days[d]||[])||guestWin(f,d))).length
  challenge={end,partner:q.partner,habit:q.habit,adult:q.marks.length,marked:q.marks.includes(date),child,over:date>end}
 }
 return {days,memories,challenge,wins:totalWins(f)}
}
// Snapshot the effective time, including a paid order that has left the shop.
export function rewardTimes(f){
 const times=new Map(),ordered=new Set()
 const add=(key,reward,day)=>{
  const event=eventFor(reward)||(day?{date:day,minute:dayTiming(f,day).from}:null)
  times.set(key,{at:eventTime(event,f.config.zone),reward})
 }
 for(const order of f.orders){
  if(order.kit||!['requested','scheduled'].includes(order.state))continue
  ordered.add(order.reward.id)
  add('order:'+order.id,order.reward,order.date)
 }
 for(const r of f.config.rewards)if(r.active&&!ordered.has(r.id))add('reward:'+r.id,r)
 return times
}
export function changedAppointment(before,f,now){
 let nearest
 for(const [key,x] of rewardTimes(f)){
  if(!before.has(key)||x.at<=now||before.get(key).at===x.at)continue
  if(!nearest||x.at<nearest.at)nearest=x
 }
 return nearest
}
export function slot(f,now,delay=0){
 const c=f.config,{date,minute}=local(now,c.zone)
 let d=plus(date,Math.max(delay,minute>=dayTiming(f,date).to?1:0))
 while(f.orders.some(o=>!o.kit&&!eventFor(o.reward)&&o.date===d&&['scheduled','delivered'].includes(o.state)))d=plus(d,1)
 return d
}
export function profile(p,c,canUsePhoto=false){
 const {locale,avatar,color,number,sound,target,ready}=p
 assert(['ar','en'].includes(locale)&&([0,1,2,3].includes(avatar)||(avatar===4&&canUsePhoto))&&[0,1,2,3].includes(color)&&[0,7,9,10].includes(number)&&typeof sound==='boolean')
 assert(!target||c.rewards.some(x=>x.active&&x.id===target))
 return {locale,avatar,color,number,sound,target,ready:!!ready}
}
export function apply(f,a,role,actor,now,request,boxSeed=parseInt(String(request).slice(0,8),16)>>>0){
 const {date,minute,current,rows}=prepare(f,now),c=f.config
 const adult=role==='adult',child=role==='child'
 let entry=null
 const money=(type,amount,source,reason='',rewardId)=>{
  assert(adult,'FORBIDDEN');assert(f.balance+amount>=0,'INSUFFICIENT_STARS')
  if(amount<0)assert(spendable(f,rewardId)+amount>=0,'JAR_RESERVED')
  if(type==='earn')f.wins=totalWins(f)+1
  f.balance+=amount;entry={type,amount,source,actor,at:now,reason}
 }
 const reason=()=>{assert(valid(a.reason,180),'REASON');return a.reason.trim()}
 const same=()=>assert(a.version===f.version,'STALE_VERSION')
 const active=()=>{assert(current&&a.key===current.key,'EXPIRED');return current}
 const deferred=()=>{
  if(!a.queued||typeof a.key!=='string')return
  const day=a.key.slice(0,10)
  if(day<plus(date,-7)||day>date)return
  return opportunities(f.days[day]||[]).find(s=>s.key===a.key&&s.goal&&(day<date||s.start<=minute))
 }
 if(a.op==='profile'){
  if(adult)same()
  const medals=f.profile.medals,worn=f.profile.outfit
  f.profile=profile(a.profile,c,!!f.photo)
  if(medals)f.profile.medals=medals
  if(worn)f.profile.outfit=worn
 }else if(child){
  switch(a.op){
   case 'pickStory':{
    const row=active()
    assert(f.published&&bedtimeRow(row),'EXPIRED')
    assert(typeof a.id==='string'&&bedtimeBooks(f).some(book=>book.id===a.id),'INVALID')
    row.storyId=a.id
    break}
   case 'surprise':
    assert(date===a.date,'EXPIRED')
    awardBadge(f,rows,date,boxSeed)
    break
   case 'choice':{
    const x=deferred()||active()
    assert(canChooseGame(x)&&x.options.includes(a.value),'FORBIDDEN')
    x.choice=a.value
    const custom=c.games?.find(g=>g.id===a.value)
    if(custom)x.customChoice={...custom}
    else delete x.customChoice
    break}
   case 'swap':{
    const pair=rows.filter(x=>x.group==='pair')
    assert(a.date===date&&pair.length===2&&pair.every(x=>x.start>minute)&&pair[0].key===a.key,'EXPIRED')
    const [x,y]=pair;[x.start,y.start]=[y.start,x.start];[x.end,y.end]=[y.end,x.end];rows.sort((x,y)=>x.start-y.start);break}
   case 'timer':{
    const x=active();assert(x.mode==='duration'&&remaining(x,now,c.zone)>0&&x.state==='open'&&a.running===!!x.started,'EXPIRED')
    if(x.started){x.elapsed+=now-x.started;delete x.started}else x.started=now
    break}
   case 'handoff':{
    const past=deferred()
    if(past&&isConsole(past)&&(a.key.slice(0,10)<date||past.end<=minute)){
     assert(['open','needs_help','withdrawn'].includes(past.state),'EXPIRED')
     Object.assign(past,{state:'pending',request,sent:now})
     break
    }
    const cue=consoleCue(rows,minute)
    assert(cue?.ended&&a.key===cue.row.key,'EXPIRED')
    Object.assign(cue.row,{state:'pending',request,sent:now})
    break}
   case 'done':{
    // Offline reports for a finished slot still require the same adult review.
    const x=deferred()||(current?.steps?current.steps.find(s=>s.key===a.key):active())
    assert(x,'EXPIRED');assert(!x.options?.length||x.choice,'CHOOSE')
    if(['open','needs_help','withdrawn'].includes(x.state)){x.state=x.goal?'pending':'done';x.request=request;x.sent=now}
    break}
   case 'movieRequest':{
    assert(f.movie?.views===1&&a.revision===f.movie.revision,'EXPIRED')
    assert(!f.movie.replayApproved&&!movieRequest(f),'PENDING')
    assert(spendable(f)>=2,'INSUFFICIENT_STARS')
    f.help.push({type:'movieRequest',revision:a.revision,request,at:now,state:'pending'})
    break}
   case 'guestDone':{
    assert(a.date===date,'EXPIRED')
    const old=guestReport(f,date)
    assert(!old||old.state==='retry','ALREADY_REVIEWED')
    if(old)f.help.splice(f.help.indexOf(old),1)
    f.help.push({type:'guest',date,state:'pending',request,at:now})
    break}
   case 'help':case 'break':
    assert(a.date===date,'EXPIRED')
    if(!f.help.some(x=>!x.closed&&x.type===a.op&&x.at>now-30000))f.help.push({id:request,type:a.op,at:now,key:current?.key||''})
    break
   case 'feel':assert(moods.includes(a.value));f.feeling={value:a.value,until:now+86400000};break
   case 'wear':{
    const item=outfit(a.id)
    assert(item&&owns(f,item.id),'FORBIDDEN')
    assert(a.previous===(f.profile.outfit?.[item.slot]||''),'STALE_VERSION')
    f.profile=dressed(f.profile,item.id)
    if(a.previous===item.id)delete f.profile.outfit[item.slot]
    break}
   case 'request':{
    if(a.kit===true){
     const item=outfit(a.id)
     assert(item&&a.cost===item.cost,'EXPIRED')
     assert(!owns(f,item.id)&&!f.orders.some(o=>o.kit&&o.reward.id===item.id&&o.state==='requested'),'PENDING')
     assert(spendable(f)>=item.cost,'INSUFFICIENT_STARS')
     const {id,ar,en,icon,cost}=item
     f.orders.push({id:request,kit:true,reward:{id,ar,en,icon,cost},state:'requested',at:now})
     break
    }
    const reward=c.rewards.find(r=>r.active&&r.id===a.id)
    assert(reward&&reward.cost===a.cost,'EXPIRED')
    const appointment=eventFor(reward)
    if(appointment){
     assert(!pastEvent(appointment,now,c.zone)&&appointment.date>=date,'EXPIRED')
     assert(!f.orders.some(o=>!o.kit&&o.reward.id===reward.id&&(o.state==='scheduled'||o.state==='delivered'&&o.date===appointment.date)),'PENDING')
    }
    assert(spendable(f,reward.id)>=reward.cost,'INSUFFICIENT_STARS')
    assert(!f.orders.some(o=>o.state==='requested'&&o.reward.id===a.id),'PENDING')
    f.orders.push({id:request,reward:structuredClone(reward),state:'requested',at:now});break}
   default:throw Error('FORBIDDEN')
  }
 }else{
  assert(adult,'FORBIDDEN')
  switch(a.op){
   case 'orderTime':{
    same()
    const o=f.orders.find(x=>x.id===a.id)
    assert(o&&!o.kit&&o.state==='scheduled','ALREADY_REVIEWED')
    assert(o.date===a.previousDate,'STALE_VERSION')
    assert(a.event!==undefined&&validEvent(a.event))
    if(a.event)assert(eventTime(a.event,c.zone)>now,'EXPIRED')
    // Only update the paid order snapshot, including rewards removed from the shop.
    const fallback=eventFor(o.reward)?slot(f,now):o.date
    timeOrder(o,{event:a.event},fallback)
    o.customTime=true
    o.updated=now
    f.version++
    break}
   case 'rewardTime':{
    same()
    const r=c.rewards.find(r=>r.id===a.id)
    assert(r&&a.event!==undefined&&validEvent(a.event))
    if(a.event)assert(eventTime(a.event,c.zone)>now,'EXPIRED')
    r.event=a.event
    for(const o of f.orders)if(!o.kit&&!o.customTime&&o.reward.id===r.id)timeOrder(o,r,eventFor(o.reward)?slot(f,now):o.date)
    f.version++
    break}
   case 'saveJar':{
    assert(a.previous===(f.jar?.revision||''),'STALE_VERSION')
    assert(a.balance===f.balance,'BALANCE_CHANGED')
    if(a.amount===0){delete f.jar;break}
    const reward=c.rewards.find(r=>r.active&&r.id===a.id)
    assert(reward&&a.cost===reward.cost,'EXPIRED')
    assert(Number.isInteger(a.amount)&&a.amount>0&&a.amount<=reward.cost)
    assert(a.amount<=jarLimit(f),'INSUFFICIENT_STARS')
    f.jar={id:a.id,amount:a.amount,revision:request}
    break}
   case 'challenge':{
    const q=f.challenge
    assert(a.previous===(q?.revision||''),'STALE_VERSION')
    assert(a.date===date,'EXPIRED')
    if(a.value==='stop'){delete f.challenge;break}
    if(a.value==='mark'){
     assert(q&&date>=q.start&&date<=plus(q.start,6)&&!q.marks.includes(date),'EXPIRED')
     q.marks.push(date);q.revision=request;break
    }
    assert(a.value==='start'&&(!q||date>plus(q.start,6)))
    assert(['dad','mom'].includes(a.partner)&&['walk','book','tidy'].includes(a.habit))
    f.challenge={start:date,partner:a.partner,habit:a.habit,revision:request,marks:[]}
    break}
   case 'trial':{
    assert(a.date===date,'EXPIRED')
    assert(a.previous===(f.trial?.revision||''),'STALE_VERSION')
    if(a.restart){
     assert(f.trial&&date>plus(f.trial.start,13),'EXPIRED')
     f.trial={start:date,logs:{},revision:request}
     break
    }
    assert([0,1,2].includes(a.value)&&typeof a.note==='string'&&a.note.length<=120)
    const study=f.trial||{start:date,logs:{}}
    assert(date>=study.start&&date<=plus(study.start,13),'EXPIRED')
    study.logs[date]={value:a.value,note:a.note.trim()}
    study.revision=request;f.trial=study
    break}
   case 'phoneControl':{
    // Optimistic versioning prevents an old screen from undoing the other parent's changes.
    const old=f.iphone
    assert(a.previous===(old?.version||''),'STALE_VERSION')
    if(a.mode==='connect'){
     assert(!old)
     f.iphone={id:request,version:request,mode:'block'}
    }else{
     assert(old,'EXPIRED')
     if(a.mode==='disconnect')delete f.iphone
     else if(a.mode==='temporary'||a.mode==='pause'){
      assert(Number.isInteger(a.minutes)&&a.minutes>=1&&a.minutes<=120)
      f.iphone={...old,version:request,until:now+a.minutes*60000,paused:a.mode==='pause'}
     }else if(a.mode==='custom'){
      assert(Number.isInteger(a.start)&&Number.isInteger(a.end)&&a.start>=0&&a.end<=1439&&a.start<a.end)
      assert(Array.isArray(a.days)&&a.days.length>=1&&a.days.length<=7&&new Set(a.days).size===a.days.length&&a.days.every(d=>Number.isInteger(d)&&d>=0&&d<=6))
      f.iphone={...old,version:request,mode:'custom',window:{start:a.start,end:a.end,days:a.days},until:0,paused:false}
     }else if(a.mode==='resume'){
      f.iphone={...old,version:request,until:0,paused:false}
     }else{
      assert(['schedule','block'].includes(a.mode))
      f.iphone={...old,version:request,mode:a.mode,until:0,paused:false}
     }
    }
    break}
   case 'calendarMode':{
    same()
    assert(a.date===date,'EXPIRED')
    assert(f.published&&['regular','manual','asa'].includes(a.mode)&&typeof a.early==='boolean')
    const next={...f,calendarMode:a.mode,earlyWinter:a.mode==='asa'&&a.early}
    const before=dayType(f,date),after=dayType(next,date)
    const upgrade=!f.holidayPrepared&&a.mode!=='regular'
    const config=upgrade?{...c,holiday:balancedHoliday(c)}:c
    if(upgrade)checkRows(config.holiday,config)
    if(!f.exceptions[date]&&(before!==after||upgrade&&after==='holiday')){
     const updated=switchToday(rows,config[after],config,date,minute)
     checkRows(asSchedule(updated),{...config,goals:updated.map(r=>r.goal).filter(Boolean)})
     f.days[date]=updated
    }
    f.calendarMode=next.calendarMode
    f.earlyWinter=next.earlyWinter
    if(upgrade){f.config=config;f.holidayPrepared=true}
    f.version++
    prepare(f,now)
    break}
   case 'publish':{
    same();validate(a.config);assert(a.confirm===true)
    if(a.today){
     const plan=todayTimes(f,a.config,now)
     assert(plan&&plan.date===a.today.date&&JSON.stringify(plan.changes)===JSON.stringify(a.today.changes),'EXPIRED')
     f.days[date]=plan.updated
    }
    f.rewardMemory=rememberRewards(f.rewardMemory,a.config.rewards,f.config.rewards)
    f.config=a.config;f.published=true;f.version++
    for(const o of f.orders){
     const r=f.config.rewards.find(r=>r.id===o.reward.id)
     if(r&&!o.customTime&&r.event!==undefined&&JSON.stringify(r.event)!==JSON.stringify(o.reward.event))timeOrder(o,r,eventFor(o.reward)?slot(f,now):o.date)
    }
    if(f.jar){
     const amount=jarAmount(f)
     if(!amount)delete f.jar
     else if(amount!==f.jar.amount)f.jar={...f.jar,amount,revision:request}
    }
    if(!a.config.rewards.some(r=>r.active&&r.id===f.profile.target))f.profile.target=a.config.rewards.find(r=>r.active)?.id||''
    prepare(f,now);break
   }
   case 'gamePlan':{
    same()
    const target=playTarget(rows,minute)
    assert(a.date===date&&a.slot===(target?.key||''),'EXPIRED')
    assert(typeof a.regular==='boolean'&&(target||a.regular),'EXPIRED')
    const library=gameList(c)
    assert(Array.isArray(a.ids)&&new Set(a.ids).size===a.ids.length&&a.ids.every(id=>library.some(g=>g.id===id)))
    const ids=[...a.ids]
    let extra
    if(a.name){
     assert(valid(a.name,32)&&gameIcons.includes(a.icon)&&/^[a-f0-9-]{36}$/.test(request))
     const name=a.name.trim().replace(/\s+/g,' ')
     const key=s=>normal(s)||s.toLowerCase().trim()
     assert(!library.some(g=>[g.ar,g.en].some(s=>key(s)===key(name))),'gameExists')
     extra={id:'game-'+request,ar:name,en:name,icon:a.icon}
     ids.push(extra.id)
    }
    assert(ids.length,'gameRequired')
    const templates=[...c.school,...c.holiday].filter(x=>x.id==='play'&&x.options.length)
    if(a.regular)assert(templates.length,'EXPIRED')
    if(extra)(c.games??=[]).push(extra)
    if(a.regular)for(const row of templates){row.options=[...ids];row.gameSet=true}
    if(target){
     target.options=ids;target.gameSet=true
     if(target.choice&&!ids.includes(target.choice)){
      delete target.choice;delete target.customChoice
     }
    }
    f.version++
    break}
   case 'bedAlarm':
    same()
    assert(typeof a.enabled==='boolean')
    f.bedAlarm=a.enabled
    f.version++
    break
   case 'saveSide':{
    same()
    const list=f.customSides||[],id=a.id??'side-'+request
    const index=list.findIndex(x=>x.id===id)
    assert(a.id==null?index===-1:index>=0,'STALE_VERSION')
    assert(valid(a.label,60)&&icons.includes(a.icon)&&time(a.mins)&&a.mins>0&&validPoints(a.points))
    const name=a.label.trim().replace(/\s+/g,' ')
    const key=s=>normal(s)||s.trim()
    assert(!sideList(f).some(x=>sideKey(x)!==id&&[x.ar,x.en].some(s=>key(s)===key(name))),'sideDuplicate')
    const saved={id,ar:name,en:name,icon:a.icon,mins:a.mins}
    // Validate both operations before changing either the family list or the day.
    if(a.startNow===true){
     const plan=nowPlan(f,{...a,play:false,key:undefined,preset:undefined,label:name,length:a.mins},now,request)
     f.days[date]=plan.updated
     f.exceptions[date]=plan.schedule
     f.flex=plan.timing
    }
    if(index<0)list.unshift(saved)
    else list[index]=saved
    f.customSides=list
    rememberPoints(f,id,a.points)
    f.version++
    break}
   case 'removeSide':{
    same()
    const index=f.customSides?.findIndex(x=>x.id===a.id)
    assert(index>=0,'STALE_VERSION')
    f.customSides.splice(index,1)
    if(f.sideStars)delete f.sideStars[a.id]
    f.version++
    break}
   case 'saveSequence':{
    same()
    const presets=f.sequencePresets||[]
    const id=a.id||request
    assert(!a.id||presets.some(x=>x.id===a.id),'STALE_VERSION')
    assert(valid(a.name,40))
    const name=a.name.trim(),key=s=>s.normalize('NFKC').replace(/\s+/g,' ').trim().toLowerCase()
    assert(!presets.some(x=>x.id!==id&&key(x.name)===key(name)),'sideDuplicate')
    assert(a.id||presets.length<40,'sequenceFull')
    const saved={id,name,items:sequenceItems(a.items)}
    f.sequencePresets=a.id?presets.map(x=>x.id===id?saved:x):[saved,...presets]
    f.version++
    break}
   case 'removeSequence':{
    same()
    assert(f.sequencePresets?.some(x=>x.id===a.id),'STALE_VERSION')
    f.sequencePresets=f.sequencePresets.filter(x=>x.id!==a.id)
    f.version++
    break}
   case 'sequence':case 'nextNow':case 'adjustTime':case 'startNow':case 'flex':{
    same()
    const plan=a.op==='adjustTime'?adjustTimePlan(f,a,now):a.op==='nextNow'?advancePlan(f,a,now):a.op==='flex'?flexPlan(f,a,now):nowPlan(f,a,now,request)
    if(a.op==='flex')assert(plan.updated.every((x,i)=>x.key===a.keys?.[i]),'STALE_VERSION')
    if(plan.preference)rememberPoints(f,plan.preference.key,plan.preference.value)
    if(plan.timeBase)f.timeBase=plan.timeBase
    else delete f.timeBase
    f.days[date]=plan.updated
    f.exceptions[date]=plan.schedule
    f.flex=plan.timing
    f.version++
    break}
   case 'exception':{
    same();assert(f.published&&/^\d{4}-\d\d-\d\d$/.test(a.date)&&a.date>=date&&plus(a.date,0)===a.date)
    checkRows(a.rows,{...c,bed:dayTiming(f,a.date).bed})
    if(a.date===date){
     const past=rows.filter(x=>x.start<=minute)
     for(const x of a.rows){
      const old=rows.find(r=>r.id===x.id)
      if(x.start<=minute||old?.start<=minute)assert(old&&x.start===old.start&&x.end===old.end,'EXPIRED')
     }
     const future=a.rows.filter(x=>x.start>minute&&!past.some(p=>p.id===x.id))
     assert(!current||!future.length||current.end<=future[0].start,'OVERLAP')
     f.days[date]=past.concat(future.map(x=>occurrence(x,c,date)))
    }
    f.exceptions[a.date]=a.rows;f.version++;break}
   case 'movieDecision':{
    const pending=movieRequest(f)
    assert(f.movie?.views===1&&pending&&pending.request===a.request&&pending.state===a.state,'ALREADY_REVIEWED')
    assert(a.value==='approve'||a.value==='decline'&&pending.state==='pending')
    if(a.value==='approve'){
     assert(spendable(f)>=2,'INSUFFICIENT_STARS')
     f.movie.replayApproved=true
     f.help.splice(f.help.indexOf(pending),1)
    }else{
     pending.state='declined'
     pending.closed=true
    }
    break}
   case 'movieSet':{
    assert((f.movieRevision||0)===a.revision,'STALE_VERSION')
    if(a.id===null)delete f.movie
    else{
     assert(typeof a.id==='string'&&/^[A-Za-z0-9_-]{11}$/.test(a.id)&&valid(a.name))
     const views=Object.hasOwn(f.movieHistory||{},a.id)?f.movieHistory[a.id]:0
     f.movie={id:a.id,name:a.name.trim(),views,revision:request}
    }
    f.help=f.help.filter(h=>h.type!=='movieRequest')
    delete f.lastMovieStart
    f.movieRevision=(f.movieRevision||0)+1
    break}
   case 'guestReview':{
    assert(a.date===date||/^\d{4}-\d\d-\d\d$/.test(a.date)&&a.date<date,'EXPIRED')
    const old=guestReport(f,a.date)
    assert(old?.state!=='approved'&&old?.request===a.request,'ALREADY_REVIEWED')
    assert(old?.state==='pending'||a.date===date&&a.value==='approved','EXPIRED')
    assert(['approved','retry'].includes(a.value))
    if(a.value==='approved')money('earn',1,a.date+'_guestGreeting',guestTask.ar)
    if(old)f.help.splice(f.help.indexOf(old),1)
    f.help.push({type:'guest',date:a.date,state:a.value,closed:true,at:now})
    break}
   case 'review':{
    const x=opportunities(Object.values(f.days).flat()).find(x=>x.key===a.key)
    assert(x?.goal&&(x.key.slice(0,10)<date||x.start<=minute),'EXPIRED')
    assert(x.state!=='approved'&&(a.direct?x.state!=='pending':x.state==='pending'&&a.request===x.request),'ALREADY_REVIEWED')
    assert(['approved','needs_help','withdrawn'].includes(a.value))
    if(a.value==='approved'){
     const count=goalPoints(x)
     assert(Number.isInteger(count)&&count>=1&&count<=5)
     money('earn',count,x.key,sideGoal(x)?x.goal.ar:'')
    }
    if(a.value==='needs_help')x.assisted=true
    x.state=a.value;x.by=actor;x.reviewed=now;break}
   case 'close':{const h=f.help.find(x=>!['guest','movieRequest'].includes(x.type)&&x.id===a.id);assert(h);h.closed=true;break}
   case 'boxPlan':{
    assert(a.date===date,'EXPIRED')
    assert(a.revision===(f.boxRevision||0),'STALE_VERSION')
    assert(Number.isInteger(a.goal)&&a.goal>=1&&a.goal<=5)
    const plans={},treats={}
    for(const [day,pick,gift] of [[date,a.today,a.giftToday],[plus(date,1),a.tomorrow,a.giftTomorrow]]){
     assert(Number.isInteger(pick)&&pick>=-1&&pick<badgeIcons.length)
     assert(gift===''||boxTreats.includes(gift))
     if(earnedBadge(f.days[day]||[])!=null)continue
     if(pick!==-1)plans[day]=pick
     if(gift)treats[day]=gift
    }
    f.boxGoal=a.goal;f.boxPlans=plans;f.treatPlans=treats;f.boxRevision=a.revision+1
    break}
   case 'deliverTreat':{
    const row=f.days[a.date]?.find(x=>x.boxTreat===a.activity&&boxTreats.includes(x.boxTreat))
    assert(row&&!row.treatDone,'ALREADY_REVIEWED')
    row.treatDone=true;break}
   case 'note':assert(typeof a.value==='string'&&a.value.length<=1000);same();f.notes=a.value;f.version++;break
   case 'settings':same();assert(valid(a.name,40)&&valid(a.child,40));f.name=a.name;f.child=a.child;f.version++;break
   case 'order':{
    const o=f.orders.find(x=>x.id===a.id)
    assert(o&&['requested','scheduled'].includes(o.state)&&a.state===o.state,'ALREADY_REVIEWED')
    if(a.value==='approve'){
     if(o.kit){
      const item=outfit(o.reward.id)
      assert(o.state==='requested'&&item&&o.reward.cost===item.cost&&!owns(f,item.id),'EXPIRED')
      money('redeem',-item.cost,o.id,item.ar)
      f.closet=[...(f.closet||[]),item.id]
      f.profile=dressed(f.profile,item.id)
      Object.assign(o,{paidBalance:f.balance,date,state:'delivered',by:actor,approved:now,updated:now})
      break
     }
     assert(o.state==='requested'&&c.rewards.some(r=>r.active&&r.id===o.reward.id),'EXPIRED')
     const appointment=eventFor(o.reward)
     if(appointment)assert(eventTime(appointment,c.zone)>now,'EXPIRED')
     money('redeem',-o.reward.cost,o.id,o.reward.ar,o.reward.id)
     if(o.reward.id===f.jar?.id)delete f.jar
     o.paidBalance=f.balance
     o.date=appointment?.date||slot(f,now);o.state='scheduled';o.by=actor;o.approved=now
    }else if(a.value==='cancel'){
     o.reason=reason();if(o.state==='scheduled')money('refund',o.reward.cost,o.id,o.reason)
     o.state='cancelled'
    }else if(a.value==='delay'){
     assert(o.state==='scheduled'&&!eventFor(o.reward));o.reason=reason();o.date=slot(f,now,Math.max(1,Math.round((Date.parse(o.date)-Date.parse(date))/86400000)+1))
    }else{
     const event=eventFor(o.reward)
     assert(a.value==='deliver'&&o.state==='scheduled'&&(event?event.minute!=null&&now>=eventTime(event,c.zone):date===o.date&&minute>=dayTiming(f,date).from&&minute<dayTiming(f,date).to),'WINDOW')
     o.state='delivered'
    }
    o.updated=now;break}
   case 'deduct':{
    assert(Number.isInteger(a.amount)&&a.amount>=1&&a.amount<=5)
    assert(valid(a.reason,120),'REASON')
    assert(a.balance===f.balance,'BALANCE_CHANGED')
    money('deduct',-a.amount,'deduct-'+request,a.reason.trim())
    break}
   case 'bonus':{
    assert(Number.isInteger(a.amount)&&a.amount>=1&&a.amount<=5&&typeof a.reason==='string'&&a.reason.length<=120)
    money('bonus',a.amount,'bonus-'+request,a.reason.trim())
    break}
   case 'correction':assert([1,-1].includes(a.amount)&&valid(a.id));money('correction',a.amount,a.id,reason());break
   default:throw Error('FORBIDDEN')
  }
 }
 if(adult)f.audit=[{actor,op:a.op,at:now,object:a.key||a.id||'',value:a.value&&['order','review','movieDecision'].includes(a.op)?a.value:''},...f.audit].slice(0,250)
 return entry
}
function forChild({by,request,reviewed,assisted,steps,...x}){
 if(steps)x.steps=steps.map(forChild)
 return x
}
export function childView(f,now){
 const {date,minute,rows,current}=prepare(f,now)
 // Only share the readable books during the actual bedtime preparation slot.
 const books=f.published&&bedtimeRow(current)?{bedtimeBooks:(f.aiBooks||[]).map(({id,story})=>({id,story}))}:{}
 const feeling=f.feeling&&moods.includes(f.feeling.value)?{value:f.feeling.value,until:f.feeling.until}:undefined
 return {...books,closet:f.closet||[],journey:journey(f,date,minute),jar:f.jar?{id:f.jar.id,amount:jarAmount(f)}:undefined,child:f.child,profile:f.profile,bedAlarm:f.bedAlarm!==false,feeling,movie:f.movie?{...f.movie,requestState:movieRequest(f)?.state}:undefined,guestStatus:guestReport(f,date)?.state,flex:f.flex?.date===date?f.flex:undefined,waitingTreats:waitingTreats(f),boxGoal:f.boxGoal??3,config:{games:f.config.games?.filter(g=>rows.some(x=>x.options?.includes(g.id))),zone:f.config.zone,bed:f.config.bed,from:f.config.from,to:f.config.to,rewards:f.config.rewards.filter(r=>r.active)},days:{[date]:rows.map(forChild)},published:f.published,exceptions:{},help:[],balance:f.balance,orders:f.orders.filter(o=>o.state!=='cancelled'&&(o.state!=='delivered'||o.date===date)).map(({id,reward,state,date,paidBalance,approved,kit})=>({id,reward,state,date,paidBalance,approved,...(kit?{kit:true}:{})}))}
}

// Only today's actual occurrences move. Keep keys and review/timer state intact.
export const dayTiming=(f,date)=>f.flex?.date===date?f.flex:f.config
export const movable=x=>x&&x.state==='open'&&!x.started&&!x.elapsed&&!x.choice&&
 !x.steps?.some(s=>s.state!=='open'||s.request)&&!x.request
export function flexPlan(f,a,now){
 const {date,minute}=local(now,f.config.zone)
 assert(f.published&&date===a.date,'EXPIRED')
 const rows=f.days[date]||[],bed=a.bed
 assert(time(bed)&&bed>minute,'flexTime')
 if(a.bedOnly===true){
  const last=rows.at(-1),first=rows.findIndex(r=>r.end>minute)
  if(!last||first===-1||last.id!=='sleep'&&last.end<=bed){
   return checkedFlex(f,date,rows,structuredClone(rows),rows.length,bed,false)
  }
  // Keep the bedtime routine next to lights out without stretching the whole day.
  if(last.id==='sleep'&&bed>last.start){
   const start=last.start>minute&&movable(last)?Math.max(last.start,bed-(last.end-last.start)):last.start
   return flexPlan(f,{...a,bedOnly:false,key:last.key,start,end:bed},now)
  }
  assert(a.fit===true,'flexFit')
  const row=rows[first],start=row.start
  const latest=bed-rows.slice(first+1).reduce((n,r)=>n+Math.min(5,r.end-r.start),0)
  const end=Math.min(row.end,latest)
  assert(end>Math.max(start,minute),'flexShort')
  const plan=flexPlan(f,{...a,bedOnly:false,key:row.key,start,end},now)
  return {...plan,fit:true}
 }
 const index=rows.findIndex(x=>x.key===a.key)
 assert(index>=0,'EXPIRED')
 const {start,end}=a
 assert(time(start)&&time(end)&&time(bed)&&end>start&&bed>=end,'flexTime')
 const first=rows[index],tail=rows.slice(index+1)
 const previous=rows[index-1]
 const trimPrevious=previous&&start<previous.end
 if(trimPrevious){
  assert(a.fit===true&&start>=minute&&start>previous.start&&previous.end>minute&&
   (movable(previous)||previous.state==='done'&&!previous.steps),'flexOverlap')
 }
 if(first.start>minute)assert(start>=minute,'flexTime')
 assert(end>minute&&end>start,'flexTime')
 // A completed or reviewed occurrence can never be restarted by moving its times.
 assert(movable(first)||first.end>minute&&start===first.start,'flexLocked')
 assert(tail.every(movable),'flexLocked')
 const gap=tail.map((x,i)=>x.start-rows[index+i].end)
 const updated=structuredClone(rows)
 if(trimPrevious)updated[index-1].end=start
 updated[index].start=start
 updated[index].end=end
 const fit=arrangeTail(updated,index,gap,bed,a.fit)
 return checkedFlex(f,date,rows,updated,trimPrevious?index-1:index,bed,fit||!!trimPrevious)
}
export const pauseablePlay=row=>!!row?.options?.length&&row.mode==='fixed'&&!row.goal&&row.state==='open'&&!row.request&&!row.started&&!row.elapsed
// Store settings only. A new run gets fresh times, keys, choices and review state.
function sequenceItems(items){
 assert(Array.isArray(items)&&items.length>0&&items.length<=8)
 let resume=false,total=0
 return items.map((part,i)=>{
  assert(part&&valid(part.label,60)&&icons.includes(part.icon)&&typeof part.play==='boolean'&&validPoints(part.points))
  assert(Number.isInteger(part.length)&&part.length>0,'flexShort')
  total+=part.length
  assert(total<1440,'flexShort')
  if(part.remaining){
   assert(!resume&&part.play&&i>0,'flexLocked')
   resume=true
  }
  return {label:part.label.trim(),icon:part.icon,play:part.play,length:part.length,points:part.points,...(part.remaining?{remaining:true}:{})}
 })
}
function sequenceRows(f,a,rows,date,minute,current,request){
 assert(!a.key)
 const saved=a.presetId&&f.sequencePresets?.find(x=>x.id===a.presetId)
 assert(!a.presetId||saved,'STALE_VERSION')
 const items=sequenceItems(saved?saved.items:a.items)
 assert((current?.choice||'')===a.choice,'STALE_VERSION')
 const play=current?.options.length?current:rows.find(x=>x.id==='play'&&x.options.length)||f.config.school.find(x=>x.id==='play'&&x.options.length)
 const options=play?gameOptions(play):gameKeys
 let cursor=minute
 return items.map((part,i)=>{
  const resume=part.remaining&&pauseablePlay(current)
  assert(!part.remaining||resume||saved,'flexLocked')
  const length=resume?current.end-minute:part.length
  // Each multi-star review needs its own UUID in the existing ledger format.
  const id='once-'+(i===0?request:request==='preview'?'preview-'+i:crypto.randomUUID())
  const row=occurrence(item(id,cursor,cursor+length,part.play?'ball':part.icon,part.label.trim(),part.label.trim(),
   {options:part.play?[...options]:[],gameSet:true}),f.config,date)
  const points=part.points==='auto'?sideEstimate(row.ar,length):part.points
  if(points)row.goal={id,ar:row.ar,en:row.en,points}
  if(resume&&current.choice)row.resumeGame=current.choice
  row.instant=true;row.sequence=request
  cursor=row.end
  return row
 })
}
// Parents can bring forward the next slot or its contiguous sequence.
// Never auto-complete a goal or discard an outstanding review.
export function advancePlan(f,a,now){
 const {date,minute}=local(now,f.config.zone)
 const rows=f.days[date]||[],bed=dayTiming(f,date).bed
 const index=rows.findIndex(r=>r.start>minute)
 const next=rows[index],previous=rows[index-1]
 const current=previous?.end>minute?previous:null
 assert(f.published&&a.version===f.version&&index>0&&a.key===(current?.key||'')&&next.key===a.next,'EXPIRED')
 const updated=structuredClone(rows)
 let cursor=minute
 for(let i=index;i<updated.length;i++){
  const x=updated[i]
  if(i>index&&(!next.sequence||x.sequence!==next.sequence))break
  assert(movable(x),'flexLocked')
  const duration=x.end-x.start
  x.start=cursor
  if(x.id!=='sleep')x.end=cursor+duration
  cursor=x.end
 }
 updated[index].instant=true
 let first=index
 if(current){
  first=index-1
  if(current.start===minute&&movable(current)){
   updated.splice(first,1)
  }else{
   const prior=updated[first]
   prior.end=minute
   if(prior.start===minute)prior.historyOnly=true
   if(prior.started){prior.elapsed+=now-prior.started;delete prior.started}
  }
 }
 return checkedFlex(f,date,rows,updated,first,bed,false)
}
// Insert one activity or a contiguous sequence before today's remaining schedule.
export function nowPlan(f,a,now,request='preview'){
 const {date,minute}=local(now,f.config.zone)
 const rows=f.days[date]||[],bed=dayTiming(f,date).bed
 assert(f.published&&date===a.date&&a.version===f.version,'STALE_VERSION')
 const current=rows.find(r=>r.start<=minute&&minute<r.end)
 assert(a.current===(current?.key||'')&&a.keys?.length===rows.length&&rows.every((r,i)=>r.key===a.keys[i]),'STALE_VERSION')
 assert(a.cut===!!(current&&!movable(current)),'STALE_VERSION')
 const batch=a.op==='sequence'?sequenceRows(f,a,rows,date,minute,current,request):null
 const end=batch?batch.at(-1).end:minute+a.length
 assert((batch||Number.isInteger(a.length)&&a.length>0)&&end<=bed,'flexShort')
 let first,preference
 if(batch){
  first=batch[0]
 }else if(a.key){
  const source=rows.find(r=>r.key===a.key)
  assert(movable(source)&&source!==current,'flexLocked')
  first=structuredClone(source)
 }else if(a.play===true&&a.op==='startNow'){
  assert(rows.length<40,'nowFull')
  // Respect the games enabled for today's play slot, ignoring client-supplied options.
  const play=rows.find(r=>r.id==='play'&&r.options.length)||f.config.school.find(r=>r.id==='play'&&r.options.length)
  const options=play?gameOptions(play):gameKeys
  first=occurrence(item('once-'+request,minute,end,'ball','وقت اللعب','Play time',{options:[...options],gameSet:true}),f.config,date)
 }else{
  assert(rows.length<40,'nowFull')
  const preset=sideList(f).find(r=>sideKey(r)===a.preset)
  assert(preset||(!a.preset&&valid(a.label,60)&&icons.includes(a.icon)))
  const id='once-'+request
  const {ar,en,icon}=preset||{ar:a.label.trim(),en:a.label.trim(),icon:a.icon}
  first=occurrence(item(id,minute,end,icon,ar,en),f.config,date)
  // Older clients sent only a checkbox. Snapshot the amount before a child sees it.
  const value=a.points===undefined?(a.star===true?1:0):a.points
  assert(validPoints(value))
  const points=value==='auto'?sideEstimate(ar,a.length):value
  if(points)first.goal={id,ar,en,points}
  if(preset&&a.points!==undefined)preference={key:sideKey(preset),value}
 }
 if(!batch){first.start=minute;first.end=end;first.instant=true}
 const past=[],tail=[]
 for(const row of rows){
  if(row.key===a.key)continue
  const r=structuredClone(row)
  if(r.end<=minute){past.push(r);continue}
  if(row===current&&batch&&pauseablePlay(row)){
   if(r.start<minute){r.end=minute;past.push(r)}
   continue
  }
  if(row===current&&!movable(row)){
   // Do not move recorded progress into the future.
   assert(r.start<minute,'nowWait')
   r.end=minute
   if(r.started){r.elapsed+=now-r.started;delete r.started}
   past.push(r)
  }else{
   assert(movable(r),'flexLocked')
   r.start=Math.max(minute,r.start)
   tail.push(r)
  }
 }
 // Consume available gaps first. Preserve later times whenever possible.
 let cursor=end
 const gap=tail.map(r=>{
  const idle=Math.max(0,r.start-cursor)
  cursor+=idle+r.end-r.start
  return idle
 })
 const inserted=batch||[first]
 const updated=[...past,...inserted,...tail]
 assert(updated.length<=40,'nowFull')
 const trim=current&&!movable(current)&&past.at(-1)?.key===current.key
 const fit=arrangeTail(updated,past.length+inserted.length-1,gap,bed,true)
 return {...checkedFlex(f,date,rows,updated,past.length-(trim?1:0),bed,fit),position:past.length,preference}
}
function arrangeTail(updated,index,gap,bed,allowFit){
 const tail=updated.slice(index+1),end=updated[index].end
 const lengths=tail.map(x=>x.end-x.start)
 const total=xs=>xs.reduce((a,b)=>a+b,0)
 const fit=end+total(gap)+total(lengths)>bed
 if(fit&&tail.length){
  assert(allowFit===true,'flexFit')
  gap.fill(0)
  // Keep every activity visible, preserving at least five minutes where possible.
  const minimum=lengths.map(n=>Math.min(n,5))
  let left=bed-end-total(minimum),weight=total(lengths)-total(minimum)
  assert(left>=0,'flexShort')
  for(let i=0;i<tail.length;i++){
   const room=lengths[i]-minimum[i]
   const share=weight?Math.round(left*room/weight):0
   lengths[i]=minimum[i]+share
   left-=share;weight-=room
  }
 }
 let cursor=end
 for(let i=index+1;i<updated.length;i++){
  const row=updated[i],j=i-index-1
  row.start=cursor+gap[j]
  row.end=row.start+lengths[j]
  cursor=row.end
 }
 const last=updated.at(-1)
 if(index<updated.length-1&&last.id==='sleep'&&last.end<bed){
  last.start+=bed-last.end
  last.end=bed
 }
 return fit
}
function checkedFlex(f,date,rows,updated,index,bed,fit){
 for(const row of updated.slice(index)){
  if(row.historyOnly)continue
  row.remind=Math.min(row.remind,row.end-row.start)
  if(row.mode==='duration')row.duration=Math.min(row.duration,row.end-row.start)
  for(const step of row.steps||[])step.start=row.start
 }
 const pair=updated.filter(r=>r.group==='pair')
 if(pair.length&&(pair.length!==2||pair[0].end!==pair[1].start||pair[0].end-pair[0].start!==pair[1].end-pair[1].start)){
  for(const x of pair)x.group=''
 }
 const current=dayTiming(f,date)
 const original=rows.find(r=>r.id==='reward')||rows.find(r=>r.start===current.from&&r.end===current.to)
 const reward=updated.find((r,i)=>i>=index&&!r.historyOnly&&r.key===original?.key)
 const timing={date,bed,from:reward?.start??current.from,to:reward?.end??current.to}
 assert(timing.to<=bed,'WINDOW')
 const schedule=asSchedule(updated)
 // Today's goals are snapshots. They may no longer be active in the template.
 checkRows(schedule,{...f.config,bed,goals:updated.map(x=>x.goal).filter(Boolean)})
 return {updated,timing,schedule,fit,index}
}

// The server recalculates from the same current slot that the parent previewed.
export function adjustTimePlan(f,a,now){
 const {date,minute}=local(now,f.config.zone)
 const rows=f.days[date]||[]
 const index=rows.findIndex(x=>x.start<=minute&&minute<x.end),x=rows[index]
 assert(f.published&&x&&x.key===a.key,'EXPIRED')
 assert(a.version===f.version&&x.end===a.end,'STALE_VERSION')
 const {delta}=a,bed=dayTiming(f,date).bed
 assert(Number.isInteger(delta)&&delta!==0)
 const end=x.end+delta
 assert(end>minute,'timeTooShort')
 assert(end<=bed,'flexShort')
 const updated=structuredClone(rows)
 const target=updated[index]
 target.end=end
 if(x.mode==='duration'){
  target.duration+=delta
  assert(target.duration>0&&remaining(target,now,f.config.zone)>0,'timeTooShort')
 }
 // An opposite tap can restore time borrowed from the following activities.
 const prior=f.timeBase
 if(prior?.key===x.key&&prior.version===f.version&&prior.later.every((r,i)=>r.key===rows[index+i+1]?.key)){
  prior.later.forEach((r,i)=>Object.assign(updated[index+i+1],r))
 }
 const later=[]
 // Stop at the first unaffected activity. Use adjacent gaps and keep at least
 // five minutes of each affected slot, or its full length if it was shorter.
 let fit=false,cursor=end
 for(let i=index+1;i<updated.length&&cursor>updated[i].start;i++){
  const r=updated[i],length=r.end-r.start
  assert(movable(r),'flexLocked')
  later.push({key:r.key,start:r.start,end:r.end,remind:r.remind,duration:r.duration,group:r.group})
  const limit=updated[i+1]?.start??bed
  r.start=cursor
  r.end=Math.max(cursor+Math.min(5,length),Math.min(limit,cursor+length))
  assert(r.end<=bed,'flexShort')
  if(r.end-r.start<rows[i].end-rows[i].start)fit=true
  cursor=r.end
 }
 const plan=checkedFlex(f,date,rows,updated,index,bed,fit)
 if(later.length)plan.timeBase={key:x.key,version:f.version+1,later}
 return plan
}

// Add a holiday morning once, retaining family edits on subsequent switches.
export function balancedHoliday(config){
 const rows=structuredClone(config.holiday)
 const ready=rows.find(x=>x.id==='ready')
 if(ready&&!ready.goal&&!ready.options.length&&!ready.group&&ready.mode==='fixed'&&config.school.some(x=>x.morning))ready.morning=true
 const clear=(start,end)=>end<=config.bed&&!rows.some(x=>x.start<end&&start<x.end)
 const add=x=>{
  if(rows.length<40&&!rows.some(r=>r.id===x.id)&&clear(x.start,x.end))rows.push(x)
 }
 if(!rows.some(r=>r.id==='sport'||/رياضه|تمارين|exercise|sport/.test(normal(r.ar)))){
  // Prefer 10am, then the closest free half hour after breakfast.
  const first=ready?.end??480
  const times=[600,first,...rows.map(r=>r.end)].filter(n=>n>=first&&clear(n,n+30))
  const start=times.sort((a,b)=>Math.abs(a-600)-Math.abs(b-600))[0]
  if(start!==undefined)add(item('sport',start,start+30,'ball','وقت الرياضة','Sports time',
   {options:['ball','basketball','jump','bike'],gameSet:true}))
 }
 add(item('fruit',630,660,'food','سناك وماي','Snack and water'))
 add(item('quiet',660,690,'blocks','وقت هادي وبازل','Quiet puzzle time'))
 add(item('free-play',690,750,'toys','لعب حر','Free play'))
 add(item('family-time',750,810,'tent','وقت مع الأهل','Family time'))
 return rows.sort((a,b)=>a.start-b.start)
}

// Leave elapsed slots, stars, requests, chosen games and running timers intact.
function switchToday(rows,template,config,date,minute){
 const kept=rows.filter(r=>r.end<=minute||!movable(r)||r.badge!=null||r.boxTreat||r.instant)
 const updated=[...kept]
 for(const row of template){
  if(row.end<=minute||kept.some(r=>r.id===row.id))continue
  const start=Math.max(row.start,...kept.filter(r=>r.start<row.end).map(r=>r.end))
  if(start>=row.end)continue
  const slot=occurrence(row,config,date)
  slot.start=start
  slot.remind=Math.min(slot.remind,slot.end-start)
  if(slot.mode==='duration')slot.duration=Math.min(slot.duration,slot.end-start)
  updated.push(slot)
 }
 updated.sort((a,b)=>a.start-b.start)
 const pair=updated.filter(r=>r.group==='pair')
 if(pair.length&&(pair.length!==2||pair[0].end!==pair[1].start||pair[0].end-pair[0].start!==pair[1].end-pair[1].start)){
  return updated.map(r=>r.group?{...r,group:''}:r)
 }
 return updated
}
