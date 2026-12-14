import {normal,rewardChoices} from './badges.js'
import {quantity,taskEstimate} from './pricing.js'
import {morningSteps} from './model.js'
import {t,lang,stars} from './lang.js'
import {star} from './icons.js'

// Estimate from the published weekly routine only. Bonuses are optional.
export function weeklyCapacity(config){
 const active=new Set(config.goals.filter(g=>g.active).map(g=>g.id))
 const count=rows=>rows.reduce((sum,x)=>sum+(x.morning?morningSteps.length:active.has(x.goal)?1:0),0)
 return count(config.school)*config.week.length+count(config.holiday)*(7-config.week.length)
}
function daysHint(cost,config){
 const weekly=weeklyCapacity(config)
 if(!weekly)return t('priceNoPlan')
 const days=Math.ceil(cost*7/weekly)
 const span=lang==='ar'?(days===1?'يوم واحد':days===2?'يومين':days+(days<11?' أيام':' يوم')):days+(days===1?' day':' days')
 const rate=weekly%7?stars(weekly)+(lang==='ar'?' بالأسبوع':' per week'):stars(weekly/7)+(lang==='ar'?' باليوم كمعدّل':' per day on average')
 return lang==='ar'?'من الصفر في حدود '+span+' إذا كمّل الروتين · '+rate:
  'About '+span+' from zero with a full routine · '+rate
}
export function estimatePanel(task=false){
 const kinds=task?['1','2','3','4','5']:['simple','treat','outing','gift','big']
 return `<section class="star-estimate">
 <div class="estimate-head"><b>${star()}${t('starCalc')}</b><strong aria-live="polite"></strong></div>
 <small class="estimate-why"></small>
 <small class="estimate-days"></small>
 <details><summary>${t(task?'taskRefine':'priceRefine')}</summary>
 <div class="estimate-fields">
 <label>${t(task?'taskEffort':'priceKind')}<select data-factor="kind"><option value="auto">${t('priceAuto')}</option>
 ${kinds.map(k=>`<option value="${k}">${t('tier_'+k)}</option>`).join('')}</select></label>
 ${task?'':`<label>${t('priceKD')}<input data-factor="kd" dir="ltr" inputmode="decimal" maxlength="9" placeholder="1.500"></label>`}
 <label>${t('priceMinutes')}<input data-factor="minutes" inputmode="numeric" maxlength="4" dir="ltr" placeholder="${task?'10':'30'}"></label>
 </div>
 <small>${t(task?'taskMethod':'priceMethod')}</small>
 </details>
 <div class="estimate-footer"><small></small><button type="button" class="soft" data-design="suggest">${t('priceApply')}</button></div>
 </section>`
}

export function setupEstimate(form,state){
 const el=form.querySelector('.star-estimate')
 if(!el)return
 const task=form.dataset.form==='voiceTask',control=task?form.elements.points:form.elements.cost
 const query=selector=>el.querySelector(selector)
 const factor=k=>query('[data-factor="'+k+'"]')
 const apply=query('button'),kind=factor('kind'),kd=factor('kd'),minutes=factor('minutes')
 const title=()=>task?form.elements.label.value.trim():form.elements.ar.value.trim()||form.elements.en.value.trim()
 const existing=!task&&!!title()
 let manual=existing,estimate
 el.addEventListener('invalid',()=>{query('details').open=true},true)
 function refresh(){
  const settings={kind:kind.value,kd:quantity(kd?.value),minutes:quantity(minutes.value,true)}
  for(const k of ['minutes','kd']){
   if(factor(k))factor(k).setCustomValidity(Number.isNaN(settings[k])?t('priceInvalid'):'')
  }
  const invalid=Number.isNaN(settings.kd)||Number.isNaN(settings.minutes)
  const hasInfo=!!title()||kind.value!=='auto'||!!kd?.value||!!minutes.value
  estimate=invalid||!hasInfo?null:task?taskEstimate(title(),normal(title()),settings):
   rewardChoices(title(),state.data.rewardMemory,0,settings)
  if(!manual&&!invalid)control.value=estimate?.cost??(task?1:2)
  query('strong').textContent=estimate?stars(estimate.cost):'—'
  query('.estimate-why').textContent=t(invalid?'priceInvalid':estimate?.reason||(task?'taskStart':'priceStart'))
  query('.estimate-days').textContent=task||!estimate?'':daysHint(estimate.cost,state.data.config)
  const different=estimate&&+control.value!==estimate.cost
  apply.hidden=!different
  query('.estimate-footer small').textContent=!estimate?'':t(different?'priceKept':manual?'priceManual':'priceAutoFill')
  query('.estimate-footer').hidden=!estimate
 }
 form.addEventListener('input',e=>{
  if(e.target===control)manual=true
  if(e.target===control||el.contains(e.target)||['ar','en','label'].includes(e.target.name))refresh()
 })
 apply.onclick=()=>{manual=false;refresh()}
 refresh()
}
