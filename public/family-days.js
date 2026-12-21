import {calendarSource,dayType,earlyWinter,inRange,schoolBreak,schoolBreaks} from './asa.js'
import {dayTiming,plus,balancedHoliday} from './model.js'
import {btn,esc,title,clock,art} from './ui.js'
import {lang,t} from './lang.js'
import {icon} from './icons.js'
import {bedtimeBooks,shelf,storyCover,tonight} from './bedtime-books.js'
import {bedtimeRow} from './stories.js'
import {panelMarkup} from './story-art.js'
import {lessonOptions,lessonGroups,genres,mountSeries,seriesId,linearSeriesId} from './series.js'
import {values,variations,makeStory} from './story-library.js'
import {adventures,mountAdventure} from './salem.js'
import {referenceBooks} from './reference-stories.js'

export const bookOfDay=date=>!shelf.length?null:shelf[((Date.parse(date)-Date.parse('2026-12-16'))/86400000%shelf.length+shelf.length)%shelf.length]
const bookLinks=()=>`<div class="story-links">${btn('storyShelf','📚 '+t('storyShelf'),'soft')}${btn('newStory','✨ '+t('newStory'),'soft')}${btn('previewPage:0','👀 '+t('previewStory'),'soft preview-story')}</div>`
const referenceLinks=()=>referenceBooks.map(({id,story})=>btn('book:'+id,esc(story[0])+' '+esc(story[1]),'soft')).join('')
const adventureCover=book=>book.textOnly?`<span class="tale-icon" aria-hidden="true">${esc(book.story[0])}</span>`:`<span class="tale-cover${book.sports?' sports':''}" data-art="${book.scenes.start.art}" aria-hidden="true"></span>`
export function showLibrary(pop,recent,aiBooks=[]){
 const family=aiBooks.map(({id,story})=>btn('aiBook:'+id,(panelMarkup(id,story[2]?.art,'cover')||esc(storyCover(story)))+' '+esc(story[1]),'soft')).join('')
 const books=adventures.map(book=>btn('book:'+book.id,adventureCover(book)+esc(book.story[1]),'soft')).join('')+
  shelf.map(([symbol,name],i)=>btn('book:'+i,symbol+' '+name,'outline')).join('')
 const saved=recent.map(n=>btn('createdBook:'+n,makeStory(n).slice(0,2).join(' '),'soft')).join('')
 pop('storyShelf',`<div class="book-shelf">${btn('newStory','✨ '+t('newStory'),'primary')}${family?'<small>'+t('storyFamily')+'</small>'+family:''}${saved?'<small>'+t('savedStories')+'</small>'+saved:''}<small>${t('referenceStories')}</small>${referenceLinks()}${books?'<small>'+t('curatedStories')+'</small>'+books:''}${!family&&!saved&&!books?'<p>'+t('emptyBooks')+'</p>':''}</div>`)
}
export function storyMaker(pop,ai=false){
 if(ai)return storyConfirmation(pop)
 pop('newStory',`<h3>${t('referenceStories')}</h3><div class="book-shelf">${referenceLinks()}</div><h3>${t('curatedStories')}</h3><div class="book-shelf">${adventures.map(book=>btn('book:'+book.id,adventureCover(book)+esc(book.story[1]),'soft')).join('')}</div><p>${t('pickValue')}</p><div class="story-values">${values.map((value,i)=>btn('makeStory:'+i,['🔔','🤝','🎩','🌱','🍰','🐦'][i]+' '+value,'soft')).join('')}</div><small>${t('localStories')}</small>`)
}
function storyConfirmation(pop){
 pop('newStory',`<form data-form="createStory" data-editorial="2" class="story-confirm" data-rid="${crypto.randomUUID()}">
  <strong>📚 حمّود وربعه · ${t('storyHybrid')}</strong>
  <label>${t('storyFormatPick')}<select name="format"><option value="linear">${t('storyLinear')}</option><option value="interactive">${t('storyInteractive')}</option></select></label>
  <label>${t('storyGenre')}<select name="genre">${genres.map(g=>`<option value="${g.id}">${esc(g[lang])}</option>`).join('')}</select></label>
  <label>${t('storyTopic')}<input name="topic" autocomplete="off" maxlength="140" dir="auto" placeholder="${t('storyTopicExample')}"></label>
  <label>${t('storyLesson')}<select name="lesson">${lessonGroups.map(([id,ar,en])=>`<optgroup label="${esc(lang==='ar'?ar:en)}">${lessonOptions.map(([ar,en,group],i)=>group===id?`<option value="${i}">${esc(lang==='ar'?ar:en)}</option>`:'').join('')}</optgroup>`).join('')}</select></label>
  <details><summary>${t('storyCustomValue')}</summary><label>${t('storyCustomLabel')}<input name="customLesson" autocomplete="off" maxlength="80" dir="auto" placeholder="${t('storyCustomExample')}"></label><small>${t('storyCustomHint')}</small></details>
  <label>${t('storyModelTier')}<select name="modelTier"><option value="standard">${t('storyModelStandard')}</option><option value="quality">${t('storyModelQuality')}</option></select></label>
  <small>${t('storyOpenAI')}</small>
  <small>${t('storyPrivacy')}</small>
  <div class="pad"><small>${t('storyBilling')}</small>
  <a href="https://platform.openai.com/settings/organization/billing/overview" target="_blank" rel="noreferrer">${t('storyCheck')}</a></div>
  <small data-linear-art>${t('storyLinearArt')}</small>
  <div data-interactive-art hidden><label class="checkline"><input type="checkbox" name="illustrate" disabled>${t('artInclude')}</label><small>${t('artPrivacy')}</small></div>
  <label class="checkline"><input type="checkbox" required name="grantOnly">${t('storyEditorialConsent')}</label>
  <button type="submit" class="primary">${t('storyGo')}</button>
  <div role="status"></div>
  ${btn('localStory',t('localOnly'),'outline')}
 </form>`)
 const form=document.querySelector('dialog [data-form="createStory"]')
 const syncFormat=()=>{
  const interactive=form.elements.format.value==='interactive'
  form.querySelector('[data-linear-art]').hidden=interactive
  form.querySelector('[data-interactive-art]').hidden=!interactive
  form.elements.illustrate.disabled=!interactive
  if(!interactive)form.elements.illustrate.checked=false
 }
 form.elements.format.onchange=syncFormat
 syncFormat()
}

export function familyLinks(date,f){
 const pick=f&&tonight(f,date)
 const book=pick?.story||bookOfDay(date),symbol=book?storyCover(book):'📚',name=book?.[1]||t('storyShelf')
 return `<div class="family-days">
  ${btn('forecast:1',icon('calendar',24)+t('forecast'),'soft')}
  ${btn('story:'+date,`<span aria-hidden="true">${symbol}</span><span>${t(pick?'hisStory':'bedStory')}<small lang="ar" dir="rtl">${esc(name)}</small></span>`,'night-link')}
 </div>`
}

// A preview must never create future occurrences or overwrite a date exception.
export function scheduleFor(f,date){
 const type=f.exceptions[date]?'exception':dayType(f,date)
 const rows=f.days[date]??f.exceptions[date]??f.config[type]
 return {type,rows,bed:dayTiming(f,date).bed}
}

export function forecast(f,today,offset,h24){
 const date=plus(today,offset),first=offset-offset%7
 const {type,rows,bed}=scheduleFor(f,date)
 const event=schoolBreak(date,f.earlyWinter)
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
  ${event?`<div class="asa-note">${event===earlyWinter?'🌴':'ASA'} · ${event[lang]}${event.tentative?' · '+t('asaTentative'):''}</div>`:''}
  ${rows.map(line).join('')||`<p>${t('emptyDay')}</p>`}
  <div class="today-row">${art('moon')}<b>${t('flexSleep')}</b><bdi>${clock(bed,h24)}</bdi></div>
 </section>`
}

export function storyPicker(f,selected,page=0,preview=false){
 const pick=preview?'previewPick:':'pickStory:',turn=preview?'previewPage:':'storyPage:'
 const books=bedtimeBooks(f),pages=Math.ceil(books.length/4)
 if(!pages)return '<div class="empty-books">'+t('emptyBooks')+'</div>'
 page=Math.max(0,Math.min(pages-1,page))
 const tiles=books.slice(page*4,page*4+4).map(({id,story})=>{
  const name=esc(story[1]),adventure=adventures.find(book=>book.id===id)
  const cover=adventure?adventureCover(adventure):panelMarkup(id,story[2]?.art,'cover')||`<span aria-hidden="true">${esc(storyCover(story))}</span>`
  return `<div class="story-tile${selected===id?' chosen':''}">
   ${btn(pick+id,`${cover}<b lang="ar" dir="rtl">${name}</b>`,'pick-cover','aria-pressed="'+(selected===id)+'"')}
   ${btn((preview?'previewTitle:':'hearTitle:')+id,icon('sound',20),'listen-cover','aria-label="'+t('hearTitle')+' '+name+'"')}
  </div>`
 }).join('')
 return `<section class="story-picker">
  <p>${t('readTogether')}</p><div class="cover-grid">${tiles}</div>
  ${pages>1?`<div class="turn-covers">${btn(turn+Math.max(0,page-1),t('storyBack'),'soft',page?'':'disabled')}
   <bdi dir="ltr">${page+1} / ${pages}</bdi>
   ${btn(turn+((page+1)%pages),t('moreStories'),'primary')}</div>`:''}
 </section>`
}
export function openBook(pop,date,back,pick,child=false,preview=false,id){
 const links=child||preview?`<div class="story-links child-book-links">${btn(preview?'previewPage:0':'storyPage:0','📚 '+t('switchStory'),'soft')}</div>`:bookLinks()
 const adventure=adventures.find(book=>book.id===pick||book.story===pick)
 if(adventure){
  pop('bedStory','<article class="salem-book" lang="ar" dir="rtl"></article>'+links)
  mountAdventure(document.querySelector('dialog .salem-book'),adventure)
  return
 }
 const reference=referenceBooks.find(book=>book.id===pick)
 const selected=reference?.story??(pick==null?bookOfDay(date):typeof pick==='number'?shelf[pick]:pick)
 if(!selected)return pop('storyShelf','<p>'+t('emptyBooks')+'</p>')
 if(selected[2]?.kind===seriesId){
  pop('bedStory','<article class="night-book series-reader" dir="rtl" lang="ar"></article>'+links)
  const finish=document.createElement('button')
  finish.type='button';finish.className='primary'
  finish.dataset.do=preview?'previewPage:0':'closeModal'
  finish.textContent=t('storyEnd')
  const host=document.querySelector('dialog .series-reader')
  mountSeries(host,selected[2].plan,finish,id,selected[2].art??={})
  return host
 }
 const [symbol,name,...rawPages]=selected
 const plan=selected[2]?.kind===linearSeriesId?selected[2].plan:null
 const pages=plan?Array.from({length:6},(_,i)=>plan['page'+(i+1)]):rawPages
 if(plan?.question)pages[5]+='\n\n'+plan.question
 let index=0
 const done=preview?'previewPage:0':back==null?'closeModal':'forecast:'+back
 pop('bedStory',`<article class="night-book">
  <div class="story-sky" aria-hidden="true"><span>✧</span><i>✦</i><b>${esc(storyCover([symbol,name]))}</b><i>✧</i><span>✦</span></div>
  <h3 lang="ar" dir="rtl">${esc(name)}</h3>
  ${links}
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
  const links=find('.story-links')
  if(index===pages.length-1)find('.book-turn').after(links)
  else find('h3').after(links)
  links.hidden=index!==0&&index!==pages.length-1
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

const modes={regular:'modeRegular',manual:'modeManual',asa:'modeAsa'}
export function modeButton(f,date){
 const type=scheduleFor(f,date).type
 return btn('calendarMode',`<span>🌴 ${t('calendarMode')}</span><b>${t(modes[f.calendarMode||'regular'])}</b>${icon('edit',18)}`,'mode-link','aria-haspopup="dialog"')+
  `<small class="mode-status">${t('today')} · ${t(type)}</small>`
}

export function openModes(f,date,pop,h24){
 const mode=f.calendarMode||'regular'
 const plan=f.holidayPrepared?f.config.holiday:balancedHoliday(f.config)
 const early=inRange(date,earlyWinter)
 const labels=Object.entries(modes).map(([key,value])=>`<label><input type="radio" name="mode" value="${key}" ${key===mode?'checked':''} required>${t(value)}</label>`).join('')
 const dates=schoolBreaks.filter(r=>r.end>=date).map(r=>`<div><span>${r[lang]}</span><bdi dir="ltr">${r.start}${r.start===r.end?'':' – '+r.end}</bdi></div>`).join('')
 const sport=plan.find(r=>r.id==='sport')
 pop('calendarMode',`<form data-form="calendarMode" class="calendar-settings flex-form">
  <div class="mode-list">${labels}</div>
  <div class="asa-settings">
   ${early?`<label><input type="checkbox" name="early" ${mode!=='asa'||f.earlyWinter?'checked':''}>${t('earlyWinter')}</label>`:''}
   <a href="${calendarSource}" target="_blank" rel="noopener noreferrer">${t('asaInfo')} ↗</a>
   <small>${t('asaNote')}</small>${dates}</div>
  <small>${t(f.exceptions[date]?'modeCustom':'modeHint')}</small>
  ${sport?`<strong>⚽ ${title(sport)} · <bdi dir="ltr">${clock(sport.start,h24)} – ${clock(sport.end,h24)}</bdi></strong>`:plan.some(r=>/رياض|تمارين/.test(r.ar))?'':'<small>'+t('noSportGap')+'</small>'}
  <details class="flex-preview"><summary>${t('modePlan')}</summary>
   ${plan.map(x=>`<div><span>${art(x.icon)}${title(x)}</span><bdi dir="ltr">${clock(x.start,h24)} – ${clock(x.end,h24)}</bdi></div>`).join('')}</details>
  ${!f.holidayPrepared?'<small>'+t('modeKeep')+'</small>':''}
  <div class="flex-save">${btn('closeModal',t('cancel'),'soft')}<button class="primary" type="submit">${t('save')}</button></div>
 </form>`)
 const form=document.querySelector('.calendar-settings')
 form.dataset.rid=crypto.randomUUID()
 form.modeAction=()=>({op:'calendarMode',version:f.version,date,mode:form.elements.mode.value,early:!!form.elements.early?.checked})
 form.onchange=()=>{form.querySelector('.asa-settings').hidden=form.elements.mode.value!=='asa'}
 form.onchange()
}

