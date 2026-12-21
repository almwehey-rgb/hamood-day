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

test('a parent edits just one paid delivery, even when the reward was removed',()=>{
 const {f,r,run,request}=setup()
 r.event=false
 request()
 const o=f.orders[0]
 run({op:'order',id:o.id,state:'requested',value:'approve'})
 const balance=f.balance
 f.config.rewards=f.config.rewards.filter(item=>item.id!==r.id)
 const event={date:'2026-12-22',minute:1050,lead:15,match:false}
 const change={op:'orderTime',id:o.id,previousDate:o.date,version:f.version,event}
 assert.throws(()=>run(change,'child'),/FORBIDDEN/)
 assert.throws(()=>run({...change,previousDate:'2026-12-24'}),/STALE_VERSION/)
 assert.throws(()=>run({...change,event:{...event,date:'2026-12-20'}}),/EXPIRED/)
 run(change)
 assert.throws(()=>run(change),/STALE_VERSION/)
 assert.equal(o.state,'scheduled')
 assert.equal(o.date,event.date)
 assert.equal(f.balance,balance)
 assert.equal(r.event,false)
 assert.ok(homePrize(f).includes('data-event-at="'+eventTime(event,zone)+'"'))
 const deliver={op:'order',id:o.id,state:o.state,value:'deliver'}
 assert.throws(()=>run(deliver,'adult',eventTime(event,zone)-1),/WINDOW/)
 run(deliver,'adult',eventTime(event,zone))
 assert.throws(()=>run({...change,version:f.version,previousDate:o.date}),/ALREADY_REVIEWED/)
 assert.equal(f.balance,balance)
})
test('individual appointments survive a catalog edit and can return to the ordinary window',()=>{
 const {f,r,run,request}=setup()
 r.event=false
 request()
 const o=f.orders[0]
 const edit=event=>run({op:'orderTime',id:o.id,previousDate:o.date,version:f.version,event})
 const event={date:'2026-12-22',minute:1000,lead:0,match:false}
 assert.throws(()=>edit(event),/ALREADY_REVIEWED/)
 run({op:'order',id:o.id,state:'requested',value:'approve'})
 edit(event)
 run({op:'rewardTime',id:r.id,event:{...event,minute:1080},version:f.version})
 assert.equal(eventFor(o.reward).minute,1000)
 edit({...event,minute:1030})
 assert.equal(eventFor(o.reward).minute,1030)
 edit(false)
 assert.equal(eventFor(o.reward),null)
 assert.equal(o.date,'2026-12-21')
 assert.equal(f.balance,15)
})

test('treasure delivery notifications show the new family time and open rewards without private text',async()=>{
 const {runInNewContext}=await import('node:vm')
 const {changedRewardTime}=await import('../lib/push.js')
 const {rewardTimes}=await import('../public/model.js')
 const {f,r,run,request}=setup()
 Object.assign(r,{ar:'المونكي مع الكنز',icon:'gift',event:false})
 request()
 const o=f.orders[0]
 run({op:'order',id:o.id,state:'requested',value:'approve'})
 const edit={op:'orderTime',id:o.id,previousDate:o.date,version:f.version,event:{date:'2026-12-22',minute:1095,lead:20,match:false}}
 const before=rewardTimes(f)
 run(edit)
 const change=changedRewardTime(before,f,now)
 assert.equal(change.treasure,true)
 assert.match(change.when,/6:15 م/)
 assert.equal(changedRewardTime(rewardTimes(f),f,now),undefined)
 const handlers={},notices=[],opened=[]
 const self={addEventListener:(e,fn)=>handlers[e]=fn,registration:{showNotification:(name,d)=>notices.push(d)},
  clients:{matchAll:async()=>[],openWindow:url=>opened.push(url)}}
 runInNewContext(readFileSync('public/sw.js','utf8'),{self})
 let done
 const waitUntil=p=>{done=p}
 handlers.push({waitUntil,data:{json:()=>({kind:'rewardTime',...change})}})
 await done
 assert.match(notices[0].body,/6:15 م/)
 assert.doesNotMatch(notices[0].body,/المونكي|الكنز/)
 assert.equal(notices[0].icon,'/monkey-treasure.png')
 handlers.notificationclick({waitUntil,notification:{...notices[0],close(){}}})
 await done
 assert.deepEqual(opened,['/?show=rewards'])
 assert.match(homePrize(f),/monkey-treasure.png/)
 assert.match(homePrize(f),/data-reward-name="المونكي مع الكنز"/)
})
