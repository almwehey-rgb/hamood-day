import {t,lang} from './lang.js'
import {btn,art,esc} from './ui.js'
import {star,icon} from './icons.js'
import {weekProgress,achievements} from './model.js'

export const badgeIcons=['ball','bricks','treasure','racers']
export function dailyBox(f,rows){
 const count=achievements(rows),pick=rows.find(x=>x.badge!=null)?.badge,opened=pick!=null
 if(!f.published||!rows.length)return ''
 const name=opened?t('box'+pick):t(count>=3?'openBox':'boxTitle')
 return btn('surprise',art(opened?badgeIcons[pick]:'gift')+
  `<span>${name}<small>${Array.from({length:3},(_,i)=>star(count>i)).join('')}<bdi>${Math.min(count,3)} / 3</bdi></small></span>`+
  icon(count>=3?'arrow':'lock'), 'day-box'+(count>=3?' unlocked':''))
}
export function weekly(f,date){
 const days=weekProgress(f,date)
 return `<section class="panel weekly"><h2>${t('weeklyGoals')}</h2><p>${t('weekKey')}</p><div class="week-bars">${days.map(({day,approved,total})=>{
  const label=new Date(day).toLocaleDateString(lang,{weekday:'short',timeZone:'UTC'})
  return `<div><bdi>${approved}/${total}</bdi><span><i style="height:${total?100*approved/total:0}%"></i></span>${label}</div>`
 }).join('')}</div><p>${t('pending')} · ${days.reduce((n,x)=>n+x.pending,0)}</p></section>`
}
export function greetingPanel(s){
 const adult=s.role==='adult',items=s.greetings||[]
 if(s.demo)return ''
 if(!adult)return items.length?`<section class="inbox">${items.map(x=>btn('hear:'+x.id,icon('sound')+t('messageForYou')+' · '+esc(x.sender),'blue')).join('')}</section>`:''
 return `<section class="panel"><div class="row spaced"><h2>${t('greetings')}</h2>${btn('newGreeting',icon('mic')+t('newGreeting'),'primary')}</div><p>${t('greetingInfo')}</p>
 ${items.map(x=>`<div class="line"><b>${esc(x.sender)} · ${new Date(x.due).toLocaleString(lang,{dateStyle:'short',timeStyle:'short',timeZone:s.data.config.zone})}</b>${btn('hear:'+x.id,icon('sound')+t('voiceListen'),'soft')}${btn('dropGreeting:'+x.id,t('removeRow'),'danger')}</div>`).join('')}</section>`
}
export function devicePanel(s,night,awake){
 const adult=s.role==='adult'
 return `<div class="device-panel">
 ${s.demo?'':`<section><p>${t(adult?'alertInfo':'childAlert')}</p><p>${t(s.subscribed?'alertActive':'allowSteps')}</p><div class="row">${btn('alerts',t(s.subscribed?'alertsOff':'alertsOn'),'primary')}${s.subscribed?btn('testAlert',t('testAlert'),'outline'):''}</div></section>`}
 <section><div class="row">${btn('awake',t(awake?'awakeStop':'keepAwake'),'soft')}${btn('night',t('night'+night),'soft')}</div><p>${t('nightInfo')}</p></section>
 ${adult&&s.owner&&!s.demo?`<section><p>${t('pinInfo')}</p><div class="row">${btn('editPin',t(s.hasPin?'changePin':'childLock'),'soft')}${s.hasPin?btn('removePin',t('disablePin'),'danger'):''}</div></section>`:''}
 ${!adult?btn('enterAdult',icon('lock')+t('login'),'primary'):''}</div>`
}
export function deviceSummary(s){
 const last=s.lastSeen?new Date(s.lastSeen).toLocaleString(lang,{dateStyle:'short',timeStyle:'short',timeZone:s.data.config.zone}):t('noActivity')
 return `<div class="device-summary row spaced"><span>${t('lastSeen')} · <bdi id="seen">${last}</bdi></span>${btn('devicePanel',icon('info',19)+t('devicePanel'),'soft')}</div>`
}
export async function subscribe(s,api){
 if(!('Notification' in window&&'PushManager' in window&&'serviceWorker' in navigator))throw Error('alertHelp')
 if(!s.subscribed&&await Notification.requestPermission()!=='granted')throw Error('alertHelp')
 const reg=await navigator.serviceWorker.getRegistration()
 if(!reg?.active)throw Error('alertHelp')
 let sub=await reg.pushManager.getSubscription()
 if(!s.subscribed){
  const key=Uint8Array.from(atob(s.pushKey.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
  sub??=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})
 }
 await api({op:'subscribe',session:s.session,subscription:s.subscribed?null:sub.toJSON()})
 if(s.subscribed&&sub)await sub.unsubscribe().catch(()=>{})
 s.subscribed=!s.subscribed
}
let sentinel,request
export async function screenLock(want){
 if(!want||document.hidden){
  await sentinel?.release().catch(()=>{})
  sentinel=null
  return
 }
 if(sentinel&&!sentinel.released)return
 if(!navigator.wakeLock)throw Error('awakeError')
 try{
  request??=navigator.wakeLock.request('screen')
  sentinel=await request
 }catch{throw Error('awakeError')}finally{request=null}
}
export function celebrate(){
 const host=document.createElement('div')
 host.className='confetti';host.setAttribute('aria-hidden','true')
 for(let i=0;i<32;i++){
  const flake=document.createElement('i')
  flake.style.left=(i*37%100)+'%'
  flake.style.animationDelay=(i%7)*.09+'s'
  host.append(flake)
 }
 ;(document.querySelector('dialog[open]')||document.body).append(host)
 setTimeout(()=>host.remove(),2900)
}
