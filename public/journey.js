import {lang,t,stars} from './lang.js'
import {btn,txt,art,player,esc} from './ui.js'
import {jarAmount,jarLimit,spendable,journey,plus} from './model.js'
import {rewardIcon} from './badges.js'
const say=(ar,en)=>lang==='ar'?ar:en
const label=(day,long=false)=>new Date(day).toLocaleDateString(lang==='ar'?'ar-KW-u-nu-latn':'en-GB',{weekday:'short',timeZone:'UTC',...(long?{month:'short',day:'numeric'}:{})})
const meter=(n,max)=>`<progress value="${n}" max="${max}" aria-label="${n} / ${max}"></progress>`
const partner=id=>id==='dad'?say('بابا','Dad'):say('ماما','Mom')
const habit=id=>({book:say('أقرا صفحة','Read a page'),walk:say('أمشي عشر دقايق','Walk for 10 minutes'),tidy:say('أرتّب أغراضي','Tidy my things')})[id]
const options=(ids,name)=>ids.map(id=>`<option value="${id}">${name(id)}</option>`).join('')
export function jarCard(f,adult=false){
 const r=f.config.rewards.find(r=>r.active&&r.id===f.jar?.id)
 if(!r&&!adult)return ''
 return `<section class="trip-card jar-card"><h3>🏦 ${t('saveJar')}</h3>
 ${r?`<div class="jar-goal">${art(rewardIcon(r))}<div><b>${txt(r)}</b> <bdi dir="ltr">${jarAmount(f)} / ${r.cost} ⭐</bdi>${meter(jarAmount(f),r.cost)}</div></div>
 <small>${say('متاح لباقي المكافآت','Available for other rewards')} · ${stars(spendable(f))}</small>`:say('احجزوا له جزء من نجومه لهدية كبيرة.','Set aside stars for a bigger reward.')}
 ${adult?btn('jarEdit',say('تعديل الحصّالة','Edit savings'),'soft'):''}</section>`
}
export function jarEditor(f){
 const rewards=f.config.rewards.filter(r=>r.active)
 const limit=jarLimit(f)
 return jarCard(f)+`<p>${say('الحجز من الرصيد الحالي. اكتب مجموع اللي تبيه بالحصّالة. الخصم يصير لما توافق على طلب الهدية.','Enter the total to reserve from the current balance. Stars are spent on approval.')}</p>
 <b>${say('تقدر تحجز لغاية','You can reserve up to')} ${stars(limit)}</b>
 ${limit&&rewards.length?`<form data-form="saveJar" data-prev="${esc(f.jar?.revision)}" data-balance="${f.balance}">
 <label>${say('الهدية','Reward')}<select name="id">${rewards.map(r=>`<option value="${esc(r.id)}" data-cost="${r.cost}" ${r.id===(f.jar?.id||f.profile.target)?'selected':''}>${txt(r)} · ${stars(r.cost)}</option>`).join('')}</select></label>
 <label>${say('مجموع النجوم المحجوزة','Total reserved stars')}<input required type="number" inputmode="numeric" name="amount" min="1" max="${limit}" value="${jarAmount(f)||1}"></label>
 <button class="primary">${t('save')}</button></form>`:''}
 ${f.jar?btn('jarRelease',say('فك الحجز','Release stars'),'outline',`data-prev="${esc(f.jar.revision)}" data-balance="${f.balance}"`):''}`
}
const rules=()=>say('كل يوم فيه إنجاز معتمد لحمّود يحسب له نقطة. بابا أو ماما يسجّل إنجازه مرة باليوم. التحدّي ٧ أيام وما يغيّر النجوم.','One point per day with an approved task. The parent checks in once per day. Seven days, no stars spent or earned.')
function challengeCard(f,q,date,adult){
 if(!q&&!adult)return ''
 const data=`data-prev="${esc(f.challenge?.revision)}" data-day="${date}"`
 const start=adult&&(!q||q.over)?`<form class="challenge-start" data-form="challenge" ${data}>
 <label>${say('ألعب مع','Play with')}<select name="partner">${options(['dad','mom'],partner)}</select></label>
 <label>${say('عادة الكبير','Parent habit')}<select name="habit">${options(['walk','book','tidy'],habit)}</select></label>
 <button class="primary">${q?say('جولة جديدة','New round'):t('start')}</button></form>`:''
 const name=esc(f.child),who=q&&partner(q.partner)
 const score=(title,count)=>`<div class="trip-score"><b>${title}</b>${meter(count,7)}<bdi>${count} / 7</bdi></div>`
 return `<section class="trip-card"><h3>🏆 ${t('challenge')}</h3>
 ${q?`<div>${who} · ${habit(q.habit)} · ${say('لغاية','Until')} ${label(q.end,true)}</div>${score(name,q.child)}${score(who,q.adult)}
 ${q.over?`<strong>${q.child===q.adult?say('تعادل!','Tie!'):say('بطل الأسبوع ','Winner · ')+(q.child>q.adult?name:who)}</strong>`:adult?`<div class="row">${q.marked?say('✓ تسجّلت نقطة اليوم','✓ Checked in'):btn('challenge:mark',who+' · '+say('أنجزت اليوم','Done today'),'primary',data)}${btn('challenge:stop',say('إنهاء التحدّي','End challenge'),'outline',data)}</div>`:''}`:''}
 <small>${rules()}</small>${start}</section>`
}
export function journeyPanel(f,date,minute,adult=false){
 const {days,memories,wins,challenge}=journey(f,date,minute)
 const level=1+Math.floor(wins/5)
 return `<div class="trip"><section class="trip-card">
 <div class="trip-level tier-${Math.min(level,4)}">${player(f.profile)}<div><h3>${say('المستوى','Level')} ${level} · ${['🌱','🌟','🚀','👑'][Math.min(level-1,3)]}</h3>
 ${meter(wins%5,5)}<small>${say('إنجازات للمستوى الياي','Tasks to level up')} · ${5-wins%5}</small></div></div>
 <div class="trip-map">${days.map(({day,approved,pending})=>`<div class="${approved?'won':''} ${day===date?'now':''}"><small title="${label(day,true)}">${day===date?t('today'):label(day).replace(/^ال/,'')}</small><b>${approved?'⭐':pending?'⌛':'·'}</b>${approved||'–'}</div>`).join('')}</div>
 <small>${say('⭐ إنجازات اعتمدها الأهل  ·  ⌛ ناطر الموافقة','⭐ Approved tasks · ⌛ Pending')}</small></section>
 ${challengeCard(f,challenge,date,adult)}${jarCard(f,adult)}
 <section class="trip-card"><h3>📖 ${say('ألبوم الإنجازات','Memory book')}</h3>
 ${memories.map(({day,goals})=>`<details><summary>${label(day,true)} · ${goals.length} ✓</summary><p>${goals.map(txt).join(' · ')}</p></details>`).join('')||say('أول إنجاز يعتمده أحد من أهلك بيطلع هني.','Your first approved task will appear here.')}
 ${adult?'':btn('album',say('ميدالياتي','My medals'),'soft')}</section></div>`
}
// Consider only completed time slots. A request awaiting review is never a missed habit.
export function habitReport(f,date,minute){
 const counts=new Map()
 for(const [day,rows] of Object.entries(f.days)){
  if(day<plus(date,-6)||day>date)continue
  for(const x of rows){
   if(day===date&&x.end>minute)continue
   for(const task of x.steps||[x]){
    if(!task.goal||task.state==='pending')continue
    const goal=task.goal,key=goal.id+'|'+goal.ar
    const stat=counts.get(key)||{goal,done:0,total:0,help:0}
    stat.total++
    if(task.state==='approved')stat.done++
    if(task.assisted||task.state==='needs_help')stat.help++
    counts.set(key,stat)
   }
  }
 }
 const habits=[...counts.values()].filter(x=>x.total>=2).sort((a,b)=>b.done/b.total-a.done/a.total||b.total-a.total)
 const best=habits.find(x=>x.done),support=habits.find(x=>x.help)||habits.reverse().find(x=>x.done<x.total&&x!==best)
 const summary=x=>txt(x.goal)+' <bdi>'+x.done+' / '+x.total+'</bdi>'
 return `<section class="panel habit-report"><h2>${say('شنو لاحظنا هالأسبوع؟','This week’s habits')}</h2>
 ${best?`<p>🌟 ${say('أكثر عادة اعتمدتوها بالنسبة لفرصها','Highest approval rate')} · <b>${summary(best)}</b></p>`:''}
 ${support?`<p>🤝 <b>${summary(support)}</b> · ${support.help?say('جرّبوا أول خطوة معاه باچر، وخلّوه يكمّل بروحه.','Needed help. Try the first step together tomorrow.'):say('تأكّدوا من تسجيل الإنجاز معاه عقب النشاط.','Check in together after the activity.')}</p>`:''}
 <small>${say('نحسب العادات اللي مرّ وقتها مرتين على الأقل، ونستثني اللي ناطر موافقتكم.','Based on at least two elapsed slots per habit, excluding pending requests.')}</small></section>`
}
