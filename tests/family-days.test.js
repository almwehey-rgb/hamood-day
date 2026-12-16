import test from 'node:test'
import assert from 'node:assert/strict'
import {demo} from '../public/demo.js'
import {apply,prepare,plus,item,childView} from '../public/model.js'
import {childPage} from '../public/ui.js'
import {adultPage} from '../public/adult.js'
import {bedtimeBooks,tonight} from '../public/bedtime-books.js'
import {storyPicker,scheduleFor,forecast} from '../public/family-days.js'
import {bookOfDay as storyFor} from '../public/family-days.js'

test('removed books cannot return on the next calendar day',()=>{
 assert.equal(storyFor('2026-12-16'),null)
 assert.equal(storyFor('2027-01-09'),null)
 assert.equal(bedtimeBooks({}).some(b=>b.id.startsWith('classic-')),false)
})

test('the parent gets upcoming days and the same story that the child sees during bedtime prep',()=>{
 const s=demo(),now=Date.parse('2026-12-14T15:35:00Z')
 const adult=adultPage({...s,role:'adult'},'dashboard',now)
 assert.match(adult,/data-do="forecast:1"/)
 assert.match(adult,/data-do="story:2026-12-14"/)
 if(!bedtimeBooks(s.data).length){
  assert.doesNotMatch(childPage({...s,data:childView(s.data,now)},'home',now),/data-do="story:/)
  assert.match(storyPicker(s.data),/ما فيه قصص/)
 }
 s.data.aiBooks=[{id:'saved-test',story:['🌙','قصة اختبار','البداية']}]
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

test('the actual sleep preparation window exposes family stories, without billing or generation controls',()=>{
 const s=demo(),f=s.data,now=Date.parse('2026-12-14T15:35:00Z')
 const {date,current}=prepare(f,now)
 f.aiBooks=[{id:'saved-1',story:['🌙','حمّود وسباق السلاحف','صفحة أولى'],privateNote:'never shared'}]
 f.storyQuota={paused:true}
 const view=childView(f,now)
 assert.equal(view.aiBooks,undefined)
 assert.equal(view.storyQuota,undefined)
 assert.equal(view.bedtimeBooks[0].privateNote,undefined)
 assert.deepEqual(bedtimeBooks(view)[0].story,f.aiBooks[0].story)
 const choices=storyPicker(view)
 assert.match(choices,/🐢/)
 assert.match(choices,/حمّود وسباق السلاحف/)
 assert.match(choices,/hearTitle:saved-1/)
 assert.doesNotMatch(choices,/newStory|createStory|askStory/)
 assert.equal((choices.match(/class="pick-cover"/g)||[]).length,Math.min(4,bedtimeBooks(view).length))
 assert.doesNotMatch(choices,/classic-/)
 const before=Date.parse('2026-12-14T15:29:00Z')
 const after=Date.parse('2026-12-14T16:30:00Z')
 for(const time of [before,after]){
  const data=childView(f,time)
  assert.equal(data.bedtimeBooks,undefined)
  assert.doesNotMatch(childPage({...s,data},'day',time),/data-do="story:/)
 }
 const pick=(id,time=now,key=current.key)=>apply(f,{op:'pickStory',id,key},'child','test',time,'test')
 assert.throws(()=>pick('saved-1',before),/EXPIRED/)
 assert.throws(()=>pick('saved-1',after),/EXPIRED/)
 assert.throws(()=>pick('saved-1',before,prepare(f,before).current.key),/EXPIRED/)
 assert.throws(()=>pick('other-family'),/INVALID/)
 const old=[f.balance,current.state,f.version]
 pick('saved-1')
 assert.equal(tonight(f,date).story[1],f.aiBooks[0].story[1])
 assert.match(adultPage({...s,role:'adult'},'dashboard',now),/اختيار حمّود الليلة.*حمّود وسباق السلاحف/)
 assert.throws(()=>pick('classic-0'),/INVALID/)
 f.aiBooks=[]
 assert.equal(tonight(f,date),undefined)
 assert.deepEqual([f.balance,current.state,f.version],old)
 assert.equal(tonight(f,plus(date,1)),undefined)
})
test('a modified bedtime follows its schedule, not a fixed time',()=>{
 const {data:f}=demo()
 const time=Date.parse('2026-12-14T15:35:00Z')
 const {current}=prepare(f,time)
 current.start+=15
 f.aiBooks=[]
 assert.equal(childView(f,time).bedtimeBooks,undefined)
 assert.deepEqual(childView(f,time+15*60000).bedtimeBooks,[])
})

test('preview uses the same covers with isolated navigation and no saved choice action',()=>{
 const f={aiBooks:[{id:'saved-1',story:['🌙','حمّود وسباق السلاحف','مقطع']}]}
 const html=storyPicker(f,null,0,true)
 assert.match(html,/previewPick:saved-1/)
 assert.match(html,/previewTitle:saved-1/)
 assert.equal(html.includes('previewPage:1'),bedtimeBooks(f).length>4)
 assert.doesNotMatch(html,/data-do="(pickStory|storyPage|newStory|createStory)/)
 assert.doesNotMatch(storyPicker({},null,0,true),/saved-1|سباق السلاحف/)
 assert.doesNotMatch(storyPicker(f),/previewPick|previewPage/)
})
