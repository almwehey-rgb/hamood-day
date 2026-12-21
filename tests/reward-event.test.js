import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {childPage} from '../public/ui.js'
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

const homePrize=(f,when=now)=>{
 const page=childPage({role:'child',data:childView(f,when),voices:[],greetings:[]},'home',when)
 return page.split('class="side prize"')[1].split('</button>')[0]
}
test('Now shows kickoff, not preparation, before and after requesting and approving',()=>{
 const {f,run,request}=setup()
 f.profile.target=f.config.rewards[1].id
 const card=homePrize(f)
 assert.match(card,/رونالدو/)
 assert.ok(card.includes('data-event-at="'+kickoff+'"'))
 assert.match(card,/51:55:00/)
 assert.match(homePrize(f,now+1000),/51:54:59/)
 request()
 assert.match(homePrize(f),/بانتظار الأهل/)
 run({op:'order',id:f.orders[0].id,state:'requested',value:'approve'})
 assert.match(homePrize(f),/51:55:00/)
 assert.match(homePrize(f,kickoff),/حان الموعد/)
 run({op:'order',id:f.orders[0].id,state:'scheduled',value:'deliver'},'adult',kickoff)
 assert.doesNotMatch(homePrize(f,kickoff),/data-event-at/)
})
test('Now follows the ordinary reward window when no special event is active',()=>{
 const {f,r}=setup()
 r.event=false
 const when=eventTime({date:slot(f,now),minute:f.config.from},zone)
 assert.ok(homePrize(f).includes('data-event-at="'+when+'"'))
 f.config.rewards.forEach(r=>r.active=false)
 assert.doesNotMatch(homePrize(f),/data-event-at/)
})

test('an earlier unrequested prize beats a later approved match, then rolls over',()=>{
 const {f,request,run}=setup()
 request()
 run({op:'order',id:f.orders[0].id,state:'requested',value:'approve'})
 const earlier=f.config.rewards[1]
 run({op:'rewardTime',id:earlier.id,version:f.version,event:{date:'2026-12-21',minute:960,lead:20,match:false}})
 const card=homePrize(f)
 assert.ok(card.includes(earlier.ar))
 assert.match(card,/00:55:00/)
 assert.doesNotMatch(card,/النصر/)
 assert.match(homePrize(f,now+55*60000),/حان الموعد/)
 assert.match(homePrize(f,now+56*60000),/النصر/)
 assert.equal(f.balance,15)
})
test('a previous timed order cannot mask a closer upcoming reward',()=>{
 const {f,request}=setup()
 request()
 const other=f.config.rewards[1]
 other.event={date:'2026-12-23',minute:1200,lead:60,match:false}
 const card=homePrize(f,kickoff+60000)
 assert.ok(card.includes(other.ar))
 assert.match(card,/00:59:00/)
})
