import {dayTiming,flexPlan,prepare,movable,hm,minutes} from './model.js'
import {t} from './lang.js'
import {txt,esc,art} from './ui.js'

const timeInput=(name,label)=>`<label>${t(label)}<input type="time" required dir="ltr" name="${name}"></label>`
const quick=(name,label)=>`<button type="button" class="soft" data-quick="${name}">${t(label)}</button>`

export function openFlex(f,now,pop,focusId){
 const {date,rows,minute,current,next}=prepare(f,now())
 const eligible=rows.filter((x,i)=>x===current||x===next&&!current||
  x.end<=minute&&rows.slice(i).every(movable))
 if(!eligible.length){pop('flex','<p>'+t('flexEmpty')+'</p>');return}
 const initial=eligible.find(x=>x.id===focusId)||current||next||eligible.at(-1)
 pop('flex',`<form data-form="flex" class="flex-form">
  <small>${t('flexIntro')}</small>
  <label>${t('flexPick')}<select name="activity">${eligible.map(x=>
   `<option value="${esc(x.key)}" ${x===initial?'selected':''}>${txt(x)} · ⁦${hm(x.start)} – ${hm(x.end)}⁩${x===current?' · '+t('home'):''}</option>`).join('')}</select></label>
  <div class="fields">${timeInput('start','startAt')}${timeInput('end','endAt')}</div>
  <div class="quick-times">${quick('now','flexNow')}${quick('free','flexFree')}${quick(15,'plus15')}${quick(30,'plus30')}</div>
  ${timeInput('bed','flexBed')}
  <label class="checkline"><input type="checkbox" name="fit" checked>${t('flexAuto')}</label>
  <div role="status" class="flex-preview"></div>
  <button class="primary" type="submit">${t('flexSave')}</button></form>`)
 const form=document.querySelector('dialog .flex-form'),preview=form.querySelector('.flex-preview')
 const {activity,start,end,bed,fit}=form.elements
 const selected=()=>rows.find(r=>r.key===activity.value)
 const toTime=n=>hm(Math.min(1439,n))
 const action=()=>({op:'flex',key:activity.value,keys:rows.map(x=>x.key),version:f.version,date,
  start:minutes(start.value),end:minutes(end.value),bed:minutes(bed.value),fit:fit.checked})
 function update(){
  const save=form.querySelector('[type=submit]')
  try{
   const plan=flexPlan(f,action(),now())
   const from=minutes(start.value),freeFrom=Math.max(minute,rows[plan.index-1]?.end||0)
   const line=(label,a,b)=>`<div><span>${label}</span><bdi dir="ltr">${hm(a)} – ${hm(b)}</bdi></div>`
   preview.innerHTML=`<b>${t('flexPreview')}</b>${plan.fit?'<p>'+t('flexReduced')+'</p>':''}`+
    (from>freeFrom?line(t('free'),freeFrom,from):'')+
    plan.updated.slice(plan.index).map(x=>line(art(x.icon)+txt(x),x.start,x.end)).join('')
   save.disabled=false
  }catch(e){preview.innerHTML='<p>'+t(e.message)+'</p>';save.disabled=true}
 }
 function reset(){
  const x=selected(),late=x.end<=minute
  start.value=hm(late?minute:x.start)
  end.value=toTime(late?minute+x.end-x.start:x.end)
  start.disabled=!movable(x)
  for(const b of form.querySelectorAll('[data-quick="now"],[data-quick="free"]'))b.disabled=start.disabled
  update()
 }
 const usualBed=dayTiming(f,date).bed
 bed.value=toTime(usualBed>minute?usualBed:minute+60)
 activity.onchange=reset
 form.oninput=e=>{if(e.target!==activity)update()}
 form.onclick=e=>{
  const k=e.target.closest('[data-quick]')?.dataset.quick
  if(!k)return
  const x=selected()
  if(k==='now'||k==='free'){
   const at=prepare(f,now()).minute+(k==='free'?30:0)
   start.value=toTime(at)
   end.value=toTime(at+x.end-x.start)
  }else end.value=toTime(minutes(end.value)+Number(k))
  update()
 }
 form.flexAction=action
 reset()
}
