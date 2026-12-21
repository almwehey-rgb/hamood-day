import {t,lang} from './lang.js'
import {btn,esc,clock} from './ui.js'
import {icon} from './icons.js'
import {weekProgress,dayTiming,local} from './model.js'

export function weekly(f,date,minute){
 const days=weekProgress(f,date,minute)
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
export function androidAlarmInfo(f,now,deviceZone){
 const {date,minute}=local(now,f.config.zone)
 const device=local(now,deviceZone)
 const today=dayTiming(f,date).bed
 const tomorrow=minute>=today
 const bed=tomorrow?f.config.bed:today
 const daily=bed===f.config.bed
 if(!Number.isInteger(bed)||bed<0||bed>=1440)return null
 // Android Clock picks the next occurrence of a wall time. Avoid a second ring tonight.
 const warning=device.date!==date||device.minute!==minute?'clockZone':
   tomorrow&&bed>=minute?'clockWait':''
 const url=warning?'':'intent://set?hour='+Math.floor(bed/60)+'&minute='+bed%60+'&daily='+Number(daily)+
   '#Intent;scheme=hamoodclock;package=app.vercel.hamood_day.clock;end'
 return {bed,tomorrow,daily,warning,url}
}
export function androidPanel(s,now,ua=globalThis.navigator?.userAgent||'',deviceZone){
 if(s.demo||s.role!=='child'||!/Android/i.test(ua)||!s.data?.published)return ''
 const info=androidAlarmInfo(s.data,now,deviceZone)
 if(!info)return ''
 const {bed,tomorrow,daily,warning,url}=info
 return `<section class="android-clock">
 <h3>${icon('clock',21)} ${t('clockAndroid')}</h3>
 <strong>${t(tomorrow?'tomorrow':'today')} · <bdi>${clock(bed,s.me?.clock24)}</bdi> · ${t(daily?'clockDaily':'clockOnce')}</strong>
 <p>${t('clockManual')}</p>
 ${warning?`<p role="status">${t(warning)}</p>`:`<a class="clock-open" href="${esc(url)}">${t('clockSet')}</a>`}
 <p>${t('clockSetup')} <a href="/hamood-clock.apk" download>${t('clockDownload')}</a></p>
 </section>`
}
export function devicePanel(s,night,awake,now=Date.now()){
 const adult=s.role==='adult'
 return `<div class="device-panel">
 ${androidPanel(s,now)}
 ${s.demo?'':`<section><p>${t(adult?'alertInfo':'childAlert')}</p><p>${t(s.subscribed?'alertActive':'allowSteps')}</p><div class="row">${btn('alerts',t(s.subscribed?'alertsOff':'alertsOn'),'primary')}${s.subscribed?btn('testAlert',t('testAlert'),'outline'):''}</div></section>`}
 <section><div class="row">${btn('awake',t(awake?'awakeStop':'keepAwake'),'soft')}${btn('night',t('night'+night),'soft')}</div><p>${t('nightInfo')}</p></section>
 ${adult&&s.owner&&!s.demo?`<section><p>${t('pinInfo')}</p><div class="row">${btn('editPin',t(s.hasPin?'changePin':'childLock'),'soft')}${s.hasPin?btn('removePin',t('disablePin'),'danger'):''}</div></section>`:''}
 ${!adult?btn('enterAdult',icon('lock')+t('login'),'primary'):''}</div>`
}
export function deviceSummary(s){
 const last=s.lastSeen?new Date(s.lastSeen).toLocaleString(lang,{dateStyle:'short',timeStyle:'short',timeZone:s.data.config.zone}):t('noActivity')
 return `<div class="device-summary row spaced"><span>${t('lastSeen')} · <bdi id="seen">${last}</bdi></span>${!s.demo&&s.role==='adult'?btn('phonePanel','📱 '+t('phonePanel'),'soft'):''}${btn('devicePanel',icon('info',19)+t('devicePanel'),'soft')}</div>`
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
