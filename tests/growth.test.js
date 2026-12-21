import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {apply,childView,journey,local,plus,prepare,routineStatus,spendable} from '../public/model.js'
import {demo} from '../public/demo.js'
import {habitReport} from '../public/journey.js'
import {childPage} from '../public/ui.js'

const fresh=()=>{
 const {data:f,now}=demo()
 const {date,minute}=local(now,f.config.zone)
 let n=0
 const run=(a,role='adult',when=now)=>apply(f,a,role,'hidden-parent-id',when,'id'+(++n))
 const [reward,other]=f.config.rewards
 const reserve=amount=>run({op:'saveJar',previous:f.jar?.revision||'',amount,balance:f.balance,id:reward.id,cost:reward.cost})
 const ask=r=>run({op:'request',id:r.id,cost:r.cost},'child')
 return {date,minute,f,run,reserve,ask,reward,other,now}
}
test('elapsed time never implies a successful goal, including morning substeps',()=>{
 const r={start:500,end:600,state:'open'}
 assert.equal(routineStatus(r,480),'')
 assert.equal(routineStatus(r,500),'home')
 assert.equal(routineStatus(r,600),'elapsedSlot')
 r.state='done'
 assert.equal(routineStatus(r,601),'finishedTask')
 r.steps=[{state:'approved'},{state:'pending'}]
 assert.equal(routineStatus(r,601),'awaitParent')
 r.steps[1].state='approved'
 assert.equal(routineStatus(r,601),'finishedTask')
})
test('a jar protects savings at request, approval, replay and manual deduction',()=>{
 const {run,f,ask,reserve,other}=fresh()
 ask(other)
 reserve(2)
 assert.equal(f.balance,3)
 assert.equal(spendable(f),1)
 assert.throws(()=>run({op:'order',state:'requested',id:f.orders[0].id,value:'approve'}),/JAR_RESERVED/)
 assert.throws(()=>run({op:'deduct',amount:2,balance:3,reason:'example'}),/JAR_RESERVED/)
 assert.throws(()=>ask(other),/INSUFFICIENT_STARS/)
 assert.throws(()=>run({op:'saveJar',amount:0,previous:'',balance:3}),/STALE_VERSION/)
 assert.throws(()=>run({op:'saveJar',amount:0},'child'),/FORBIDDEN/)
 reserve(0)
 f.movie={views:1,replayApproved:true}
 assert.throws(()=>reserve(2),/INSUFFICIENT_STARS/)
 assert.equal(spendable(f),3)
})
test('requested savings are spent exactly once, only after approval',()=>{
 const {ask,run,f,reserve,reward}=fresh()
 f.balance=6
 reserve(4)
 ask(reward)
 assert.equal(f.balance,6)
 const action={op:'order',state:'requested',id:f.orders[0].id,value:'approve'}
 assert.equal(run(action).amount,-5)
 assert.equal(f.balance,1)
 assert.equal(f.jar,undefined)
 assert.throws(()=>run(action),/ALREADY_REVIEWED/)
})
test('seven day family challenge uses one point per day without spending stars',()=>{
 const {date,minute,run,f,now}=fresh()
 const start={op:'challenge',previous:'',value:'start',partner:'mom',habit:'book',date}
 assert.throws(()=>run(start,'child'),/FORBIDDEN/)
 run(start)
 const mark=()=>run({op:'challenge',value:'mark',previous:f.challenge.revision,date})
 mark()
 assert.throws(mark,/EXPIRED/)
 assert.equal(f.balance,3)
 assert.equal(journey(f,date,minute).challenge.adult,1)
 assert.equal(journey(f,plus(date,7),minute).challenge.over,true)
 const goal=prepare(f,now).rows.find(x=>x.goal&&x.start<=minute)
 run({op:'review',key:goal.key,direct:true,value:'approved'})
 run({op:'guestReview',date,value:'approved'})
 run({op:'bonus',amount:5,reason:''})
 const child=childView(f,now)
 assert.equal(child.journey.wins,2)
 assert.equal(child.journey.challenge.child,1)
 assert.equal(child.journey.memories[0].goals.length,2)
 assert.ok(!JSON.stringify(child.journey).includes('hidden-parent-id'))
 assert.equal(child.journey.challenge.revision,undefined)
})
test('weekly report ignores pending requests, ongoing activities and future slots',()=>{
 const {date,f,minute}=fresh()
 const row={goal:{id:'a',ar:'نجاح',en:'success'},start:100,end:200,state:'approved'}
 f.days={[plus(date,-1)]:[row],[date]:[{...row,start:minute+1,end:minute+2,state:'open'}]}
 assert.equal(journey(f,date,minute).days.at(-1).total,0)
 for(const r of [f.days[date][0],{...row,state:'pending'},{...row,end:minute+2}]){
  f.days[date]=[r]
  assert.doesNotMatch(habitReport(f,date,minute),/نجاح/)
 }
 f.days[date]=[row]
 assert.match(habitReport(f,date,minute),/نجاح/)
})
test('each store item presents one choice and accounts for the jar',()=>{
 const {f,now,reserve,other}=fresh()
 const html=()=>childPage({data:childView(f,now),role:'child',voices:[],greetings:[]},'rewards',now)
 assert.ok(html().includes('data-do="request:'+other.id+'"'))
 assert.ok(!html().includes('data-do="target:'+other.id+'"'))
 reserve(2)
 assert.ok(!html().includes('data-do="request:'+other.id+'"'))
 assert.ok(html().includes('data-do="target:'+other.id+'"'))
})
test('PWA shell is under 2 MB with no voice packs, family media or API calls',async()=>{
 let paths,done,install
 const self={addEventListener:(k,h)=>{if(k==='install')install=h},skipWaiting(){}}
 const caches={open:async()=>({addAll:files=>{paths=files}})}
 runInNewContext(readFileSync('public/sw.js','utf8'),{self,caches})
 install({waitUntil:p=>{done=p}})
 await done
 assert.ok(paths.includes('/journey.js')&&paths.includes('/family.css'))
 assert.ok(!paths.some(p=>p.includes('/api/')||p.endsWith('.bin')))
 assert.ok(paths.reduce((n,p)=>n+statSync('public'+(p==='/'?'/index.html':p)).size,0)<2000000)
})
