import {dayTiming,plus} from './model.js'
import {btn,title,clock,art} from './ui.js'
import {lang,t} from './lang.js'
import {icon} from './icons.js'
import {storyFor,bedtimeRow} from './stories.js'

export function familyLinks(date){
 const [symbol,name]=storyFor(date)
 return `<div class="family-days">
  ${btn('forecast:1',icon('calendar',24)+t('forecast'),'soft')}
  ${btn('story:'+date,`<span aria-hidden="true">${symbol}</span><span>${t('bedStory')}<small lang="ar" dir="rtl">${name}</small></span>`,'night-link')}
 </div>`
}

// A preview must never create future occurrences or overwrite a date exception.
export function scheduleFor(f,date){
 const weekday=new Date(date).getUTCDay()
 const type=f.exceptions[date]?'exception':f.config.week.includes(weekday)?'school':'holiday'
 const rows=f.days[date]??f.exceptions[date]??f.config[type]
 return {type,rows,bed:dayTiming(f,date).bed}
}

export function forecast(f,today,offset,h24){
 const date=plus(today,offset),first=offset-offset%7
 const {type,rows,bed}=scheduleFor(f,date)
 const fmt=(d,opt)=>new Intl.DateTimeFormat(lang==='ar'?'ar-KW-u-nu-latn':'en-US',{...opt,timeZone:'UTC'}).format(new Date(d))
 const full=d=>fmt(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'})
 const select=(n,label,extra='')=>btn('forecast:'+n,label,'',extra)
 const days=Array.from({length:7},(_,i)=>{
  const n=first+i,d=plus(today,n)
  const label=n===0?t('today'):n===1?t('tomorrow'):fmt(d,{weekday:'long'})
  const stamp=lang==='ar'?Number(d.slice(8))+'/'+Number(d.slice(5,7)):fmt(d,{day:'numeric',month:'numeric'})
  return select(n,`<span>${label}</span><bdi dir="ltr">${stamp}</bdi>`,
   `aria-label="${full(d)}" aria-pressed="${n===offset}"`)
 }).join('')
 const line=x=>`<div class="today-row">${art(x.icon)}<div><b>${title(x)}</b>
  <div><bdi dir="ltr"><bdi>${clock(x.start,h24)}</bdi> – <bdi>${clock(x.end,h24)}</bdi></bdi></div></div>
  ${bedtimeRow(x)?btn('story:'+date+':'+offset,'📖 '+t('bedStory'),'night-link'):''}</div>`
 return `<section class="forecast" data-date="${date}">
  <div class="week-jump">${select(Math.max(0,first-7),t('weekBefore'),first?'':'disabled')}${select(0,t('today'))}${select(first+7,t('weekAfter'))}</div>
  <div class="week-dates">${days}</div>
  <div class="day-caption"><strong>${full(date)}</strong><small>${t(type)}</small></div>
  ${rows.map(line).join('')||`<p>${t('emptyDay')}</p>`}
  <div class="today-row">${art('moon')}<b>${t('flexSleep')}</b><bdi>${clock(bed,h24)}</bdi></div>
 </section>`
}

export function openBook(pop,date,back){
 const [symbol,name,...pages]=storyFor(date)
 let index=0
 const done=back==null?'closeModal':'forecast:'+back
 pop('bedStory',`<article class="night-book">
  <div class="story-sky" aria-hidden="true"><span>✧</span><i>✦</i><b>${symbol}</b><i>✧</i><span>✦</span></div>
  <h3 lang="ar" dir="rtl">${name}</h3>
  <div class="passage" lang="ar" dir="rtl" aria-live="polite"></div>
  <div class="book-turn">
   <button type="button" class="soft" data-turn="-1">${t('storyBack')}</button>
   <bdi dir="ltr"></bdi>
   <button type="button" class="primary" data-turn="1">${t('storyNext')}</button>
   ${btn(done,t(back==null?'storyEnd':'backToDay'),'primary book-finish')}
  </div>
 </article>`)
 const book=document.querySelector('dialog .night-book')
 const find=selector=>book.querySelector(selector)
 function show(){
  find('.passage').textContent=pages[index]
  find('.book-turn bdi').textContent=(index+1)+' / '+pages.length
  find('[data-turn="-1"]').disabled=index===0
  find('[data-turn="1"]').hidden=index===pages.length-1
  find('.book-finish').hidden=index!==pages.length-1
 }
 book.onclick=e=>{
  const turn=e.target.closest('[data-turn]')
  if(!turn)return
  index+=Number(turn.dataset.turn)
  show()
  book.closest('dialog').scrollTop=0
 }
 show()
}
