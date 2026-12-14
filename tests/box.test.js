import test from 'node:test'
import assert from 'node:assert/strict'
import {demo} from '../public/demo.js'
import {badgeIcons,boxTreats,apply,prepare,medalBook,boxStatus,childView,waitingTreats} from '../public/model.js'
import {clips} from '../public/clips.js'

function setup(){
 const {data:f,now}=demo(),{rows,date}=prepare(f,now)
 for(const x of rows.slice(0,3)){x.state='approved';x.goal={id:'test'}}
 const plan={op:'boxPlan',today:0,tomorrow:7,date,giftToday:'treasure',giftTomorrow:'tent',goal:3,revision:0}
 const adult=a=>apply(f,a,'adult','parent',now,'12345678')
 const open=()=>apply(f,{op:'surprise',date},'child','child',now,'00000007')
 return {f,rows,date,now,plan,adult,open}
}
test('Plans stay secret, a gift is issued once and redeemed by a parent without spending stars',()=>{
 const {f,now,date,plan,adult,open}=setup()
 const balance=f.balance
 adult(plan)
 let view=childView(f,now)
 assert.ok(!view.boxPlans&&!view.treatPlans)
 assert.deepEqual(view.waitingTreats,[])
 assert.throws(()=>adult(plan),/STALE_VERSION/)
 open();open()
 assert.equal(f.profile.medals.counts[0],1)
 adult({...plan,today:5,giftToday:'penalty',goal:5,revision:1})
 open()
 view=childView(f,now)
 assert.equal(boxStatus(view,view.days[date]).pick,0)
 assert.deepEqual(view.waitingTreats,[{day:date,activity:'treasure'}])
 const give={op:'deliverTreat',date,activity:'treasure'}
 assert.throws(()=>apply(f,give,'child','child',now,'1'),/FORBIDDEN/)
 adult(give);open()
 assert.deepEqual(waitingTreats(f),[])
 assert.throws(()=>adult(give),/ALREADY_REVIEWED/)
 assert.equal(f.balance,balance)
 const tomorrow=now+86400000,day=prepare(f,tomorrow)
 day.rows.slice(0,5).forEach(x=>{x.state='approved';x.goal={id:'test'}})
 apply(f,{op:'surprise',date:day.date},'child','child',tomorrow,'00000001')
 assert.equal(day.rows[0].badge,7)
 assert.equal(day.rows[0].boxTreat,'tent')
})
test('No repeats until every medal is collected, no accidental gifts, no loss on profile edit or schedule cleanup',()=>{
 const {f,now}=setup()
 for(let i=0;i<8;i++){
  const time=now+i*86400000,{rows,date}=prepare(f,time)
  rows.slice(0,3).forEach(x=>{x.state='approved';x.goal={id:'test'}})
  apply(f,{op:'surprise',date},'child','child',time,'00000001')
  assert.equal(medalBook(f).counts.filter(Boolean).length,i+1)
 }
 const later=now+120*86400000
 prepare(f,later)
 apply(f,{op:'profile',profile:{...f.profile,medals:{counts:[99]}}},'child','child',later,'1')
 assert.deepEqual(medalBook(f).counts,badgeIcons.map(()=>1))
 assert.deepEqual(waitingTreats(f),[])
})
test('Parents alone choose safe plans and pending steps do not open the chest',()=>{
 const {f,now,plan,adult,rows,open}=setup()
 assert.throws(()=>apply(f,plan,'child','child',now,'1'),/FORBIDDEN/)
 for(const change of [{goal:0},{goal:6},{today:11},{giftToday:'anything'}])assert.throws(()=>adult({...plan,...change}),/INVALID/)
 rows[1].state='pending';rows[2].state='pending'
 adult({...plan,goal:2})
 assert.equal(boxStatus(f,rows).left,1)
 assert.throws(open,/FORBIDDEN/)
 rows[1].state='approved';open()
 assert.equal(boxStatus(f,rows).opened,true)
})
test('Legacy badges migrate without double counting and each gift and medal has a recording',()=>{
 const {f,rows,now}=setup()
 rows[0].badge=2
 prepare(f,now);prepare(f,now)
 assert.equal(medalBook(f).counts[2],1)
 for(const k of [...boxTreats,...badgeIcons.map((_,i)=>'box'+i),'boxReady','boxHidden','boxBook','boxWait','boxWin','boxFull',...[1,2,3,4,5].map(n=>'boxLeft'+n)])assert.ok(clips[k],k)
})
