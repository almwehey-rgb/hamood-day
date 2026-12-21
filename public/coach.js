import {gameList,plus,opportunities} from './model.js'
import {btn,txt,esc} from './ui.js'
import {lang,t} from './lang.js'
const say=(ar,en)=>lang==='ar'?ar:en
const levels=()=>[say('بروحه','On his own'),say('بتذكير','Reminder'),say('معانا','Together')]
const shortDate=day=>new Date(day).toLocaleDateString(lang==='ar'?'ar-KW-u-nu-latn':'en-GB',{day:'numeric',month:'short',timeZone:'UTC'})
export function trialStats(f,date){
 const trial=f.trial||{start:date,logs:{}}
 const days=Array.from({length:14},(_,i)=>plus(trial.start,i))
 const weeks=[days.slice(0,7),days.slice(7)].map(week=>{
  const logs=week.map(d=>trial.logs[d]).filter(Boolean)
  const goals=week.filter(d=>d<=date).flatMap(d=>opportunities(f.days[d]||[])).filter(x=>x.goal&&x.state==='approved')
  return {count:logs.length,solo:logs.filter(l=>l.value===0).length,approved:goals.length}
 })
 return {days,weeks,logs:trial.logs,over:date>days[13]}
}
export function trialShortcut(f,date){
 const {days,logs,over}=trialStats(f,date)
 const label=!f.trial?t('trial'):over?say('نتيجة الأسبوعين','Two-week results'):logs[date]?say('تم تسجيل اليوم','Today logged'):say('سجّل اليوم','Log today')+' · '+(days.indexOf(date)+1)+'/14'
 return btn('trialView','📅 '+label,'outline')
}
export function trialPanel(f,date){
 const {days,weeks,logs,over}=trialStats(f,date)
 const today=logs[date],previous=f.trial?.revision||''
 const [a,b]=weeks,delta=a.count>=3&&b.count>=3?Math.round(100*(b.solo/b.count-a.solo/a.count)):null
 const trend=delta===null?say('سجّلوا ٣ أيام على الأقل من كل أسبوع عشان نقارن الاستقلالية.','Log at least three days each week to compare independence.'):
  delta===0?say('نسبة الأيام اللي بدأ فيها بروحه ثابتة.','The share of independent days is unchanged.'):
  (delta>0?say('زادت','Up'):say('قلّت','Down'))+' '+say('نسبة الأيام اللي بدأ فيها بروحه بمقدار ','by ')+Math.abs(delta)+say(' نقطة مئوية.',' percentage points.')
 return `<div class="trial-box">
 <b>${shortDate(days[0])} – ${shortDate(days[13])}</b>
 <div class="trial-grid">${days.map((d,i)=>`<span class="${d===date?'current-day':''} ${logs[d]?'recorded':''}" title="${esc(shortDate(d))}">${logs[d]?['★','🔔','🤝'][logs[d].value]:i+1}</span>`).join('')}</div>
 ${over?btn('trialStart:'+date,say('ابدأ أسبوعين يداد','Start another two weeks'),'outline',`data-previous="${esc(previous)}"`):`
 <form data-form="trial" data-day="${date}" data-prev="${esc(previous)}">
 <b>${say('شلون بدأ روتينه اليوم؟','How did he start his routine today?')}</b>
 <div class="trial-options">${levels().map((label,i)=>`<label><input type="radio" name="value" value="${i}" required ${today?.value===i?'checked':''}>${['★','🔔','🤝'][i]} ${label}</label>`).join('')}</div>
 <label>${say('شنو حب أو تجاهل؟ ملاحظة للأهل فقط','What worked or got skipped? Parents only')}<input name="note" maxlength="120" value="${esc(today?.note)}" dir="auto"></label>
 <button class="primary">${today?say('عدّل تسجيل اليوم','Update today'):say('سجّل اليوم','Log today')}</button></form>`}
 ${weeks.map((w,i)=>`<div class="week-stat"><b>${t('week')} ${i+1}</b><span>${say('بروحه','Independent')} <bdi>${w.solo} / ${w.count}</bdi></span><span>✓ ${w.approved} ${say('إنجاز','approved')}</span></div>`).join('')}
 <small>${trend} ${say('الأيام اللي ما سجّلتوها ما تنحسب. كل يوم له تسجيل واحد مشترك بينكم.','Unlogged days are excluded. Parents share one entry per day.')}</small>
 ${days.filter(d=>logs[d]?.note).map(d=>`<div class="trial-note">${shortDate(d)} · ${esc(logs[d].note)}</div>`).join('')}
 </div>`
}
// Use only observed events and separate parental observations from activity data.
export function coaching(f,date,minute){
 const games=new Map(),habits=new Map()
 for(const [day,rows] of Object.entries(f.days)){
  if(day<plus(date,-6)||day>date)continue
  for(const x of rows){
   if(day===date&&x.start>minute)continue
   if(x.choice)games.set(x.choice,(games.get(x.choice)||0)+1)
   if(day===date&&x.end>minute)continue
   for(const task of x.steps||[x]){
    if(!task.goal||task.state==='pending')continue
    const key=task.goal.id+'|'+task.goal.ar
    const stat=habits.get(key)||{goal:task.goal,solo:0,help:0,total:0}
    stat.total++
    if(task.assisted||task.state==='needs_help'||f.help.some(h=>h.type==='help'&&h.key===task.key))stat.help++
    else if(task.state==='approved')stat.solo++
    habits.set(key,stat)
   }
  }
 }
 const suggestions=[]
 const supported=[...habits.values()].filter(h=>h.help>=2).sort((a,b)=>b.help-a.help)[0]
 const strong=[...habits.values()].find(h=>h.total>=3&&h.solo===h.total)
 const [id,n]=[...games].sort((a,b)=>b[1]-a[1])[0]||[]
 const favorite=gameList(f.config).find(g=>g.id===id)
 if(supported)suggestions.push(say('في «','For “')+txt(supported.goal)+say('» تسجّلت مساعدة ','” help was recorded ')+supported.help+say(' مرات. باچر قسّموها لخطوتين وابدوا أول وحدة معاه.',' times. Split it into two steps and start the first together.'))
 if(strong)suggestions.push(say('اعتمدتوا «','You approved “')+txt(strong.goal)+say('» بدون مساعدة مسجّلة ','” without recorded help ')+strong.total+say(' مرات. جرّبوا تنطرون دقيقتين قبل التذكير.',' times. Wait two minutes before prompting.'))
 if(favorite&&n>=2)suggestions.push(say('اختار «','Picked “')+txt(favorite)+say('» ','” ')+n+say(' مرات. خلّوها ضمن خيارات اللعب مع لعبة يديدة.',' times. Pair it with a new game in the play choices.'))
 const {weeks}=trialStats(f,date)
 const w=weeks[1].count>=3?weeks[1]:weeks[0]
 if(w.count>=3&&w.solo*2<w.count)suggestions.push(say('أغلب الأيام المسجّلة احتاج تذكير أو مشاركة. جرّبوا تثبّتون أول خطوة كل يوم بنفس الوقت.','Most logged days needed prompting or help. Try keeping the first step at the same time each day.'))
 return `<section class="panel coach"><h2>${say('اقتراحات لكم','Suggestions for you')}</h2>
 ${suggestions.length?suggestions.map(s=>`<p>${s}</p>`).join(''):say('خلّوه يختار لعبته وسجّلوا شلون يبدأ يومه. الاقتراحات تتغيّر لما تتكرّر اختياراته أو عاداته.','Log how he starts and let him pick a game. Suggestions update when a pattern emerges.')}
 <div class="row">${trialShortcut(f,date)}${btn('page:schedule',t('schedule'),'soft')}${f.published&&favorite&&n>=2?btn('gamePlan',t('gamePlan'),'soft'):''}</div></section>`
}
