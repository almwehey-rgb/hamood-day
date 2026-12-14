import {dayTiming,flexPlan,prepare,movable,hm,minutes} from './model.js'
import {t} from './lang.js'
import {txt,esc,art,clock} from './ui.js'

const timeInput=(name,label)=>`<label>${t(label)}<input type="time" required dir="ltr" name="${name}"></label>`
const quick=(name,label)=>`<button type="button" class="soft" data-quick="${name}">${t(label)}</button>`

export function openFlex(f,now,pop,focusId,h24=false){
 const {date,rows,minute,current,next}=prepare(f,now())
 const eligible=rows.filter((x,i)=>x.end>minute||rows.slice(i).every(movable))
 const initial=focusId==='@bed'?null:eligible.find(x=>x.id===focusId)||current||next||eligible.at(-1)
 const usualBed=dayTiming(f,date).bed
 const display=n=>clock(n,h24)
 const range=(a,b)=>'\u2066'+display(a)+'\u2069 – \u2066'+display(b)+'\u2069'
 const toTime=n=>hm(Math.max(0,Math.min(1439,n)))
 pop('flex',`<form data-form="flex" class="flex-form">
  <small>${t('flexIntro')}</small>
  <label>${t('flexPick')}<select name="activity">
   <option value="" ${initial?'':'selected'}>${t('flexBedOnly')}</option>${eligible.map(x=>
   `<option value="${esc(x.key)}" ${x===initial?'selected':''}>${txt(x)} · ⁦${range(x.start,x.end)}⁩${x===current?' · '+t('home'):''}</option>`).join('')}</select></label>
  <div class="flex-activity">
   <div class="fields">${timeInput('start','startAt')}${timeInput('end','endAt')}</div>
   <small class="flex-lock">${t('flexDoneHint')}</small>
   <div class="quick-times">${quick('now','flexNow')}${quick('free','flexFree')}${quick(-15,'flexLess')}${quick(15,'plus15')}${quick(-30,'minus30')}${quick(30,'plus30')}</div>
  </div>
  <div class="bed-time">
   ${timeInput('bed','flexBed')}
   <div class="bed-presets">
    ${quick('earlier','flexEarlier')}
    <button type="button" data-quick="1930"><bdi>${display(1170)}</bdi></button>
    ${quick('later','flexLater')}
   </div>
  </div>
  <label class="checkline"><input type="checkbox" name="fit" checked>${t('flexAuto')}</label>
  <div role="status" class="flex-preview"></div>
  <div class="flex-save">${quick('reset','flexRestore')}<button class="primary" type="submit">${t('flexSave')}</button></div></form>`)
 const form=document.querySelector('dialog .flex-form'),preview=form.querySelector('.flex-preview')
 const {activity,start,end,bed,fit}=form.elements
 const selected=()=>rows.find(r=>r.key===activity.value)
 const isPrep=()=>selected()?.id==='sleep'&&selected()===rows.at(-1)
 const action=()=>({op:'flex',key:activity.value,keys:rows.map(x=>x.key),version:f.version,date,
  start:minutes(start.value),end:minutes(end.value),bed:minutes(bed.value),fit:fit.checked,bedOnly:!activity.value})
 function update(){
  const save=form.querySelector('[type=submit]')
  form.querySelector('[data-quick="1930"]').setAttribute('aria-pressed',String(minutes(bed.value)===1170))
  try{
   const plan=flexPlan(f,action(),now())
   const line=(label,a,b,cls='')=>`<div class="${cls}"><span>${label}</span><bdi dir="ltr">${b!=null?range(a,b):display(a)}</bdi></div>`
   let html=`<b>${t('flexPreview')}</b>${plan.fit?'<p>'+t('flexReduced')+'</p>':''}`
   let cursor=minute
   for(const x of plan.updated){
    if(x.end<=minute&&x.key!==activity.value)continue
    if(x.start>cursor)html+=line(t('flexGap'),cursor,x.start,'free-gap')
    html+=line(art(x.icon)+txt(x),x.start,x.end,x.key===activity.value?'flex-selected':'')
    cursor=x.end
   }
   if(cursor<plan.timing.bed)html+=line(t('flexGap'),cursor,plan.timing.bed,'free-gap')
   preview.innerHTML=html+line(art('moon')+t('flexSleep'),plan.timing.bed,null,'sleep-mark')
   save.disabled=false
  }catch(e){preview.innerHTML='<p>'+t(e.message)+'</p>';save.disabled=true}
 }
 function selectActivity(){
  const x=selected()
  form.querySelector('.flex-activity').hidden=!x
  start.disabled=!x||!movable(x)
  end.disabled=!x
  if(x){
   const late=x.end<=minute
   start.value=hm(late?minute:x.start)
   end.value=toTime(late?minute+x.end-x.start:x.end)
   if(isPrep()&&!late)end.value=bed.value
   form.querySelector('.flex-lock').hidden=!start.disabled
   for(const b of form.querySelectorAll('[data-quick="now"],[data-quick="free"]'))b.disabled=start.disabled
  }
  update()
 }
 function reset(){
  activity.value=initial?.key||''
  bed.value=toTime(usualBed>minute?usualBed:minute+60)
  fit.checked=true
  selectActivity()
 }
 activity.onchange=selectActivity
 form.oninput=e=>{
  if(e.target===activity)return
  if(isPrep()&&e.target===end)bed.value=end.value
  if(isPrep()&&e.target===bed)end.value=bed.value
  update()
 }
 form.onclick=e=>{
  const k=e.target.closest('[data-quick]')?.dataset.quick
  if(!k)return
  if(k==='reset')return reset()
  if(['earlier','later','1930'].includes(k)){
   bed.value=k==='1930'?'19:30':toTime(minutes(bed.value)+(k==='earlier'?-15:15))
   if(isPrep())end.value=bed.value
  }else{
   const x=selected()
   if(!x)return
   if(k==='now'||k==='free'){
    const at=prepare(f,now()).minute+(k==='free'?30:0)
    start.value=toTime(at)
    end.value=isPrep()?bed.value:toTime(at+x.end-x.start)
   }else{
    end.value=toTime(minutes(end.value)+Number(k))
    if(isPrep())bed.value=end.value
   }
  }
  update()
 }
 form.flexAction=action
 reset()
}
