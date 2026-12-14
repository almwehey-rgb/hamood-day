import {dayTiming,local} from './model.js'
import {t,lang} from './lang.js'
import {art,clock} from './ui.js'
import {icon} from './icons.js'
import {bedtimeChime,stopNarration,playNarration,enableAudio} from './narrator.js'

export function bedtimeDue(f,now){
 if(!f.published||f.bedAlarm===false)return null
 const {date,minute}=local(now,f.config.zone)
 const {bed}=dayTiming(f,date)
 if(minute<bed||minute>=bed+2)return null
 return {bed,key:date+'-'+bed}
}
let dialog,ring,voice,timeout,lastKey
export function stopBedtime(){
 if(!dialog)return
 clearInterval(ring);clearTimeout(voice);clearTimeout(timeout)
 stopNarration()
 dialog.close();dialog.remove();dialog=null
}
export function showBedtime(bed,sound,preview=false){
 stopBedtime()
 stopNarration()
 window.speechSynthesis?.cancel()
 const node=dialog=document.createElement('dialog')
 node.className='bedtime-alarm'
 node.setAttribute('aria-labelledby','alarm-title')
 node.innerHTML=`<div class="alarm-sky"><span aria-hidden="true">✦</span>${art('moon')}<span aria-hidden="true">✧</span></div>
  <h2 id="alarm-title">${t('flexSleep')}</h2><bdi>${clock(bed)}</bdi>
  <p>${t(preview?'alarmTry':'bedHello')}</p>
  <button type="button" class="alarm-listen" hidden>${icon('sound',22)}${t('bedListen')}</button>
  <button type="button" class="alarm-stop">${icon('check',26)}${t('alarmStop')}</button>`
 document.body.append(node)
 node.oncancel=e=>{e.preventDefault();stopBedtime()}
 node.querySelector('.alarm-stop').onclick=stopBedtime
 const listen=node.querySelector('.alarm-listen')
 node.showModal()
 let count=0
 function play(){
  if(document.hidden||dialog!==node)return stopBedtime()
  try{
   if(!bedtimeChime()){listen.hidden=false;clearInterval(ring);return}
   listen.hidden=true
   if(lang==='ar')voice=setTimeout(()=>{
    if(node===dialog&&!document.hidden)playNarration(['sleep'],()=>{})
   },1800)
   if(++count>=3)clearInterval(ring)
  }catch{listen.hidden=false;clearInterval(ring)}
 }
 listen.onclick=()=>{
  try{enableAudio();clearInterval(ring);ring=setInterval(play,6000);setTimeout(play,120)}catch{}
 }
 if(sound){
  ring=setInterval(play,6000)
  play()
 }
 timeout=setTimeout(()=>{if(node===dialog)stopBedtime()},60000)
}
export function checkBedtime(state,now){
 if(state.role!=='child'||document.hidden)return
 const due=bedtimeDue(state.data,now)
 if(!due)return
 const key=state.session+'-'+due.key
 if(key===lastKey)return
 lastKey=key
 try{
  if(localStorage.getItem('day.bedAlarm')===key)return
  localStorage.setItem('day.bedAlarm',key)
 }catch{}
 showBedtime(due.bed,state.data.profile.sound)
}
