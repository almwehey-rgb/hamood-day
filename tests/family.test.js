import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,prepare,remaining,validate,defaults,childView,family,slot,local,todayTimes} from '../public/model.js'
import {demo} from '../public/demo.js'
import {stars} from '../public/lang.js'
import {childPage} from '../public/ui.js'
import {adultPage} from '../public/adult.js'

const now=Date.parse('2026-12-14T12:46:00Z')
function fixture(time=now){
 const f=family('family','child')
 const adult=(a,id=crypto.randomUUID())=>apply(f,a,'adult','a',time,id)
 const child=(a,id=crypto.randomUUID())=>apply(f,a,'child','c',time,id)
 adult({op:'publish',config:defaults(),confirm:true,version:0})
 const {current:x,date}=prepare(f,time)
 return {f,adult,child,x,date}
}
test('A03 A40 child cannot approve or see private parent fields',()=>{
 const {f,child}=fixture()
 f.notes='sensitive';f.config.goals[0].help='sensitive'
 for(const op of ['review','order','correction','publish','note','device','settings'])assert.throws(()=>child({op}),/FORBIDDEN/)
 const view=childView(f,now)
 assert.ok(!JSON.stringify(view).includes('sensitive'))
 assert.equal(view.audit,undefined)
})
test('A07 A08 A42 options are scoped and routine completion is separate',()=>{
 const {child,x,f}=fixture(now-3600000)
 child({op:'choice',key:x.key,value:'car'})
 assert.throws(()=>child({op:'choice',key:x.key,value:'unlisted'}),/FORBIDDEN/)
 child({op:'choice',key:x.key,value:'blocks'})
 child({op:'profile',profile:{...f.profile,locale:'en',balance:50}})
 child({op:'done',key:x.key})
 assert.equal(x.state,'done');assert.equal(f.balance,0);assert.equal(x.end,945)
})
test('A09 A10 A11 retry requests and concurrent review cannot earn twice',()=>{
 const {child,adult,x,f}=fixture()
 child({op:'done',key:x.key},'first');child({op:'done',key:x.key},'second')
 assert.equal(x.request,'first');assert.equal(f.balance,0)
 const r={op:'review',key:x.key,request:x.request,value:'approved'}
 assert.equal(adult(r).amount,1)
 assert.throws(()=>apply(f,r,'adult','other',now,'second'),/ALREADY_REVIEWED/)
 assert.equal(f.balance,1);assert.equal(x.by,'a')
})
test('A12 A13 A14 keep completed opportunities when replacing a day',()=>{
 const {adult,x,f,date}=fixture()
 adult({op:'review',key:x.key,direct:true,value:'approved'})
 adult({op:'exception',date,version:1,rows:defaults().school})
 assert.equal(prepare(f,now).current.state,'approved')
 assert.throws(()=>adult({op:'publish',config:defaults(),confirm:true,version:1}),/STALE_VERSION/)
 const c=defaults();c.school[1].start-=1
 assert.throws(()=>validate(c),/OVERLAP/)
})
test('Confirmed lunch time reaches the child today and on later school days',()=>{
 const time=Date.parse('2026-12-14T08:40Z')
 const {adult,f,date}=fixture(time),config=defaults()
 config.school[2].start=825
 config.school[0].start=385
 const {changes}=todayTimes(f,config,time)
 assert.deepEqual(changes,[{id:'lunch',start:825,end:870}])
 adult({op:'publish',config,version:1,confirm:true,today:{date,changes}})
 const copy=JSON.parse(JSON.stringify(f))
 assert.equal(childView(copy,time).days[date][2].start,825)
 assert.equal(copy.days[date][0].start,390)
 assert.equal(prepare(copy,time+86400000).rows[2].start,825)
 assert.equal(prepare(copy,time+86400000).rows[0].start,385)
 assert.equal(f.config.holiday.find(x=>x.id==='lunch').start,810)
})
test('Template only, exceptions and activities that have begun stay separate',()=>{
 const time=Date.parse('2026-12-14T08:40Z')
 const {adult,f,date}=fixture(time),config=defaults()
 config.school[2].start=825
 const {changes}=todayTimes(f,config,time)
 const action={op:'publish',config,version:1,confirm:true}
 assert.throws(()=>apply(f,{...action,today:{date,changes}},'adult','a',Date.parse('2026-12-14T10:31Z'),'id'),/EXPIRED/)
 assert.equal(f.version,1)
 adult(action)
 assert.equal(f.days[date][2].start,810)
 const rows=defaults().school
 rows[2].start=830
 adult({op:'exception',date,rows,version:2})
 assert.equal(f.days[date][2].start,830)
 assert.equal(todayTimes(f,defaults(),time),null)
 assert.equal(f.config.school[2].start,825)
})
test('Retiming cannot overlap a live activity or remove an earned star',()=>{
 const {adult,f,date,x}=fixture()
 adult({op:'review',key:x.key,direct:true,value:'approved'})
 const config=defaults()
 config.school[4].end=957
 config.school[5].start=957
 validate(config)
 assert.throws(()=>todayTimes(f,config,now),/OVERLAP/)
 assert.equal(f.days[date][4].state,'approved')
 assert.equal(f.balance,1)
})
test('A15 A16 A17 A18 server timer, pause and break',()=>{
 const {child,x,f}=fixture()
 child({op:'timer',key:x.key,running:false})
 assert.equal(remaining(structuredClone(x),now+10000,f.config.zone),590000)
 apply(f,{op:'timer',key:x.key,running:true},'child','c',now+10000,'pause')
 assert.equal(remaining(x,now+30000,f.config.zone),590000)
 assert.equal(remaining(x,now+900000,f.config.zone),0)
 assert.equal(x.state,'open');assert.equal(f.balance,0)
 const screen=fixture(now+3000000)
 screen.child({op:'break',date:screen.date})
 assert.equal(screen.x.end,1020)
 assert.throws(()=>screen.child({op:'timer',key:screen.x.key,running:false}))
})
test('A20 A21 old requests cannot change a different slot',()=>{
 const {f,x}=fixture()
 assert.throws(()=>apply(f,{op:'done',key:x.key},'child','c',now+3600000,'late'),/EXPIRED/)
 assert.equal(f.balance,0)
})
test('A22 A23 A24 A25 A28 transactional cost and one refund',()=>{
 const {child,adult,f}=fixture(now+7200000)
 f.balance=2
 for(const id of ['car','blocks'])child({op:'request',id,cost:2},id)
 f.config.rewards[0].cost=3
 const a={op:'order',state:'requested',value:'approve',id:'car'}
 assert.equal(adult(a).amount,-2)
 assert.equal(f.orders[0].date,'2026-12-15')
 assert.throws(()=>adult({...a,id:'blocks'}),/INSUFFICIENT_STARS/)
 const cancel={...a,state:'scheduled',value:'cancel',reason:'unavailable'}
 assert.equal(adult(cancel).amount,2)
 assert.throws(()=>adult(cancel),/ALREADY_REVIEWED/)
 prepare(f,now+86400000);assert.equal(f.balance,2)
})
test('A26 A27 help and feelings do not affect points',()=>{
 const {child,adult,f,x,date}=fixture()
 child({op:'feel',value:'sad'});child({op:'help',date})
 adult({op:'review',key:x.key,direct:true,value:'needs_help'})
 assert.equal(f.balance,0)
 child({op:'done',key:x.key});adult({op:'review',key:x.key,request:x.request,value:'approved'})
 assert.equal(f.balance,1)
 prepare(f,now+86400000);assert.equal(f.feeling,undefined)
})
test('A41 delivery and cancellation are mutually exclusive',()=>{
 for(const first of ['deliver','cancel']){
  const {child,adult,f}=fixture(Date.parse('2026-12-14T14:04:00Z'));f.balance=2
  child({op:'request',id:'car',cost:2},'red')
  adult({op:'order',id:'red',state:'requested',value:'approve'})
  const transition=value=>adult({op:'order',id:'red',state:'scheduled',value,reason:'reason'})
  transition(first);assert.throws(()=>transition(first==='deliver'?'cancel':'deliver'),/ALREADY_REVIEWED/)
  assert.equal(f.balance,first==='deliver'?0:2)
 }
})
test('A34 A43 Arabic star counts and dates',()=>{
 assert.deepEqual([1,2,3,12].map(n=>stars(n)),['نجمة','نجمتان','3 نجوم','12 نجمة'])
 assert.equal(local(now,'Asia/Kuwait').minute,946)
})
test('A38 empty states and generated screens render',()=>{
 const s=demo();s.data=family('f','c');s.data.config.rewards=[]
 for(const p of ['home','day','rewards'])assert.ok(!childPage(s,p,now).includes('undefined'))
 for(const p of ['dashboard','week','schedule','people','training'])assert.ok(!adultPage(s,p,now).includes('undefined'))
 assert.equal(slot(s.data,now),'2026-12-14')
})

test('game picker on Now and My day changes the active game without resetting time or credit',()=>{
 const time=now-3600000
 const {child,x,f}=fixture(time)
 const choose=value=>child({op:'choice',key:x.key,value})
 const view=page=>childPage({...demo(),data:childView(f,time)},page,time)
 const {start,end,elapsed}=x
 choose('ball')
 assert.match(view('home'),/بدّل لعبتك/)
 assert.match(view('day'),/data-do="choice:blocks"/)
 choose('blocks')
 assert.equal(x.choice,'blocks')
 child({op:'done',key:x.key})
 const request=x.request
 choose('art')
 assert.equal(x.choice,'art')
 assert.equal(x.state,'done')
 assert.equal(x.request,request)
 assert.equal(f.balance,0)
 assert.deepEqual([x.start,x.end,x.elapsed],[start,end,elapsed])
 assert.throws(()=>choose('unlisted'),/FORBIDDEN/)
 assert.throws(()=>apply(f,{op:'choice',key:x.key,value:'ball'},'child','c',now,'after'),/EXPIRED/)
 assert.equal(x.choice,'art')
})

test('game selection respects review locks, retries and the running timer',()=>{
 const time=now-3600000
 const {child,x}=fixture(time)
 x.goal={id:'play',ar:'لعب',en:'Play'}
 x.started=time-3000
 x.elapsed=1500
 const choose=value=>child({op:'choice',key:x.key,value})
 choose('ball')
 child({op:'done',key:x.key})
 assert.equal(x.state,'pending')
 assert.throws(()=>choose('blocks'),/FORBIDDEN/)
 x.state='approved'
 assert.throws(()=>choose('blocks'),/FORBIDDEN/)
 x.state='needs_help'
 choose('art')
 assert.equal(x.started,time-3000)
 assert.equal(x.elapsed,1500)
 assert.equal(x.choice,'art')
})
