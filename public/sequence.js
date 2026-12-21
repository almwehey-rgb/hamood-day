import {prepare,nowPlan,pauseablePlay,movable,sideList,sideKey,sideEstimate,dayTiming} from './model.js'
import {lang,t} from './lang.js'
import {btn,title,art,esc,clock,symbol} from './ui.js'
const say=(ar,en)=>lang==='ar'?ar:en
const clean=text=>text.trim().toLowerCase().replace(/[\u064b-\u065fـ]/g,'').replace(/[أإآ]/g,'ا')
const digits=text=>text.replace(/[٠-٩]/g,n=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(n))).replace(/[۰-۹]/g,n=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(n)))
export function parseSequence(text,f){
 const line=digits(text).replace(/\s+و(?=(?:لعب|اكل|أكل|غدا|غداء|عشا|تسبح)(?:\s|$))/g,'،')
 return line.split(/[,،\n+;؛→←]|\s+(?:بعدين|عقبها|ثم|وبعدين|وعقبها)\s+/).map(s=>s.trim()).filter(Boolean).map(token=>{
  const match=token.match(/^(.+?)\s+(\d{1,4})\s*(?:د|دقايق|دقائق|دقيقه|دقيقة|min)?$/i)
  const label=(match?.[1]||token).trim(),word=clean(label)
  const preset=sideList(f).find(x=>[x.ar,x.en].some(s=>clean(s)===word))
  const play=/^(?:لعب|العب|اللعب|وقت اللعب|يلعب|لعب حر|play|play time)$/.test(word)
  const meal=/^(?:وقت )?(?:اكل|ياكل|الغدا|الغداء|غدا|غداء|عشا|عشاء|العشا|العشاء|فطور|سناك|eat|food|meal|lunch|dinner|breakfast)$/.test(word)
  const bath=/^(?:تسبح|يتسبح|اتسبح|سبوح|شاور|shower)$/.test(word)
  const icon=play?'ball':meal?(/غد|lunch/.test(word)?'machboos':'food'):bath?'shower':preset?.icon||'boy'
  const length=match?Number(match[2]):preset?.mins||(play?30:meal?20:15)
  const points=preset?(f.sideStars?.[sideKey(preset)]??'auto'):0
  return {label,icon,play,length,points}
 })
}
export function savedSequences(f,canStart){
 const presets=f.sequencePresets||[]
 if(!presets.length)return ''
 return `<div class="saved-sequences"><strong>${t('savedSequences')}</strong>
 <div class="sequence-cards">${presets.map(({id,name,items})=>{
  const resume=items.some(x=>x.remaining)
  const duration=items.reduce((sum,x)=>sum+x.length,0)
  const summary=items.map(x=>esc(x.label)).join(say(' ← ',' → '))
  return `<div>${btn('runSequence:'+id,`<span aria-hidden="true">▶</span><span><b>${esc(name)}</b><small>${summary}</small></span><bdi>${resume?say('مرن','Flex'):duration+' '+t('timeMinute')}</bdi>`,'run-sequence',canStart?'':'disabled')}
   ${symbol('editSequence:'+id,'edit','edit','soft')}</div>`
 }).join('')}</div></div>`
}
export function sequenceLinks(current,next){
 const pause=pauseablePlay(current)
 const skip=current?.sequence&&current.sequence===next?.sequence
 return `<div class="sequence-links">${btn('sequence',t('sequence'),'soft')}
 ${pause?btn('pausePlay',t('pausePlay'),'soft'):''}
 ${skip?btn('nextNow:'+current.key+':'+next.key,say('التالي الحين','Next now')+' · '+title(next),'outline'):''}</div>`
}
export function sequenceStart(f,stamp,presetId){
 const {date,current,rows}=prepare(f,stamp)
 return {op:'sequence',version:f.version,date,keys:rows.map(r=>r.key),current:current?.key||'',cut:!!current&&!movable(current),choice:current?.choice||'',presetId}
}
export function openSequence(f,now,pop,h24,pause,id){
 const stamp=now(),base=sequenceStart(f,stamp)
 const {date,current,minute}=prepare(f,stamp)
 const canPause=pauseablePlay(current)
 const preset=id&&f.sequencePresets?.find(x=>x.id===id)
 if(id&&!preset)throw Error('STALE_VERSION')
 const afterBed=minute>=dayTiming(f,date).bed
 const example=say('لعب ٢٠، أكل ١٥، لعب ٣٠','Play 20, Eat 15, Play 30')
 pop('sequence',`<form class="sequence-form" data-form="sequence">
 <small>${say('اكتب الأنشطة بالترتيب وافصلهم بفاصلة. الرقم بالدقايق. الحفظ بروحه ما يغيّر جدول اليوم.','Separate activities with commas. Numbers are minutes. Saving leaves today unchanged.')}</small>
 <div class="sequence-links"><button type="button" class="soft" data-example="three">${say('لعب ← أكل ← لعب','Play → Eat → Play')}</button>
 ${canPause?`<button type="button" class="soft" data-example="resume">${say('أكل ثم باقي اللعب','Eat then resume')}</button>`:''}</div>
 <textarea aria-label="${t('sequence')}" maxlength="620" rows="2" dir="auto" placeholder="${example}"></textarea>
 <div class="sequence-list"></div>
 <div class="sequence-impact" role="status"></div>
 <div class="sequence-store">
 <input type="text" maxlength="40" dir="auto" aria-label="${say('اسم الترتيب','Sequence name')}" placeholder="${say('اسم الترتيب (اختياري)','Sequence name (optional)')}" value="${esc(preset?.name||'')}">
 ${btn('saveSequence',t('saveSequence'),'soft')}</div>
 <div class="flex-save">${preset?btn('removeSequence:'+id,t('removeSequence'),'outline'):btn('closeModal',t('cancel'),'outline')}<button type="submit" class="primary">${say('ابدأ بالترتيب','Start sequence')}</button></div></form>`)
 const form=document.querySelector('dialog .sequence-form')
 const box=form.querySelector('textarea'),list=form.querySelector('.sequence-list'),impact=form.querySelector('.sequence-impact'),save=form.querySelector('[type=submit]')
 const name=form.querySelector('.sequence-store input'),store=form.querySelector('[data-do="saveSequence"]')
 let items=structuredClone(preset?.items||[])
 const time=n=>`<bdi>${clock(n,h24)}</bdi>`
 const action=()=>({...base,items:canPause?items:items.map(x=>({...x,remaining:false}))})
 const preview=()=>{
  save.disabled=true
  form.querySelector(':scope > small').hidden=items.length>0
  store.disabled=!items.length||items.length>8||items.some(x=>x.label.length>60||!Number.isInteger(x.length)||x.length<1||x.length>=1440)
  impact.textContent=''
  const nodes=[...list.children]
  nodes.forEach((node,i)=>{
   const item=items[i]
   node.querySelector('small').textContent=''
   const auto=node.querySelector('[value="auto"]')
   auto.textContent=say('تلقائي','Auto')+' '+sideEstimate(item.label,item.length||1)+' ⭐'
  })
  if(!items.length)return
  if(items.length>8){impact.textContent=say('حط لغاية ٨ أنشطة بالمرة.','Up to 8 activities at once.');return}
  if(items.some(x=>x.label.length>60)){impact.textContent=say('اختصر اسم النشاط إلى ٦٠ حرف أو أقل.','Use up to 60 characters per name.');return}
  if(afterBed){impact.textContent=say('تقدر تحفظ الترتيب وتشغّله باچر.','Save now and start tomorrow.');return}
  try{
   const plan=nowPlan(f,action(),now())
   nodes.forEach((node,i)=>{
    const r=plan.updated[plan.position+i]
    node.querySelector('small').innerHTML=`<bdi dir="ltr">${time(r.start)} – ${time(r.end)}</bdi>`
   })
   const tail=plan.updated.slice(plan.position+items.length)
   const note=canPause?(items.some(x=>x.remaining)?say('يرجع لباقي وقت لعبه بنفس اختياره.','Resumes the same game for the time left.'):say('التشغيل ينهي اللعب الحالي.','Current play ends and the new plan starts.')):current?t(movable(current)?'nowResume':'nowCut'):''
   impact.innerHTML=`<small>${note}</small>${plan.fit?`<small class="fit-warning">${say('وقت التشغيل بنقصّر بعض الأنشطة عشان ما يتأخر النوم.',t('flexReduced'))}</small>`:''}
   <details><summary>${say('باقي اليوم · النوم','Rest of today · Bedtime')} ${time(dayTiming(f,date).bed)}</summary>
   ${tail.map(x=>`<div class="row spaced">${title(x)} <bdi dir="ltr">${time(x.start)} – ${time(x.end)}</bdi></div>`).join('')}</details>`
   save.disabled=false
  }catch(e){impact.textContent=t(e.message)}
 }
 function paint(){
  list.innerHTML=items.slice(0,8).map((x,i)=>`<div data-step="${i}">
   <div class="seq-name">${art(x.icon)}<b>${i+1}. ${esc(x.label)}</b>
   <button type="button" data-move="-1" aria-label="${say('فوق','Up')}" ${i?'':'disabled'}>↑</button>
   <button type="button" data-move="1" aria-label="${say('تحت','Down')}" ${i===items.length-1?'disabled':''}>↓</button>
   <button type="button" data-move="0" aria-label="${say('حذف','Remove')}">×</button></div>
   <div class="seq-settings"><small></small><label><input type="number" inputmode="numeric" value="${x.length}" min="1" max="1439" required aria-label="${t('timeMinute')}"> ${t('timeMinute')}</label>
   <select aria-label="${t('myStars')}">${[0,1,2,3,4,5,'auto'].map(n=>`<option value="${n}" ${n===x.points?'selected':''}>${n} ⭐</option>`).join('')}</select></div>
   ${x.remaining?`<em>${say('إذا كان يلعب نكمّل الوقت الباقي، وإلا نستخدم الدقايق المحفوظة. غيّرها لتثبيت المدة.','Resume play if active or use saved minutes. Edit minutes for a fixed duration.')}</em>`:''}
  </div>`).join('')
  preview()
 }
 function syncText(){box.value=items.map(x=>x.label+' '+x.length).join(say('، ', ', '))}
 function examplePlan(resume){
  if(resume&&canPause){
   items=parseSequence(say('أكل ٢٠، لعب','Eat 20, Play'),f)
   items[1].remaining=true
   items[1].length=current.end-prepare(f,now()).minute
  }else items=parseSequence(example,f)
  syncText();paint()
 }
 box.oninput=()=>{
  const previous=items
  items=parseSequence(box.value,f).map((x,i)=>previous[i]?.label===x.label?{...x,points:previous[i].points,remaining:!!previous[i].remaining&&previous[i].length===x.length}:x)
  paint()
 }
 form.onclick=e=>{
  const el=e.target.closest('button')
  if(el?.dataset.example){examplePlan(el.dataset.example==='resume');return}
  if(el?.dataset.move==null)return
  const i=+el.closest('[data-step]').dataset.step,d=+el.dataset.move
  if(!d)items.splice(i,1)
  else [items[i],items[i+d]]=[items[i+d],items[i]]
  if(items[0]?.remaining)items[0].remaining=false
  syncText();paint()
 }
 list.oninput=e=>{
  const node=e.target.closest('[data-step]'),item=items[+node.dataset.step]
  if(e.target.tagName==='INPUT'){
   item.length=+e.target.value;item.remaining=false
   node.querySelector('em')?.remove()
   syncText()
  }else item.points=e.target.value==='auto'?'auto':+e.target.value
  preview()
 }
 form.sequenceAction=()=>{nowPlan(f,action(),now());return action()}
 form.presetAction=()=>({op:'saveSequence',version:base.version,id,name:name.value.trim()||items.map(x=>x.label).join(' · ').slice(0,40),items})
 if(preset){syncText();paint()}
 else if(pause&&canPause)examplePlan(true)
 else paint()
}
