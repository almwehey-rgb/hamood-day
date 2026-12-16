import test from 'node:test'
import assert from 'node:assert/strict'
import {family,apply,prepare,childView,checkRows,asSchedule,balancedHoliday,item} from '../public/model.js'
import {bookOfDay,scheduleFor,forecast} from '../public/family-days.js'
import {dayType,schoolBreak} from '../public/asa.js'
import {familyStories,values,variations,makeStory} from '../public/story-library.js'
const now=Date.parse('2026-12-16T07:05Z')
function setup(){
 const f=family('home','child')
 f.published=true
 const {date,rows}=prepare(f,now)
 const set=(mode,early=false,role='adult')=>apply(f,{op:'calendarMode',mode,early,date,version:f.version},role,'who',now,'id')
 return {f,date,set,rows}
}
test('family can start early today and follow the official ASA winter break and return',()=>{
 const {f,date,set,rows}=setup(),school=structuredClone(f.config.school)
 rows[0].state='done'
 set('asa',true)
 assert.equal(dayType(f,date),'holiday')
 assert.equal(prepare(childView(f,now),now).current.id,'sport')
 assert.equal(prepare(f,now).rows[0].state,'done')
 assert.equal(f.days[date].some(x=>x.id==='school'),false)
 assert.equal(dayType(f,'2026-12-20'),'holiday')
 assert.equal(dayType(f,'2026-12-31'),'holiday')
 assert.equal(dayType(f,'2027-01-01'),'holiday')
 assert.equal(dayType(f,'2027-01-03'),'school')
 assert.equal(dayType(f,'2027-01-07'),'holiday')
 assert.equal(dayType(f,'2027-03-11'),'holiday')
 assert.equal(dayType(f,'2027-03-14'),'school')
 assert.equal(schoolBreak('2027-05-16').tentative,true)
 assert.equal(dayType(f,'2027-05-16'),'school')
 assert.equal(dayType(f,'2027-12-20'),'school')
 assert.deepEqual(f.config.school,school)
 assert.match(forecast(f,date,4,false),/وقت الرياضة/)
 const future=Date.parse('2026-12-20T07:05Z')
 assert.equal(prepare(f,future).current.id,'sport')
 assert.equal(prepare(f,Date.parse('2027-01-03T07:05Z')).current.id,'school')
})
test('manual mode does not depend on school dates, only a parent can enable it, saved choices survive',()=>{
 const {f,set,date}=setup()
 assert.throws(()=>set('manual',false,'child'),/FORBIDDEN/)
 set('asa')
 assert.equal(dayType(f,date),'school')
 set('manual')
 assert.equal(dayType(f,'2027-01-03'),'holiday')
 const {current}=prepare(f,now)
 apply(f,{op:'choice',key:current.key,value:'jump'},'child','child',now,'c')
 set('regular')
 assert.equal(dayType(f,'2027-01-03'),'school')
 assert.equal(prepare(f,now).current.choice,'jump')
 checkRows(asSchedule(f.days[date]),f.config)
 set('manual')
 assert.equal(f.config.holiday.filter(r=>r.id==='sport').length,1)
})
test('the holiday routine respects custom dates, gaps, published lunch, screen and bedtime',()=>{
 const {f,date,set}=setup()
 const fixed=f.config.holiday.filter(x=>['sleep','screen','lunch'].includes(x.id))
 const special=[item('family',600,660,'sun','زيارة','Visit')]
 f.exceptions['2026-12-21']=special
 f.config.holiday.splice(3,0,...special)
 const rows=balancedHoliday(f.config)
 checkRows(rows,f.config)
 assert.equal(rows.find(x=>x.id==='sport').start,660)
 assert.deepEqual(rows.filter(r=>fixed.some(x=>x.id===r.id)),fixed)
 set('manual')
 assert.equal(scheduleFor(f,'2026-12-21').rows,special)
 assert.equal(scheduleFor(f,date).type,'holiday')
 assert.equal(f.balance,0)
})
test('the supplied stories open in order and every local story has a complete ending',()=>{
 familyStories.forEach((story,i)=>assert.equal(bookOfDay('2026-12-'+(16+i)),story))
 assert.match(familyStories[0].join(' '),/صدى الصوت/)
 assert.match(familyStories[1].join(' '),/باقي عندي موزتين/)
 assert.match(familyStories[2].at(-1),/توتة توتة/)
 for(let i=0;i<values.length*variations;i++){
  const story=makeStory(i)
  assert.ok(story.length>=8)
  assert.match(story.at(-1),/توتة توتة/)
  assert.doesNotMatch(story.join(' '),/undefined/)
 }
})
