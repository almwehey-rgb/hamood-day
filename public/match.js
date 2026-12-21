import {eventFor,eventTime} from './reward-event.js'
import {hm,minutes,local,dayTiming} from './model.js'
import {btn,txt,esc} from './ui.js'
import {lang,t} from './lang.js'
const say=(ar,en)=>lang==='ar'?ar:en
function stamp(at,zone){
 return new Intl.DateTimeFormat(lang==='ar'?'ar-KW-u-nu-latn':'en-GB',{timeZone:zone,day:'numeric',month:'short',hour:'numeric',minute:'2-digit',hour12:true}).format(at)
}
export function countdownText(at,now,prep=false){
 const seconds=Math.max(0,Math.ceil((at-now)/1000))
 if(!seconds)return prep?t('startPrep'):say('حان الموعد!','It’s time!')
 const time=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(x=>String(x).padStart(2,'0')).join(':')
 return time
}
export function tickEvents(root,now){
 for(const el of root.querySelectorAll('[data-event-at]'))el.textContent=countdownText(+el.dataset.eventAt,now,el.hasAttribute('data-prep'))
 for(const b of root.querySelectorAll('[data-unlock-at]'))b.disabled=now<+b.dataset.unlockAt
}
export const ticker=(at,now,prep=false)=>`<bdi class="kick-timer" title="${say('ساعات ثم دقائق ثم ثواني','Hours, minutes, seconds')}" data-event-at="${at}" ${prep?'data-prep':''}>${countdownText(at,now,prep)}</bdi>`
const pitch=`<svg viewBox="0 0 520 180" aria-hidden="true" preserveAspectRatio="none" class="stadium">
 <path fill="#11203d" d="M0 0H520V180H0Z"/>
 <path fill="#254572" d="M0 20Q260 95 520 20V164H0Z"/>
 ${Array.from({length:7},(_,i)=>`<path d="M0 ${30+i*13}Q260 ${106+i*7} 520 ${30+i*13}" stroke="${['#9deeff','#ffffff','#9da7cb'][i%3]}" stroke-width="3" stroke-dasharray="2 5 3 7" fill="none" opacity=".65"/>`).join('')}
 <path fill="#158860" d="M0 116Q260 133 520 116V180H0Z"/>
 <path d="M0 132H520M0 160H520" stroke="#46b579" stroke-width="13" opacity=".65"/>
 <path d="M260 124V180M0 137H59L46 173H0M520 137H461L474 173H520" stroke="#e0fff1" stroke-width="2" fill="none"/>
 <ellipse cx="260" cy="151" rx="48" ry="17" fill="none" stroke="white" stroke-width="2"/>
 <path fill="#e1ffff" opacity=".15" d="M18 10L0 160L155 145L61 16M502 10L520 160L365 145L460 16"/>
 <path stroke="#fff" stroke-width="9" stroke-dasharray="6 2" d="M12 11L67 20M508 11L453 20"/>
 </svg>`
export function eventBanner(r,zone,now,homeStatus=''){
 const event=eventFor(r)
 if(!event)return ''
 const at=eventTime(event,zone)
 const date=`<bdi>${stamp(at,zone)}</bdi>`
 if(!event.match)return `<div class="gift-clock">🕒 ${date} ${ticker(at,now)}</div>`
 return `<div class="match-art">${pitch}<div class="match-score">
 <strong>🏆 ${homeStatus?t('goal'):say('النهائي','Final')}<span class="match-date"> · ${date}</span></strong>
 <div class="teams"><b class="nassr">${say('النصر','Al Nassr')}</b><img src="/ronaldo.jpg" alt="${say('رونالدو','Ronaldo')}"><b class="ahli">${say('الأهلي','Al Ahli')}</b></div>
 ${ticker(at,now)}${homeStatus?`<span class="match-status">${homeStatus}</span>`:''}</div></div>`
}
export function eventFields(r,today,initialMinute){
 const e=eventFor(r)
 return `<fieldset class="event-input"><legend>🗓️ ${t('rewardTime')}</legend>
 <label class="check-event"><input type="checkbox" name="timed" ${e||today?'checked':''}>${say('تاريخ ووقت خاص','Use a custom date and time')}</label>
 <div class="event-options">
 <div class="event-pair"><label>${say('التاريخ','Date')}<input type="date" name="eday" value="${esc(e?.date||today)}"></label>
 <label>${say('الساعة','Time')}<input type="time" name="etime" value="${e?hm(e.minute):initialMinute!=null?hm(initialMinute):''}"></label></div>
 <label>${say('أبدأ التجهيز قبلها بكم دقيقة؟','Minutes for preparation')}<input type="number" name="lead" value="${e?.lead??30}" min="0" max="1440" inputmode="numeric"></label>
 ${initialMinute==null||e?.match?`<label class="check-event"><input type="checkbox" name="match" ${e?.match?'checked':''}>${t('finalMatch')}</label>`:''}
 </div></fieldset>`
}
export function parseEvent(d,zone,now,previous){
 const {timed,eday,etime,lead,match}=d
 for(const key of ['timed','eday','etime','lead','match'])delete d[key]
 if(!timed)return false
 if(!eday||!etime||!lead)throw Error('timeNeeded')
 const event={date:eday,minute:minutes(etime),lead:Number(lead),match:!!match}
 if(eventTime(event,zone)<=now&&JSON.stringify(event)!==JSON.stringify(previous))throw Error('EXPIRED')
 return event
}
export function eventForm(f,r,now){
 return `<form data-form="rewardTime:${esc(r.id)}" data-version="${f.version}"><h3>${txt(r)}</h3>
 ${eventBanner(r,f.config.zone,now)}${eventFields(r,local(now,f.config.zone).date)}
 <small>${esc(f.config.zone)} · ${say('يتغيّر موعد الطلبات المفتوحة إلا اللي حدّدت لها وقت منفصل.','Also updates open orders unless you set a separate delivery time.')}</small><button class="primary">${t('save')}</button></form>`
}
export function orderTimeForm(f,o,now){
 const today=local(now,f.config.zone).date
 const date=o.date<today?today:o.date
 return `<form data-form="orderTime:${esc(o.id)}" data-version="${f.version}" data-date="${esc(o.date)}">
 <h3>${txt(o.reward)}</h3>
 ${eventFields(o.reward,date,dayTiming(f,date).from)}
 <small>${esc(f.config.zone)} · ${say('التعديل لهالطلب بس، وما راح تنخصم نجوم مرة ثانية. شيل الصح للرجوع لوقت المكافآت العادي.','Only this order changes. No extra stars are spent. Uncheck to use the regular reward window.')}</small>
 <button class="primary">${t('save')}</button></form>`
}
export function prepCard(r,zone,now,orderId){
 const e=eventFor(r)
 if(!e)return ''
 const at=eventTime(e,zone),start=at-e.lead*60000
 return `<section class="prep-time">${orderId?'':`<b>${txt(r)}</b>`}${eventBanner(r,zone,now)}
 <div>${t('startPrep')} · <bdi>${stamp(start,zone)}</bdi> ${ticker(start,now,true)}</div>
 <div class="row">${orderId?'':btn('rewardTime:'+r.id,t('edit'),'outline')}${btn(orderId?'orderCalendar:'+orderId:'eventCalendar:'+r.id,say('إضافة للتقويم','Add to calendar'),'soft')}</div></section>`
}
export function prepList(f,now){
 const rank=r=>{
  const at=eventTime(eventFor(r),f.config.zone)
  return at==null?Infinity:at>now-60000?at:Number.MAX_SAFE_INTEGER
 }
 return f.config.rewards.filter(r=>r.active).sort((a,b)=>rank(a)-rank(b)).map(r=>prepCard(r,f.config.zone,now)||`<div class="line"><b>${txt(r)}</b>${btn('rewardTime:'+r.id,t('rewardTime'),'soft')}</div>`).join('')
}
export function calendarFile(r,zone,now){
 const e=eventFor(r),at=eventTime(e,zone)
 const utc=n=>new Date(n).toISOString().replace(/[-:]/g,'').replace(/\.000|\.\d{3}/,'')
 const summary=(e.match?t('finalMatch'):r[lang]).replace(/[\r\n,;\\]/g,' ')
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Hamood Day//Rewards//AR','BEGIN:VEVENT','UID:'+r.id+'-'+at+'@hamood-day.vercel.app','DTSTAMP:'+utc(now),'DTSTART:'+utc(at),'SUMMARY:'+summary,'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:-PT'+e.lead+'M','DESCRIPTION:'+t('startPrep'),'END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')
}
