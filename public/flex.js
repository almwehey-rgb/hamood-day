import {sideTasks,sideKey,sideList,sideEstimate,dayTiming,nowPlan,flexPlan,prepare,movable,hm,minutes} from './model.js'
import {t,stars} from './lang.js'
import {star} from './icons.js'
import {txt,esc,art,clock,btn} from './ui.js'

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

export function openNow(f,now,pop,h24=false,focusId,play=false){
 const {date,minute,current,rows}=prepare(f,now())
 const bed=dayTiming(f,date).bed
 const late=minute>=bed,tasks=sideList(f)
 const choices=rows.filter(r=>r!==current&&movable(r)).sort((a,b)=>(a.end<=minute)-(b.end<=minute))
 const byKey=new Map(tasks.map(task=>[sideKey(task),task]))
 const display=n=>clock(n,h24)
 const parts=['toys','bag','art','ball','food','boy','blocks','sun','moon','ps5',...sideTasks.map(x=>x.icon),'gift']
 pop('startNow',`<form data-form="startNow" class="flex-form now-form">
  <div class="quick-times">${quick('side','nowSide')}${quick('play','nowPlay')}${quick('pick','nowPick')}${quick('write','nowWrite')}</div>
  <small class="now-hint"></small>
  <div class="now-picked"><strong></strong><button type="button" data-quick="side" class="outline">${t('nowOther')}</button></div>
  <div class="side-tools">
   <button type="button" class="soft" data-manage="create">＋ ${t('sideAdd')}</button>
   <button type="button" class="soft" data-manage="edit">${t('edit')}</button>
   ${btn('askRemoveSide',t('removeRow'),'danger')}
  </div>
  <div class="now-side">${tasks.map(x=>`<button type="button" data-side="${esc(sideKey(x))}">${art(x.icon)}${txt(x)}<span class="now-value">${star()}<span></span></span></button>`).join('')}</div>
  <label class="now-select">${t('nowWhich')}<select name="source">
   ${choices.map(r=>`<option value="${esc(r.key)}">${txt(r)} · ⁦${display(r.start)}⁩</option>`).join('')}
  </select></label>
  <div class="now-write">
   <label><span class="now-label"></span><input type="text" dir="auto" maxlength="60" name="label" placeholder="${t('nowExample')}" required></label>
   <div class="now-icons">${parts.map(k=>`<button type="button" data-art="${k}" aria-label="${k}">${art(k)}</button>`).join('')}</div>
  </div>
  <div class="now-stars">
   <label>${t('nowPoints')}<select name="points"><option value="auto"></option>
    <option value="0">${t('nowZero')}</option>${[1,2,3,4,5].map(n=>`<option value="${n}">${stars(n)}</option>`).join('')}
   </select></label>
   <b role="status"></b>
   <small>${t('nowRemember')}</small>
  </div>
  <label class="now-length">${t('mins')}<input type="number" dir="ltr" inputmode="numeric" name="mins" min="1" max="1439" required></label>
  <div class="now-times">${[5,10,15,30,60].map(n=>`<button type="button" class="soft" data-mins="${n}">${n}</button>`).join('')}</div>
  <div class="flex-preview" role="status"></div>
  <div class="flex-save">${btn('storeWritten',t('saveSide'),'soft')}${btn('saveStart',t('sideStart'),'primary')}<button class="primary" type="submit">${t('nowSave')}</button></div>
 </form>`)
 const form=document.querySelector('dialog .now-form')
 const {source,label,mins,points}=form.elements
 const overrides=new Map(Object.entries(f.sideStars||{}))
 const editMode=()=>mode==='create'||mode==='edit'
 const pointsKey=()=>mode==='side'?sideKey(preset):mode
 const selection=()=>overrides.get(pointsKey())??'auto'
 const show=n=>n===0?t('nowZero'):stars(n)
 const find=s=>form.querySelector(s),preview=find('.flex-preview'),save=find('[type=submit]')
 let mode,icon=parts[0],preset=byKey.get(focusId)||tasks[0]
 form.selectedSide=()=>({id:preset.id,name:txt(preset),version:f.version})
 form.sideAction=()=>({op:'saveSide',version:f.version,id:mode==='edit'?preset.id:undefined,
  label:label.value.trim(),icon,mins:+mins.value,points:selection()})
 const action=()=>({op:'startNow',version:f.version,date,cut:!!(current&&!movable(current)),current:current?.key||'',keys:rows.map(r=>r.key),
  length:+mins.value,...(mode==='play'?{play:true}:mode==='pick'?{key:source.value}:mode==='side'?{preset:sideKey(preset),points:selection()}:{label:label.value.trim(),icon,points:selection()})})
 function update(){
  for(const b of form.querySelectorAll('[data-mins]'))b.setAttribute('aria-pressed',String(+mins.value===+b.dataset.mins))
  for(const b of form.querySelectorAll('[data-art]'))b.setAttribute('aria-pressed',String(icon===b.dataset.art))
  const auto=sideEstimate(mode==='side'?preset.ar:label.value.trim(),+mins.value)
  points.options[0].textContent=t('priceAuto')+' · '+stars(auto)
  points.value=selection()
  find('.now-stars b').textContent=selection()==='auto'?'':t('nowSuggested')+' · '+stars(auto)
  for(const b of form.querySelectorAll('[data-side]')){
   const task=byKey.get(b.dataset.side)
   const active=preset===task&&mode==='side'
   const override=overrides.get(sideKey(task))
   const n=Number.isInteger(override)?override:active?auto:sideEstimate(task.ar,task.mins)
   b.setAttribute('aria-pressed',String(active))
   b.querySelector('.now-value span').textContent=show(n)
   b.querySelector('.now-value').classList.toggle('no-stars',n===0)
  }
  if(mode==='browse')return
  const canSave=!!label.value.trim()&&mins.validity.valid
  const store=find('[data-do=storeWritten]'),both=find('[data-do=saveStart]')
  both.hidden=late||!editMode()
  both.disabled=true
  save.className=editMode()&&!late?'soft':'primary'
  store.hidden=mode!=='write'
  store.disabled=!canSave
  preview.hidden=late||editMode()&&!canSave
  save.hidden=late&&!editMode()
  if(editMode()){
   save.disabled=!canSave
   save.textContent=t(mode==='edit'?'sideUpdate':'saveSide')
   if(!canSave)return
  }else{
   save.disabled=true
   save.textContent=t('nowSave')
  }
  if(late)return
  if(mode==='write'&&!label.value.trim()){preview.textContent=t('nowName');return}
  try{
   const ts=now(),plan=nowPlan(f,action(),ts)
   const remaining=plan.updated.slice(plan.position)
   let html=''
   if(current)html+='<p>'+t(movable(current)?'nowResume':'nowCut')+'</p>'
   if(plan.fit)html+='<p>'+t('flexReduced')+'</p>'
   for(const [i,r] of remaining.entries()){
    if(i===1)html+='<details'+(preview.querySelector('details[open]')?' open':'')+'><summary>'+t('nowLater')+'</summary>'
    html+=`<div class="${i?'':'flex-selected'}"><span>${art(r.icon)}${txt(r)}</span><bdi dir="ltr">${display(r.start)} – ${display(r.end)}</bdi></div>`
   }
   preview.innerHTML=html+`<div><span>${art('moon')}${t('flexSleep')}</span><bdi>${display(bed)}</bdi></div>`+(remaining.length>1?'</details>':'')
   if(editMode())both.disabled=false
   else{
    save.textContent=t('nowSave')+' · '+t('nowUntil')+' '+display(remaining[0].end)
    save.disabled=false
   }
  }catch(e){preview.textContent=t(e.message)}
 }
 function choose(next){
  const wasEditing=editMode()
  mode=next
  const browse=mode==='browse'
  form.classList.toggle('browsing',browse)
  save.disabled=browse
  mins.disabled=browse
  find('.now-picked').hidden=mode!=='side'
  find('.now-picked strong').innerHTML=art(preset.icon)+txt(preset)
  form.dataset.form=editMode()?'saveSide':'startNow'
  const title=mode==='create'?'sideAdd':mode==='edit'?'sideEdit':'startNow'
  form.closest('dialog').querySelector('#modalTitle').textContent=t(title)
  find('.now-hint').textContent=t(late?'sideLate':editMode()?'sideInfo':browse?'nowPickSide':mode==='play'?'nowPlayHelp':'nowHint')
  find('.now-hint').hidden=mode==='side'&&!late
  find('.now-label').textContent=t(editMode()?'sideTitle':'nowName')
  if(editMode()||wasEditing){
   label.value=mode==='edit'?preset.ar:''
   icon=mode==='edit'?preset.icon:parts[0]
   overrides.set('edit',overrides.get(sideKey(preset))??'auto')
   overrides.delete('create')
  }
  find('.now-select').hidden=source.disabled=mode!=='pick'
  find('.now-write').hidden=label.disabled=mode!=='write'&&!editMode()
  find('.now-side').hidden=!browse
  find('.side-tools').hidden=!browse&&(mode!=='side'||!preset.id)
  find('[data-manage=create]').hidden=!browse
  find('[data-manage=edit]').hidden=find('[data-do=askRemoveSide]').hidden=browse||!preset.id
  find('.now-stars').hidden=points.disabled=browse||mode==='pick'||mode==='play'
  find('.now-stars small').hidden=mode!=='side'
  for(const b of form.querySelectorAll('[data-quick]'))b.setAttribute('aria-pressed',String(!editMode()&&(browse?'side':mode)===b.dataset.quick))
  const selected=choices.find(r=>r.key===source.value)
  mins.value=mode==='side'||mode==='edit'?preset.mins:mode==='pick'?selected.end-selected.start:mode==='play'?30:10
  update()
 }
 form.onclick=e=>{
  const b=e.target.closest('button')
  if(!b||b.type==='submit')return
  if(b.dataset.manage||b.dataset.quick){
   choose(b.dataset.quick==='side'?'browse':b.dataset.manage||b.dataset.quick)
   if(b.dataset.manage)label.focus()
   return
  }
  if(b.dataset.side){preset=byKey.get(b.dataset.side);choose('side');form.closest('dialog').scrollTop=0;return}
  if(b.dataset.art)icon=b.dataset.art
  if(b.dataset.mins)mins.value=b.dataset.mins
  update()
 }
 form.oninput=e=>{
  if(e.target===source)return choose('pick')
  if(e.target===points)overrides.set(pointsKey(),points.value==='auto'?'auto':+points.value)
  update()
 }
 form.nowAction=()=>{if(mode==='browse')throw Error('nowPickSide');return action()}
 if(late||!choices.length){
  find('[data-quick=pick]').disabled=true
  if(!late)find('.quick-times').insertAdjacentHTML('afterend','<small>'+t('nowEmpty')+'</small>')
 }
 find('[data-quick=play]').disabled=late
 choose(focusId&&byKey.has(focusId)?'side':play&&!late?'play':'browse')
}
