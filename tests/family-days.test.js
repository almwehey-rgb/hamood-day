import test from 'node:test'
import assert from 'node:assert/strict'
import {demo} from '../public/demo.js'
import {plus,item,childView} from '../public/model.js'
import {childPage} from '../public/ui.js'
import {adultPage} from '../public/adult.js'
import {scheduleFor,forecast} from '../public/family-days.js'
import {bookOfDay as storyFor} from '../public/family-days.js'

test('ten distinct written stories rotate on the local calendar, even across New Year',()=>{
 const week=Array.from({length:10},(_,i)=>storyFor(plus('2026-12-30',i)))
 assert.equal(new Set(week.map(x=>x[1])).size,10)
 for(const [symbol,title,...pages] of week){
  assert.ok(symbol&&title)
  assert.ok(pages.length>=4)
  assert.ok(pages.every(page=>page.length>35))
 }
 assert.deepEqual(storyFor('2026-12-30'),storyFor('2027-01-09'))
})

test('the parent gets upcoming days and the same story that the child sees during bedtime prep',()=>{
 const s=demo(),now=Date.parse('2026-12-14T15:35:00Z')
 const adult=adultPage({...s,role:'adult'},'dashboard',now)
 assert.match(adult,/data-do="forecast:1"/)
 assert.match(adult,/data-do="story:2026-12-14"/)
 const child={...s,data:childView(s.data,now)}
 for(const page of ['home','day']){
  const html=childPage(child,page,now)
  assert.match(html,/data-do="story:2026-12-14"/)
  assert.doesNotMatch(html,/data-do="forecast:/)
 }
 assert.doesNotMatch(childPage(child,'home',s.now),/data-do="story:/)
})

test('upcoming days show actual, special, school and holiday schedules in order without creating days',()=>{
 const {data:f}=demo()
 f.flex={date:'2026-12-14',bed:1200}
 f.exceptions['2026-12-17']=[item('trip',725,780,'car','زيارة يدّي','Visit grandpa')]
 const original=structuredClone(f)
 assert.equal(scheduleFor(f,'2026-12-14').rows,f.days['2026-12-14'])
 assert.equal(scheduleFor(f,'2026-12-14').bed,1200)
 assert.equal(scheduleFor(f,'2026-12-15').bed,f.config.bed)
 assert.equal(scheduleFor(f,'2026-12-15').rows,f.config.school)
 assert.equal(scheduleFor(f,'2026-12-18').rows,f.config.holiday)
 assert.equal(scheduleFor(f,'2026-12-17').rows,f.exceptions['2026-12-17'])
 assert.match(forecast(f,'2026-12-14',3,true),/زيارة يدّي/)
 const second=forecast(f,'2026-12-24',7,true)
 assert.match(second,/data-date="2026-12-31"/)
 const dates=second.split('class="week-dates"')[1].split('</div>')[0]
 assert.deepEqual([...dates.matchAll(/data-do="forecast:(\d+)"/g)].map(m=>+m[1]),[7,8,9,10,11,12,13])
 assert.deepEqual(f,original)
})
