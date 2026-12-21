import {adjustTimePlan,dayTiming,local,prepare} from './model.js'
import {art,btn,clock,title} from './ui.js'
import {t} from './lang.js'

function minutesLabel(n){
 if(n===1)return t('timeOne')
 if(n===2)return t('timeTwo')
 return n+' '+t(n<=10?'timeMinutesFew':'timeMinute')
}
const sign=n=>(n>0?'+':'−')+Math.abs(n)
const change=n=>t(n>0?'timeAdded':'timeReduced')+' '+minutesLabel(Math.abs(n))
const steps=[-15,-5,-1,1,5,15]
function controls(x,minute,bed,delta=0,preview=false){
 return `<div class="time-buttons" dir="ltr">${steps.map(n=>{
  const end=x.end+delta+n
  const disabled=end<=minute||end>bed||x.mode==='duration'&&x.duration+delta+n<=0
  const attrs=`aria-label="${change(n)}" ${disabled?'disabled':''}`
  const cls=n<0?'less':'more'
  return preview?`<button type="button" class="${cls}" data-minutes="${n}" ${attrs}>${sign(n)}</button>`:
   btn('adjustTime:'+x.key+':'+n,sign(n),cls,attrs)
 }).join('')}</div>`
}
export function parentTime(end,minute,now){
 const seconds=Math.max(0,(end-minute)*60-Math.floor(now%60000/1000))
 return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}
export function currentTimeCard(x,minute,bed,h24,now=Date.now()){
 return `<section class="current-time">
  <div class="time-heading"><span class="focus-art">${art(x.customChoice?.icon||x.icon)}</span><span><small>${t('home')} · ${t('timeUntil')} <bdi>${clock(x.end,h24)}</bdi></small><b>${title(x)}</b></span>
   <span class="parent-timer"><small>${t('remaining')}</small><bdi data-parent-timer="${x.end}" dir="ltr">${parentTime(x.end,minute,now)}</bdi></span></div>
  <small>${t('timeMinutes')}</small>
  ${controls(x,minute,bed)}
 </section>`
}

export function openAdjust(f,now,pop,key,initial,h24){
 const {date,current:x,rows}=prepare(f,now())
 if(!x||x.key!==key)throw Error('EXPIRED')
 const bed=dayTiming(f,date).bed
 let delta=initial
 const action=()=>({op:'adjustTime',version:f.version,key,end:x.end,delta})
 pop('adjustTime',`<form data-form="adjustTime" class="flex-form adjust-time">
  <div class="time-heading">${art(x.icon)}<b>${title(x)}</b></div>
  <div class="time-result" role="status"></div>
  <div><small>${t('timeMinutes')}</small><div class="time-steps"></div></div>
  <div class="time-impact"></div>
  <div class="flex-save">${btn('closeModal',t('cancel'),'soft')}<button type="submit" class="primary">${t('timeSave')}</button></div>
 </form>`)
 const form=document.querySelector('dialog .adjust-time')
 const find=sel=>form.querySelector(sel)
 function update(){
  const stamp=now(),end=x.end+delta
  find('.time-steps').innerHTML=controls(x,local(stamp,f.config.zone).minute,bed,delta,true)
  const impact=find('.time-impact'),save=find('[type=submit]')
  const time=n=>`<bdi>${clock(n,h24)}</bdi>`
  find('.time-result').innerHTML=`<span>${delta?change(delta):t('timeUntil')}</span>
   <strong dir="ltr">${time(x.end)}${delta?' → '+time(end):''}</strong>`
  impact.innerHTML=''
  save.disabled=true
  if(!delta)return
  try{
   const plan=adjustTimePlan(f,action(),stamp)
   const later=plan.updated.filter((r,i)=>r.start>x.start&&(r.start!==rows[i].start||r.end!==rows[i].end))
   const gapEnd=plan.updated[plan.index+1]?.start??bed
   if(delta<0&&gapEnd>end)impact.innerHTML=`<small>${t('timeFree')} ${time(gapEnd)}</small>`
   if(later.length)impact.innerHTML+=`<details class="flex-preview" ${later.length<=3?'open':''}><summary>${t('timeLater')} (${later.length})</summary>${later.map(r=>
    `<div><span>${art(r.icon)}${title(r)}</span><bdi dir="ltr">${time(r.start)} – ${time(r.end)}</bdi></div>`).join('')}</details>`
   if(plan.fit)impact.insertAdjacentHTML('afterbegin','<p>'+t('timeOverlap')+'</p>')
   save.disabled=false
  }catch(error){impact.innerHTML='<p>'+t(error.message)+'</p>'}
 }
 form.onclick=e=>{
  const button=e.target.closest('[data-minutes]')
  if(!button)return
  delta+=Number(button.dataset.minutes)
  update()
 }
 form.timeAction=()=>{adjustTimePlan(f,action(),now());return action()}
 update()
}

export function timeChangeNotice(before,current,stamp){
 const {date,minute}=local(stamp,before.config.zone)
 const old=before.days[date]?.find(x=>x.key===current.key)
 if(!old||old.start!==current.start||old.end<=minute||current.end===old.end)return ''
 return '⏱ '+change(current.end-old.end)+' · '+t('timeUntil')+' '+clock(current.end)
}
