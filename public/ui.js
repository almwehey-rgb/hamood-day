import {eventBanner,ticker} from './match.js'
import {eventFor,pastEvent,eventTime} from './reward-event.js'
import {outfit,patch} from './outfits.js'
import {bedtimeBooks} from './bedtime-books.js'
import {bedtimeRow} from './stories.js'
import {badgeArt,isPicture,isBadge,rewardIcon} from './badges.js'
import {moviePanel,movieEnabled} from './movie.js'
import {greetingPanel} from './companion.js'
import {dailyBox,giftCards} from './box.js'
import {journey,jarAmount,spendable,routineStatus,gameList,gameIcons,canChooseGame,sideGoal,goalPoints,guestReport,guestTask,dayTiming,rewardIcons,bonusIcons,moods,consoleCue,isConsole,icons,sideTasks,remaining,local,hm,plus,choices,colors,slot,prepare} from './model.js'
import {lang,t,stars} from './lang.js'
import {star,icon} from './icons.js'
export const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
export const txt=x=>esc(x?.[lang])
export const btn=(action,label,cls='',extra='')=>`<button type="button" class="${cls}" data-do="${esc(action)}" ${extra}>${label}</button>`
export const installButton=()=>btn('installApp',icon('install',20)+t('installApp'),'soft install-app')
export const symbol=(action,i,title,cls='')=>btn(action,icon(i),cls+' round',`aria-label="${t(title)}" title="${t(title)}"`)
export function art(k){
 if(k==='treasure')return '<img class="tile monkey-treasure" src="/monkey-treasure.png" alt="">'
 if(outfit(k))return '<span class="tile closet-art">'+patch(k)+'</span>'
 if(k==='ronaldo')return '<img class="tile reward-picture" src="/ronaldo.jpg" alt="Cristiano Ronaldo" title="Photo: Anna Nessi / soccer.ru, CC BY-SA 3.0">'
 if(k==='footballPS5')return '<span class="tile football-ps5" role="img" aria-label="'+t('footballPS5')+'"><img src="/ps5.png" alt=""><span></span></span>'
 if(isPicture(k))return '<img class="tile reward-picture" src="/api/day?image=reward&amp;id='+k+'" alt="">'
 if(isBadge(k))return badgeArt(k)
 const i=rewardIcons.indexOf(k)
 if(i>=0)return `<span class="tile reward-map" aria-hidden="true" style="background-position:${i%2*100}% ${Math.floor(i/2)*100}%"></span>`
 const b=bonusIcons.indexOf(k)
 if(b>=0)return `<span class="tile bonus-art" aria-hidden="true" style="background-position:${b%3*50}% ${Math.floor(b/3)*100}%"></span>`
 if(k==='machboos')return `<img class="tile machboos" src="/machboos.png" alt="${t('machboos')}">`
 if(k==='ps5')return '<img class="tile console" src="/ps5.png" alt="PS5">'
 if(k==='boy')return portrait(0)
 const task=sideTasks.find(x=>x.icon===k)
 if(k==='toothbrush')return '<span class="emoji brush-art" aria-hidden="true">'+stepIcon({id:'brush'})+'</span>'
 if(task)return '<span class="emoji" aria-hidden="true">'+task.emoji+'</span>'
 const n=icons.indexOf(k)
 return n>=9?`<span class="emoji" aria-hidden="true">${['📱','🎨','☀️'][n-9]}</span>`:`<span class="tile" aria-hidden="true" style="background-position:${n%3*50}% ${Math.floor(n/3)*50}%"></span>`
}
export const portrait=n=>n===4?'<span aria-hidden="true" class="tile portrait photo"></span>':`<span aria-hidden="true" class="tile portrait face${n}"></span>`
export function emotion(key){
 const n=moods.indexOf(key)
 const face=['😊','😔','😓','🤩','😠','😐','😟','😎','😴'][n]
 return `<span aria-hidden="true" class="expression" style="background-position:${n%3*50}% ${Math.floor(n/3)*50}%"><span>${face}</span></span>`
}
export const player=p=>`<span class="player" style="--shirt:${outfit(p.outfit?.shirt)?.base||colors[p.color]}">${portrait(p.avatar)}${patch(p.outfit?.hat)}${patch(p.outfit?.pin)}${p.outfit?.shirt?patch(p.outfit.shirt,p.number):p.number||p.color?`<small class="jersey">${p.number||''}</small>`:''}</span>`
export function clock(n,h24=false){
 return new Intl.DateTimeFormat(lang==='ar'?'ar-KW-u-nu-latn':'en-US',{timeZone:'UTC',hour:'numeric',minute:'2-digit',hourCycle:h24?'h23':'h12'}).format(new Date(n*60000))
}
export const title=x=>x?.customChoice?txt(x.customChoice):x?.choice&&Object.hasOwn(choices,x.choice)?choices[x.choice][lang==='ar'?0:1]:txt(x)
export const logo=()=>`<div class="logo"><img src="/logo.svg" alt="">${t('brand')}</div>`
export const tabs=(pairs,page)=>`<nav>${pairs.map(([k,i])=>btn('page:'+k,icon(i)+t(k),k===page?'active':'',k===page?'aria-current="page"':'')).join('')}</nav>`
export const langBtn=()=>btn('language',icon('globe',21)+(lang==='ar'?'English':'العربية'),'language')
export function header(page,child=false){
 return `<header><div class="wrap bar">${logo()}${child?tabs([['home','home'],['day','calendar'],['extrasTitle','mic'],['rewards','gift']],page):''}
 <div class="row tools">${langBtn()}${child?symbol('voice','sound','sound')+btn('parent',icon('lock',19)+t('parent'),'parents',`aria-label="${t('parent')}"`):btn('logout',t('logout'),'outline')}</div></div></header>`
}
export function timer(x,now,zone){
 const ms=remaining(x,now,zone),s=Math.ceil(ms/1000),total=(x.mode==='duration'?x.duration:x.end-x.start)*60
 const display=[Math.floor(s/60),s%60].map(v=>String(v).padStart(2,'0')).join(':')
 const percent=Math.min(100,s/total*100)
 return `<div class="counter"><span class="dial" style="--p:${percent}%">${icon('clock',27)}</span><span><bdi dir="ltr">${display}</bdi><span class="count-bar" role="progressbar" aria-label="${t('remaining')}" aria-valuenow="${Math.round(percent)}"><i style="width:${percent}%"></i></span></span></div>
 ${x.mode==='duration'&&s?btn('timer',icon(x.started?'pause':'play')+t(x.started?'stop':x.elapsed?'resume':'start'),'soft'):!s?t('ended'):''}`
}
const score=(cost,n)=>`<span class="stars">${cost<=8?Array.from({length:cost},(_,i)=>star(n>i)).join(''):star()+`<bdi dir="ltr">${Math.min(n,cost)} / ${cost}</bdi>`}</span>`
export const stepIcon=g=>g.id==='brush'?`<svg width="29" height="29" viewBox="0 0 36 36" aria-hidden="true"><g transform="rotate(39 18 18)">
 <path fill="#087588" d="M18 3a2 2 0 0 1 4 0v12c0 3 2 4 2 8v9a4 4 0 0 1-8 0v-9c0-4 2-5 2-8Z"/>
 <rect fill="#3ac2c4" x="17" y="20" width="5" height="14" rx="2.5"/>
 <path stroke="#c8f6f4" stroke-width="2" stroke-linecap="round" d="M19 23v7"/>
 <rect x="10" y="2" width="9" height="12" rx="2" fill="#fff" stroke="#418cbd"/>
 <path stroke="#54b0ee" stroke-width="2" d="M10 5h9m-9 3h9m-9 3h9"/>
 </g></svg>`:esc(g.emoji)
function stepsPanel(x,active){
 if(!x?.steps)return ''
 const count=x.steps.filter(s=>s.state==='approved').length
 return `<section class="morning"><div class="row spaced"><strong>${t('morningSteps')}</strong>
 <span class="step-count">${star()}<bdi>${count} / ${x.steps.length}</bdi></span></div>
 <div class="step-list">${x.steps.map(s=>{
  const approved=s.state==='approved',pending=s.state==='pending'
  const label=approved?'earnedStep':pending?'waitingStep':s.state==='open'?'done':'againStep'
  const body=`<span aria-hidden="true">${stepIcon(s.goal)}</span><span>${txt(s.goal)}<small>${active||pending||approved?t(label):''}</small></span>${approved?star():pending?icon('clock',21):active?icon('check',21):''}`
  if(active&&!pending&&!approved)return btn('step:'+s.key,body,'step',`aria-label="${txt(s.goal)}. ${t(label)}"`)
  return `<div class="step ${approved?'earned':pending?'waiting':''}" data-say="${txt(s.goal)}. ${pending||approved?t(label):''}">${body}</div>`
 }).join('')}</div></section>`
}
export function guestPanel(s,now,adult=false){
 const f=s.data,{date}=local(now,f.config.zone)
 const days=[date,...(adult?f.help.filter(h=>h.type==='guest'&&h.date!==date&&h.state==='pending').map(h=>h.date).sort().reverse():[])]
 return days.map(d=>{
  const status=guestReport(f,d)?.state||f.guestStatus
  const name=txt(guestTask)
  const done=status==='approved',pending=status==='pending'
  const controls=done?icon('check')+t(adult?'guestEarned':'approved'):
   adult?btn('guestReview:'+d,t(pending?'voiceReview':'guestGive')+' · '+stars(1),'primary')+(pending?btn('guestRetry:'+d,t('voiceRetry'),'soft'):''):
   pending?t('waitingStep'):btn('guestDone:'+d,t('voiceDone'),'primary')
  return `<section class="panel guest-task" data-say="${name}"><div class="row spaced"><h3>👋 ${name}</h3><span>${star()} ${stars(1)}</span></div>
   <small>${d===date?t('guestHint'):d}</small>
   <div class="row">${!adult?btn('guestListen',icon('sound')+t('voiceListen'),'blue'):''}${controls}</div></section>`
 }).join('')
}
export function voiceTasks(s,adult=false){
 const items=s.voices||[]
 const heading=`<h2>${icon('mic')}${t('extrasTitle')}</h2>`
 if(s.demo)return `<section class="panel voice-tasks">${heading}<p>${t('voiceDemo')}</p>${btn('voiceLogin',icon('lock',20)+t('login'),'primary')}</section>`
 const controls=x=>{
  const id=x.id+':'+x.revision
  const play=btn('listenTask:'+id,icon('sound')+t('voiceListen'),'blue')
  if(x.status==='approved')return `<span class="voice-state">${icon('check')}${t('voiceApproved')}</span>`
  const pending=x.status==='pending'
  if(!adult)return play+(pending?t('waitingStep'):btn('sendTask:'+id,t(x.status==='retry'?'voiceRetry':'voiceDone'),'primary'))
  return play+(pending?btn('approveTask:'+id,t('voiceReview')+' · '+stars(x.points),'primary')+btn('redoTask:'+id,t('voiceRetry'),'soft'):x.status==='retry'?t('voiceRetry'):'')+btn('removeTask:'+id,t('removeRow'),'danger')
 }
 return `<section class="panel voice-tasks"><div class="row spaced">${heading}${adult?btn('addTask',icon('mic',20)+t('voiceNew'),'primary'):''}</div>
 ${items.map(x=>`<div class="voice-item" data-say="${esc(x.label)}. ${stars(x.points)}"><div class="row spaced"><strong>${esc(x.label)}</strong><span>${star()} ${stars(x.points)}</span></div><div class="row">${controls(x)}</div></div>`).join('')||(adult?`<p>${t('voiceEmpty')}</p>`:'')}
 ${!adult?`<div class="voice-access">${btn('voiceLogin',icon('lock',18)+t('voiceParent'),'soft')}</div>`:''}</section>`
}
export const activityStars=r=>sideGoal(r)?`<small class="side-count">${star()}${stars(goalPoints(r))}</small>`:''
export function gameArt(id){
 const i=gameIcons.indexOf(id)
 if(i<0)return art('toys')
 return `<span class="tile game-art" aria-hidden="true" style="background-position:${i%4*100/3}% ${Math.floor(i/4)*100/3}%"></span>`
}
export function gameButtons(x,c={}){
 const list=gameList(c)
 return [...new Set(x.options)].map(k=>{
  const selected=x.choice===k,g=list.find(item=>item.id===k)
  if(!g)return ''
  return btn('choice:'+k,gameArt(g.icon)+'<span>'+txt(g)+'</span>'+(selected?icon('check',18):''),
   selected?'selected':'',`data-slot="${esc(x.key)}" aria-pressed="${selected}"`)
 }).join('')
}
function playPicker(x,c){
 if(!canChooseGame(x)||x.choice&&new Set(x.options).size<2)return ''
 const label=t(x.choice?'changeGame':'choose')
 const preview=x.options.slice(0,3)
 if(x.choice&&!preview.includes(x.choice))preview[2]=x.choice
 return `<div class="play-picker" role="group" aria-label="${label}">
  <div class="game-buttons">${gameButtons({...x,options:preview},c)}
   ${x.options.length>3?btn('choices',icon('switchGame',23)+'<span>'+t('allGames')+'</span>','soft all-games','aria-haspopup="dialog"'):''}</div>
 </div>`
}
export function childPage(s,page,now){
 const f=s.data,p=f.profile,c=f.config,{current:x,next,rows,date,minute}=prepare(f,now)
 const cue=consoleCue(rows,minute)
 const level=1+Math.floor(journey(f,date,minute).wins/5)
 const tier=Math.min(4,level)
 const cant=!x||!['open','needs_help','withdrawn'].includes(x.state)
 const activeOrders=f.orders.filter(o=>!o.kit).filter(o=>['scheduled','requested'].includes(o.state)||o.state==='delivered'&&o.date===date)
  .sort((a,b)=>(b.approved||0)-(a.approved||0))
 const dated=c.rewards.filter(r=>r.active&&eventFor(r)).sort((a,b)=>eventTime(eventFor(a),c.zone)-eventTime(eventFor(b),c.zone))
 // Compare orders and unrequested rewards on the same family clock.
 // Keep the due minute visible, then pick the next future appointment.
 const atFor=(r,day)=>eventTime(eventFor(r)||(day?{date:day,minute:dayTiming(f,day).from}:null),c.zone)
 const upcomingOrders=activeOrders.filter(o=>o.state!=='delivered'&&(eventFor(o.reward)||o.state==='scheduled'&&o.date))
 const candidates=[
  ...upcomingOrders.map(order=>({order,prize:order.reward,at:atFor(order.reward,order.date)})),
  ...dated.filter(r=>!activeOrders.some(o=>o.reward.id===r.id&&
   (o.state!=='delivered'||atFor(o.reward)===atFor(r)))).map(prize=>({prize,at:atFor(prize)}))
 ].filter(x=>x.at!=null&&x.at>now-60000)
 candidates.sort((a,b)=>a.at-b.at)
 const closest=candidates[0]
 const order=closest?closest.order:activeOrders.find(o=>o.state==='delivered'||!eventFor(o.reward))
 const prize=closest?.prize||order?.reward||c.rewards.find(r=>r.active&&r.id===p.target&&!eventFor(r))||c.rewards.find(r=>r.active&&!eventFor(r))
 const appointment=eventFor(prize)
 const rewardAt=!prize||order?.state==='delivered'?null:closest?.at??atFor(prize,order?.date||slot(f,now))
 const when=o=>o.date===date?t('today'):o.date===plus(date,1)?t('tomorrow'):esc(o.date)
 const orderState=o=>o.state==='scheduled'?t('rewardApproved'):t(o.state)
 const prizeStatus=order?(order.state==='scheduled'?t('homeApproved'):orderState(order)):prize?(spendable(f,prize.id)>=prize.cost?t('homeReady'):stars(prize.cost-spendable(f,prize.id),true)):''
 const bed=dayTiming(f,date).bed??rows.at(-1)?.end??1440
 const bedtime=f.published&&minute>=bed
 const upcoming=next||(!bedtime&&f.published&&rows.length?{start:bed,icon:'moon',[lang]:t('flexSleep')}:null)
 const pic=x?.customChoice?.icon||x?.choice||x?.icon||(bedtime?'moon':null)
 const reaction=x?.state==='approved'||x?.steps?.every(step=>step.state==='approved')?'proud':
  x?.state==='done'||x?.state==='pending'||x?.steps?.some(step=>step.state==='approved')?'excited':null
 const hint=x?.steps?t('morningHint'):sideGoal(x)?(x.state==='approved'?'':stars(goalPoints(x))+' '+t('nowStar')):x?.goal?txt(x.goal):x?.options.length?t('same'):''
 const note=x?.state==='approved'&&sideGoal(x)?t('nowEarned')+' '+stars(goalPoints(x))+'!':x&&x.state!=='open'?t(x.state==='done'?'finished':x.state):''
 const activity=x?title(x):t(!f.published?'empty':bedtime?'flexSleep':'free')
 const gifts=giftCards(f)
 const inbox=(s.voices||[]).filter(v=>['open','retry'].includes(v.status)).length+(s.greetings?.length||0)
 const story=()=>!bedtimeBooks(f).length?'':btn('story:'+date,'<span aria-hidden="true">📖</span>'+t(x?.storyId?'myStory':'chooseStory'),'night-link')
 const main=`<div class="grid">
 <section class="maincard">
 <div class="scene" data-say="${t('home')}. ${activity}. ${hint}">
 <div class="copy"><span class="badge"><i></i>${t('home')}</span>
 <h2>${activity}</h2>
 ${hint?`<p>${hint}</p>`:''}
 ${x?`<div id="timer">${timer(x,now,c.zone)}</div>`:''}
 </div>
 <div class="picture">${x?.choice&&(pic!=='ball'||x.customChoice)?gameArt(pic):pic==='ball'||!pic?`<img src="${s.hasArt&&!s.demo?'/api/day?image=kick':'/football.png'}" alt="">`:art(pic)}</div>
 </div>
 <div class="actions">${bedtimeRow(x)?story():''}${playPicker(x,c)}${stepsPanel(x,true)}${note&&!x?.steps?`<div class="status">${note}</div>`:''}
 <div class="two">${x&&!x.steps?btn('done',icon('check',30)+t(isConsole(x)?'returned':'done'),'primary',cant?'disabled':''):''}${btn('help',icon('hand',30)+t('help'),'blue')}
 ${btn('break',icon('pause',22)+t('break'),'rest')}</div></div></section>
 <aside><section class="side nextcard" data-say="${t('next')}. ${upcoming?title(upcoming):t(f.published?'endDay':'empty')}"><div><span class="tag">${icon('next',21)}${t('next')}</span>
 <h3>${upcoming?title(upcoming):t(f.published?'endDay':'empty')}</h3>${upcoming?`<div class="time">${icon('clock',20)}<bdi>${clock(upcoming.start)}</bdi></div>`:''}</div>
 <div class="smallpic">${art(upcoming?.icon||'moon')}</div></section>
 <button type="button" class="side prize" data-do="page:rewards" ${prize?`data-reward-name="${txt(prize)}"`:''}>${appointment?.match&&rewardAt!=null?eventBanner(prize,c.zone,now,prizeStatus):`<div><span class="tag">${icon('gift',20)}${t('goal')}</span>
 <h3>${prize?txt(prize):t('noRewards')}</h3>
 ${rewardAt!=null?`<span class="home-countdown" role="timer">${icon('clock',16)}${ticker(rewardAt,now)}</span>`:''}
 ${!order&&prize?score(prize.cost,spendable(f,prize.id)):''}<span class="left">${prizeStatus}</span>
 </div><div class="smallpic" ${prize?`data-do="rewardPreview:${order?'order':'shop'}:${esc(order?.id||prize.id)}" data-reward-name="${txt(prize)}"`:''}>${art(rewardIcon(prize))}</div>`}</button></aside></div>
 <div class="child-dock">${dailyBox(f,rows)}
 ${gifts?btn('showGifts',icon('gift')+t('boxGift'),'dock-btn'):''}
 ${btn('feel',(s.hasArt&&!s.demo?emotion(f.feeling?.value||'happy'):icon('heart'))+t('feel'),'dock-btn')}
 ${f.movie&&movieEnabled?btn('showMovie',art('cinema')+t('watchClip'),'dock-btn'):''}</div>`
 const day=()=>`<section class="panel day-list" data-pages>${rows.length?rows.map(r=>{const status=routineStatus(r,minute);return `<div class="line ${r===x?'current':''}" data-say="${title(r)}. ${clock(r.start)}. ${status?t(status):''}">${r.choice?gameArt(r.customChoice?.icon||r.choice):art(r.icon)}<b>${title(r)}${activityStars(r)}${r===x&&bedtimeRow(r)?story():''}</b><bdi>${clock(r.start)}</bdi>${status?`<span class="slot-state ${status}">${status==='finishedTask'?icon('check',18):status==='awaitParent'?icon('clock',18):''}${t(status)}</span>`:r.group&&r===rows.find(z=>z.group)&&r.start>minute?btn('swap:'+r.key,t('swap'),'soft'):''}</div>${r===x?playPicker(r,c):''}${stepsPanel(r,r===x)}`}).join('')+`<div class="line sleep-mark ${bedtime?'current':''}" data-say="${t('flexSleep')}. ${clock(bed)}">${art('moon')}<b>${t('flexSleep')}</b><bdi>${clock(bed)}</bdi></div>`:t('empty')}</section>`
 const rewardCard=r=>{
  const e=eventFor(r)
  const related=e&&activeOrders.find(o=>o.reward.id===r.id)
  if(related||e&&pastEvent(e,now,c.zone))return ''
  const event=e?eventBanner(r,c.zone,now):''
  const selected=r.id===p.target,funds=spendable(f,r.id),available=funds>=r.cost
  const waiting=f.orders.some(o=>o.state==='requested'&&o.reward.id===r.id)
  const requestLabel=t(activeOrders.some(o=>o.reward.id===r.id&&o.state!=='requested')?'rewardAgain':'requestPrize')
  const goal=waiting||available?'':selected?`<span class="goal-mark">${icon('check',21)}${t('myGoal')}</span>`:btn('target:'+r.id,t('target'),'pick-goal',`aria-label="${t('target')} · ${txt(r)}"`)
  const action=waiting?`<span class="reward-wait">${icon('clock',18)}${t('requested')}</span>`:
   available?btn('request:'+r.id,requestLabel,'primary',`aria-label="${requestLabel} · ${txt(r)}"`):`<span>${stars(r.cost-funds,true)}</span>`
  const title=r.id==='car'&&(r.ar==='سباق السيارات'||r.icon==='racers')?btn('carInfo',txt(r)+icon('info',19),'car-info-btn','aria-haspopup="dialog"'):txt(r)
  return `<article class="reward${e?' timed-reward':''}${selected?' selected':''}" data-say="${txt(r)}. ${stars(r.cost)}. ${waiting?t('requested'):available?t('ready'):stars(r.cost-funds,true)}">
   ${event}<div class="reward-main">${e?.match?'':`<button type="button" class="reward-art zoom-art" data-do="rewardPreview:shop:${esc(r.id)}" data-reward-name="${txt(r)}" aria-label="${txt(r)}">`}${!e?.match&&f.jar?.id===r.id?'<span class="vault">🏦</span>':''}${e?.match?'':art(rewardIcon(r))+'</button>'}
   <div class="reward-copy"><h3>${title}</h3><div class="reward-cost">${score(r.cost,funds)}<span>${stars(r.cost)}</span></div></div></div>
   <div class="reward-actions">${goal}${action}</div>
  </article>`
 }
 const rewards=()=>`<section class="panel reward-panel">
 <div class="reward-head"><h2>${t('rewards')}</h2>${btn('boutique',patch('kit-pitch')+t('boutique'),'kit-open',`aria-label="${t('boutique')}"`)}${jarAmount(f)?btn('journey','🏦 '+jarAmount(f)+' · '+t('saveJar'),'soft'):''}${activeOrders.some(o=>o.date)||dated.length?'':`<div>${icon('clock',17)}${slot(f,now)===date?t('today'):slot(f,now)} <bdi>${clock(dayTiming(f,slot(f,now)).from)} – ${clock(dayTiming(f,slot(f,now)).to)}</bdi></div>`}</div>
 <div class="reward-grid" data-pages>${activeOrders.map(o=>`<div class="child-order soft ${eventFor(o.reward)?'timed-order':''}" data-say="${txt(o.reward)}. ${orderState(o)}">
   ${eventBanner(o.reward,c.zone,now)}<button type="button" class="reward-art zoom-art" data-do="rewardPreview:order:${esc(o.id)}" data-reward-name="${txt(o.reward)}" aria-label="${txt(o.reward)}">${art(rewardIcon(o.reward))}</button>
   <div><strong>${txt(o.reward)}</strong><span>${icon(o.state==='requested'?'clock':'check',18)}${orderState(o)}</span>
   ${o.date&&!eventFor(o.reward)?`<small>${when(o)} · <bdi>${clock(dayTiming(f,o.date).from)} – ${clock(dayTiming(f,o.date).to)}</bdi></small>`:''}
   <span class="order-cost">${star()}<bdi dir="ltr">${o.state==='requested'?'':'−'}${o.reward.cost}</bdi> ${t(o.state==='requested'?'rewardCost':'rewardSpent')}</span></div>
  </div>`).join('')}${gifts}
 ${[...dated,...c.rewards.filter(r=>r.active&&!eventFor(r))].map(rewardCard).join('')||(activeOrders.length?'':t('noRewards'))}</div></section>`
 return header(page,true)+`<main class="wrap child" data-view="${page}" data-unread="${inbox}"><div class="welcome tier-${tier}">
 ${btn('profile',player(p),'avatar buddy '+(reaction||'hello'),`aria-label="${t('boutique')}"`)}
 <h1>${t('hi')} <bdi>${esc(s.demo&&lang==='en'?'Hamood':f.child)}</bdi>! <span class="wave">${reaction?emotion(reaction):'👋'}</span></h1>
 ${btn('journey',['🌱','🌟','🚀','👑'][tier-1]+' '+level,'level-link',`aria-label="${t('journey')} · ${level}"`)}
 ${btn('page:rewards',star()+`${t('myStars')} <strong>${f.balance}</strong>`,'balance')}</div>
 ${cue?`<div class="console-cue" role="status">${icon('clock')}<b>${t(cue.ended?'consoleEnd':'consoleSoon')}</b>${cue.ended?btn('handoff:'+cue.row.key,t('returned'),'primary'):''}</div>`:''}
 ${page==='extrasTitle'?`<section class="task-list" data-pages>${greetingPanel(s)+moviePanel(f)+voiceTasks(s)+guestPanel(s,now)}</section>`:page==='day'?day():page==='rewards'?rewards():main}
 ${page!=='home'?`<div class="page-controls">${btn('turn:-1',icon('arrow'),'soft prev',`aria-label="${t('pageBack')}"`)}
 ${btn('page:home',icon('home')+t('home'),'primary return')}<bdi dir="ltr" aria-live="polite"></bdi>
 ${btn('turn:1',icon('arrow'),'soft next',`aria-label="${t('pageForward')}"`)}</div>`:''}
 <small class="voice-note">${t('voiceNote')}</small></main>`
}
