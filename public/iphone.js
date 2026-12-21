import {btn,clock,esc} from './ui.js'
import {lang,t} from './lang.js'
import {local,hm} from './model.js'
import {phoneDecision} from './phone-rule.js'

const say=(ar,en)=>lang==='ar'?ar:en
const stepGuide=()=>`<ol class="phone-guide">
 <li>${say('انسخ الرابط الخاص إلى آيفون حمّود. افتح «الاختصارات» واضغط + وسمّ الاختصار «وقت حمّود».','Copy the private link to the child’s iPhone. In Shortcuts tap + and name it Hamood time.')}</li>
 <li>${say('أضف «عنوان URL» والصق الرابط الخاص، ثم «إحضار محتويات عنوان URL» بطريقة GET.','Add URL with the private link, then Get Contents of URL using GET.')}</li>
 <li>${say('أضف «إحضار النص من الإدخال»، ثم «إذا» واختر «النص يحتوي على» واكتب','Add Get Text from Input, then If Text contains')} <code>BLOCK</code>.</li>
 <li>${say('داخل «إذا» أضف «عنوان URL» جديد واكتب رابط الموقع العادي، ثم «فتح عناوين URL». اترك «وإلا» فاضي.','Inside If, add a new URL with the regular site address, then Open URLs. Leave Otherwise empty.')} <bdi dir="ltr">https://hamood-day.vercel.app/</bdi></li>
 <li>${say('شغّل الاختصار مرة واسمح بالاتصال بالموقع. بعدها من «الأتمتة» اضغط +، ثم «تطبيق» واختر الألعاب ويوتيوب فقط.','Run once and allow access to the site. In Automation tap +, App and choose only the games and YouTube.')}</li>
 <li>${say('اختر «عند الفتح» و«تشغيل فورًا»، ثم اختصار «وقت حمّود». لا تختار سفاري أو الاختصارات أو يوم حمّود حتى ما يصير تكرار.','Choose Is Opened, Run Immediately, then Hamood time. Exclude Safari, Shortcuts and Hamood Day to avoid a loop.')}</li>
 <li>${say('جرّب فتح لعبة مع «منع الآن»، ثم اسمح ١٥ دقيقة وافتحها مرة ثانية. إذا ما تبي فتح سفاري، استبدل إجراءَي الخطوة ٤ بإجراء «الانتقال إلى الشاشة الرئيسية».','Try opening a game while blocked, then allow 15 minutes and reopen. To avoid Safari, use Go to Home Screen instead of both actions in step 4.')}</li>
 </ol>`
const note=()=>`<small>${say('يفحص عند فتح التطبيق بوجود إنترنت. ما يقفل لعبة مفتوحة، وممكن تعطيل الأتمتة. استخدم «مدة استخدام الجهاز» من آبل للحظر وقت النوم.','Checks only on app open while online. Cannot close a running game. Automations can be disabled. Use Apple Screen Time for bedtime blocking.')}</small>`
export function phonePanel(s,now,link,expand=false){
 const f=s.data,phone=f.iphone
 if(!phone)return `<div class="phone-panel"><p>${say('خلّ اختصار آيفون حمّود يسأل الموقع كل ما يفتح لعبة أو يوتيوب. إذا ما سمحت، يرجّعه ليوم حمّود.','Have an iPhone shortcut check access each time a game or YouTube opens. If blocked, it returns to Hamood Day.')}</p>
  <p>${say('أول ما تفعّله يبدأ بالمنع. لازم تضبط الاختصار على آيفون حمّود مرة وحدة.','Starts blocked. Set up the shortcut on the child’s iPhone once.')}</p>
  ${btn('phoneSet:connect',say('إنشاء رابط خاص','Create private link'),'primary')}${note()}</div>`
 const {date,minute}=local(now,f.config.zone)
 const {allowed,temporary,scheduled,windows,custom}=phoneDecision(f,date,minute,now)
 const time=n=>'<bdi>'+esc(clock(n,s.me?.clock24))+'</bdi>'
 const rule=phone.window||{start:960,end:1020,days:[0,1,2,3,4,5,6]}
 const status=temporary?(phone.paused?say('منع مؤقت لين ','Paused until '):say('سماح مؤقت لين ','Allowed until '))+time(local(phone.until,f.config.zone).minute):custom?say('أوقات الآيفون الخاصة','Custom iPhone hours'):scheduled?say('حسب جدول اليوم','Today’s schedule'):say('منع مستمر','Always blocked')
 const seen=link?.seen?new Date(link.seen).toLocaleString(lang==='ar'?'ar-KW':'en-US',{timeZone:f.config.zone,dateStyle:'short',timeStyle:'short'}):''
 const press=(mode,label,on)=>btn('phoneSet:'+mode,label,on?'primary':'soft','aria-pressed="'+on+'"')
 const intervals=windows.map(r=>'<bdi class="phone-window" dir="ltr">'+time(r.start)+' – '+time(r.end)+'</bdi>').join(' · ')
 return `<div class="phone-panel" data-version="${esc(phone.version)}">
 <div class="phone-state ${allowed?'allowed':''}"><strong>${allowed?say('مسموح عند الفتح','Allowed on open'):say('ممنوع عند الفتح','Blocked on open')}</strong><span>${status}</span></div>
 <div class="phone-actions">${press('block',say('منع الآن','Block now'),!temporary&&!scheduled&&!custom)}${press('schedule',say('حسب الجدول','Use schedule'),!temporary&&scheduled)}</div>
 <small>${custom?say('وقت الآيفون اليوم','iPhone hours today'):say('وقت الشاشة بالجدول، يشمل السوني','Scheduled screen time including the console')} · ${intervals||say('ما فيه وقت محدّد','No time scheduled')}</small>
 <details ${custom&&!temporary?'open':''}><summary>${say('أحدّد أيام وساعات للآيفون','Choose days and hours')}</summary>
 <form data-form="phoneRule">
 <small>${say('يسمح بهالوقت في الأيام المحددة ويمنع باقي الأوقات. جدول حمّود ما يتغيّر.','Allow only in this window on selected days. The daily routine stays unchanged.')}</small>
 <div class="phone-days">${Array.from({length:7},(_,i)=>`<label><input type="checkbox" name="days" value="${i}" ${rule.days.includes(i)?'checked':''}>${new Date(Date.UTC(2026,1,1+i)).toLocaleDateString(lang,{weekday:'short',timeZone:'UTC'})}</label>`).join('')}</div>
 <div class="phone-actions"><label>${say('من','From')}<input type="time" required name="start" value="${hm(rule.start)}"></label><label>${say('إلى','To')}<input type="time" required name="end" value="${hm(rule.end)}"></label></div>
 <button class="primary">${say('فعّل الأوقات الخاصة','Use these hours')}</button></form></details>
 ${temporary?btn('phoneSet:resume',say('إلغاء المؤقّت والرجوع للوضع السابق','End override and resume'),'outline'):''}
 <strong>${say('اسمح من الحين','Allow from now')}</strong>
 <div class="phone-actions">${[15,30,60].map(n=>btn('phoneSet:temporary:'+n,n+say(' دقيقة',' min'),'soft')).join('')}</div>
 <details><summary>${say('سماح أو منع من دقيقة إلى ١٢٠ دقيقة','Allow or pause for 1–120 minutes')}</summary>
 <form data-form="phoneOverride"><div class="phone-actions"><label>${say('الوضع','Mode')}<select name="override"><option value="pause">${say('منع مؤقت','Pause')}</option><option value="temporary">${say('سماح مؤقت','Allow')}</option></select></label>
 <label>${say('دقائق','Minutes')}<input type="number" inputmode="numeric" name="minutes" min="1" max="120" required value="10"></label></div><button class="primary">${t('start')}</button></form></details>
 <small>${say('بعدها يرجع للوضع السابق. ما تنخصم نجوم.','Returns to the previous mode. No stars are deducted.')}</small>
 <div class="row spaced"><small>${seen?say('آخر طلب للرابط','Last link check')+' · '+esc(seen):say('ما وصل طلب من الرابط للحين','No checks received yet')}</small>${btn('phonePanel',t('reload'),'outline')}</div>
 <details ${expand||!seen?'open':''}><summary>${say('تفعيل الاختصار على الآيفون','Set up the iPhone shortcut')}</summary>
 <small>${say('خلّ الرابط خاص. اللي عنده يقدر يعرف بس إذا الفتح مسموح أو ممنوع.','Keep this private. Anyone with the link can check the current allow or block decision.')}</small>
 <div class="phone-actions">${btn('phoneCopy',say('نسخ الرابط الخاص','Copy private link'),'primary')}${globalThis.navigator?.share?btn('phoneShare',say('مشاركة','Share'),'outline'):''}</div>
 <div role="status" class="phone-copy"></div>
 ${stepGuide()}</details>
 ${note()}
 ${btn('phoneDisconnect',t('phoneDisconnect'),'danger')}
 </div>`
}
