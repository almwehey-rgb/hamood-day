import {sideTasks,sideEstimate,dayTiming,nowPlan,flexPlan,prepare,movable,hm,minutes} from './model.js'
import {t,stars} from './lang.js'
import {star} from './icons.js'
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

export function openNow(f,now,pop,h24=false){
 const {date,minute,current,rows}=prepare(f,now())
 const bed=dayTiming(f,date).bed
 if(minute>=bed)return pop('startNow','<p>'+t('nowBed')+'</p>')
 const choices=rows.filter(r=>r!==current&&movable(r)).sort((a,b)=>(a.end<=minute)-(b.end<=minute))
 const display=n=>clock(n,h24)
 const parts=['toys','bag','art','ball','food','boy','blocks','sun','moon','ps5']
 pop('startNow',`<form data-form="startNow" class="flex-form now-form">
  <small>${t('nowHint')}</small>
  <div class="quick-times">${quick('side','nowSide')}${quick('pick','nowPick')}${quick('write','nowWrite')}</div>
  <div class="now-side">${sideTasks.map(x=>`<button type="button" data-side="${x.icon}">${art(x.icon)}${txt(x)}<span class="now-value">${star()}<span></span></span></button>`).join('')}</div>
  <label class="now-select">${t('nowWhich')}<select name="source">
   ${choices.map(r=>`<option value="${esc(r.key)}">${txt(r)} · ⁦${display(r.start)}⁩</option>`).join('')}
  </select></label>
  <div class="now-write">
   <label>${t('nowName')}<input type="text" dir="auto" maxlength="60" name="label" placeholder="${t('nowExample')}" required></label>
   <div class="now-icons">${parts.map(k=>`<button type="button" data-art="${k}" aria-label="${k}">${art(k)}</button>`).join('')}</div>
  </div>
  <div class="now-stars">
   <label>${t('nowPoints')}<select name="points"><option value="auto"></option>
    <option value="0">${t('nowZero')}</option>${[1,2,3,4,5].map(n=>`<option value="${n}">${stars(n)}</option>`).join('')}
   </select></label>
   <b role="status"></b>
   <small>${t('nowRemember')}</small>
  </div>
  <label>${t('mins')}<input type="number" dir="ltr" inputmode="numeric" name="mins" min="1" max="${bed-minute}" required></label>
  <div class="now-times">${[5,10,15,30].map(n=>`<button type="button" class="soft" data-mins="${n}">${n}</button>`).join('')}</div>
  <div class="flex-preview" role="status"></div>
  <div class="flex-save"><button class="primary" type="submit">${t('nowSave')}</button></div>
 </form>`)
 const form=document.querySelector('dialog .now-form')
 const {source,label,mins,points}=form.elements
 const overrides=new Map(Object.entries(f.sideStars||{}))
 const selection=()=>overrides.get(mode==='side'?preset.icon:'custom')??'auto'
 const show=n=>n===0?t('nowZero'):stars(n)
 const find=s=>form.querySelector(s),preview=find('.flex-preview'),save=find('[type=submit]')
 let mode,icon=parts[0],preset=sideTasks[0]
 const action=()=>({op:'startNow',version:f.version,date,cut:!!(current&&!movable(current)),current:current?.key||'',keys:rows.map(r=>r.key),
  length:+mins.value,...(mode==='pick'?{key:source.value}:mode==='side'?{preset:preset.icon,points:selection()}:{label:label.value.trim(),icon,points:selection()})})
 function update(){
  for(const b of form.querySelectorAll('[data-mins]'))b.setAttribute('aria-pressed',String(+mins.value===+b.dataset.mins))
  for(const b of form.querySelectorAll('[data-art]'))b.setAttribute('aria-pressed',String(icon===b.dataset.art))
  const auto=sideEstimate(mode==='side'?preset.ar:label.value.trim(),+mins.value)
  points.options[0].textContent=t('priceAuto')+' · '+stars(auto)
  points.value=selection()
  find('.now-stars b').textContent=selection()==='auto'?'':t('nowSuggested')+' · '+stars(auto)
  for(const b of form.querySelectorAll('[data-side]')){
   const task=sideTasks.find(x=>x.icon===b.dataset.side)
   const active=preset===task&&mode==='side'
   const override=overrides.get(task.icon)
   const n=Number.isInteger(override)?override:active?auto:sideEstimate(task.ar,task.mins)
   b.setAttribute('aria-pressed',String(active))
   b.querySelector('.now-value span').textContent=show(n)
   b.querySelector('.now-value').classList.toggle('no-stars',n===0)
  }
  save.disabled=true
  save.textContent=t('nowSave')
  if(mode==='write'&&!label.value.trim()){preview.textContent=t('nowName');return}
  try{
   const ts=now(),plan=nowPlan(f,action(),ts)
   const remaining=plan.updated.slice(plan.position)
   let html='<b>'+t('flexPreview')+'</b>'
   if(current)html+='<p>'+t(movable(current)?'nowResume':'nowCut')+'</p>'
   if(plan.fit)html+='<p>'+t('flexReduced')+'</p>'
   for(const [i,r] of remaining.entries()){
    html+=`<div class="${i?'':'flex-selected'}"><span>${art(r.icon)}${txt(r)}</span><bdi dir="ltr">${display(r.start)} – ${display(r.end)}</bdi></div>`
   }
   preview.innerHTML=html+`<div><span>${art('moon')}${t('flexSleep')}</span><bdi>${display(bed)}</bdi></div>`
   save.textContent=t('nowSave')+' · '+t('nowUntil')+' '+display(remaining[0].end)
   save.disabled=false
  }catch(e){preview.textContent=t(e.message)}
 }
 function choose(next){
  mode=next
  find('.now-select').hidden=source.disabled=mode!=='pick'
  find('.now-write').hidden=label.disabled=mode!=='write'
  find('.now-side').hidden=mode!=='side'
  find('.now-stars').hidden=points.disabled=mode==='pick'
  find('.now-stars small').hidden=mode!=='side'
  for(const b of form.querySelectorAll('[data-quick]'))b.setAttribute('aria-pressed',String(mode===b.dataset.quick))
  const selected=choices.find(r=>r.key===source.value)
  mins.value=mode==='side'?preset.mins:mode==='write'?10:selected.end-selected.start
  update()
 }
 form.onclick=e=>{
  const b=e.target.closest('button')
  if(!b||b.type==='submit')return
  if(b.dataset.quick)return choose(b.dataset.quick)
  if(b.dataset.side){preset=sideTasks.find(r=>r.icon===b.dataset.side);return choose('side')}
  if(b.dataset.art)icon=b.dataset.art
  if(b.dataset.mins)mins.value=b.dataset.mins
  update()
 }
 form.oninput=e=>{
  if(e.target===source)return choose('pick')
  if(e.target===points)overrides.set(mode==='side'?preset.icon:'custom',points.value==='auto'?'auto':+points.value)
  update()
 }
 form.nowAction=action
 if(!choices.length){
  find('[data-quick=pick]').disabled=true
  find('.quick-times').insertAdjacentHTML('afterend','<small>'+t('nowEmpty')+'</small>')
 }
 choose('side')
}
