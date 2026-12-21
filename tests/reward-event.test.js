import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {demo} from '../public/demo.js'
import {apply,slot,childView} from '../public/model.js'
import {eventFor,eventTime,validEvent} from '../public/reward-event.js'
import {calendarFile,countdownText,eventBanner} from '../public/match.js'
import {clips} from '../public/clips.js'
const zone='Asia/Kuwait'
const now=Date.parse('2026-12-21T12:05Z'),kickoff=Date.parse('2026-12-23T16:00Z')
const setup=()=>{
 const {data:f}=demo()
 f.balance=25
 const r=Object.assign(f.config.rewards[0],{icon:'ronaldo',cost:10,ar:'رونالدو'})
 const run=(a,role='adult',when=now)=>apply(f,a,role,'test',when,crypto.randomUUID())
 const request=()=>run({op:'request',id:r.id,cost:r.cost},'child')
 return {f,r,request,run}
}
test('final starts Wednesday at 19:00 Kuwait and calendar preparation starts at 16:00',()=>{
 const {r}=setup()
 assert.equal(eventTime(eventFor(r),zone),kickoff)
 const cal=calendarFile(r,zone,now)
 assert.match(cal,/DTSTART:20261223T160000Z/)
 assert.match(cal,/TRIGGER:-PT180M/)
 assert.match(eventBanner(r,zone,now),/النصر.*الأهلي/s)
 assert.equal(countdownText(kickoff,now),'51:55:00')
 assert.equal(countdownText(kickoff,now+1000),'51:54:59')
})
test('approval assigns an appointment outside normal hours and never spends twice',()=>{
 const {r,f,run,request}=setup()
 const normal=slot(f,now)
 request()
 const o=f.orders[0]
 run({op:'order',id:o.id,state:'requested',value:'approve'})
 assert.equal(f.balance,15)
 assert.equal(o.date,'2026-12-23')
 assert.equal(slot(f,now),normal)
 assert.throws(request,/PENDING/)
 const deliver={op:'order',id:o.id,state:'scheduled',value:'deliver'}
 assert.throws(()=>run(deliver,'adult',kickoff-1),/WINDOW/)
 run(deliver,'adult',kickoff)
 assert.equal(f.balance,15)
 assert.throws(()=>run({op:'request',id:r.id,cost:r.cost},'child',kickoff),/EXPIRED/)
})
test('timing is parent-only, versioned and updates open orders without spending',()=>{
 const {r,f,run,request}=setup()
 request()
 const action={op:'rewardTime',id:r.id,version:f.version,event:{date:'2026-12-24',minute:1200,lead:60,match:false}}
 assert.throws(()=>run(action,'child'),/FORBIDDEN/)
 run(action)
 assert.throws(()=>run(action),/STALE_VERSION/)
 assert.deepEqual(childView(f,now).orders[0].reward.event,action.event)
 assert.equal(f.balance,25)
 run({...action,version:f.version,event:false})
 assert.equal(eventFor(r),null)
 assert.equal(eventFor(f.orders[0].reward),null)
 assert.equal(validEvent({...action.event,date:'2026-02-30'}),false)
 assert.equal(validEvent({...action.event,lead:-5}),false)
})
test('direct media files exactly match the original Marin voice pack recordings',()=>{
 for(const key of ['welcome','day','rewards','help','done','break','extrasTitle']){
  const [file,start,end]=clips[key]
  assert.deepEqual(readFileSync('public/marin-'+key+'.mp3'),readFileSync('public/'+file).subarray(start,end))
 }
})
