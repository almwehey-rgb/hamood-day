import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,slot,childView,plus,local,prepare} from '../public/model.js'
import {demo} from '../public/demo.js'
import {boutique} from '../public/boutique.js'
import {wardrobe,patch} from '../public/outfits.js'
import {coaching,trialStats,trialPanel} from '../public/coach.js'
import {phoneDecision} from '../public/phone-rule.js'
import {approvedRewards} from '../public/reward-spend.js'

function setup(){
 const {data:f,now}=demo()
 const {date,minute}=local(now,f.config.zone)
 const run=(a,role='adult',when=now)=>apply(f,a,role,'test',when,crypto.randomUUID())
 const ask=item=>run({op:'request',kit:true,id:item.id,cost:item.cost},'child')
 const approve=()=>run({op:'order',id:f.orders.at(-1).id,state:'requested',value:'approve'})
 return {f,run,now,date,minute,ask,approve}
}
test('nine unique pieces allow previews without spending or profile changes',()=>{
 const {f}=setup()
 assert.equal(new Set(wardrobe.map(r=>r.id)).size,9)
 const initial=structuredClone(f)
 for(const item of wardrobe){
  assert.match(patch(item.id),/<svg/)
  assert.ok(boutique(f,item.id).includes(item.ar))
 }
 assert.deepEqual(f,initial)
})
test('outfit purchase is atomic and separate from the daily reward window',()=>{
 const {f,run,now,ask,approve}=setup()
 const item=wardrobe[3],date=slot(f,now)
 ask(item)
 assert.equal(f.balance,3)
 assert.throws(()=>ask(item),/PENDING/)
 const child=()=>({role:'child',session:'test',now,data:childView(f,now)})
 const before=child()
 assert.throws(()=>run({op:'wear',id:item.id,previous:''},'child'),/FORBIDDEN/)
 const entry=approve()
 assert.equal(entry.amount,-item.cost)
 assert.equal(f.balance,1)
 assert.equal(slot(f,now),date)
 assert.equal(f.profile.outfit.hat,item.id)
 assert.equal(approvedRewards(before,child()).length,1)
 assert.throws(approve,/ALREADY_REVIEWED/)
 assert.throws(()=>ask(item),/PENDING/)
 run({op:'wear',id:item.id,previous:item.id},'child')
 assert.equal(f.profile.outfit.hat,undefined)
 run({op:'wear',id:item.id,previous:''},'child')
 assert.equal(f.balance,1)
 assert.deepEqual(f.closet,[item.id])
})
test('outfit purchases cannot bypass an approval, a saved balance or the catalog',()=>{
 const {f,ask,run,approve}=setup()
 const cap=wardrobe[3]
 assert.throws(()=>ask({...cap,cost:1}),/EXPIRED/)
 assert.throws(()=>ask({...cap,id:'unknown'}),/EXPIRED/)
 ask(cap)
 assert.throws(()=>run({op:'order',id:f.orders[0].id,state:'requested',value:'approve'},'child'),/FORBIDDEN/)
 const reward=f.config.rewards[0]
 run({op:'saveJar',previous:'',id:reward.id,cost:reward.cost,amount:2,balance:3})
 assert.throws(approve,/JAR_RESERVED/)
 run({op:'order',id:f.orders[0].id,state:'requested',value:'cancel',reason:'later'})
 assert.equal(f.balance,3)
 assert.ok(!f.closet)
 assert.throws(()=>ask(cap),/INSUFFICIENT_STARS/)
})
test('wearing slots are independent and normal profile writes cannot forge equipment',()=>{
 const {f,run,ask,approve}=setup()
 f.balance=25
 for(const i of [0,3,6]){ask(wardrobe[i]);approve()}
 const worn={shirt:'kit-pitch',hat:'kit-cap',pin:'kit-star'}
 assert.deepEqual(f.profile.outfit,worn)
 run({op:'profile',profile:{...f.profile,outfit:{shirt:'kit-hero'}}},'child')
 assert.deepEqual(f.profile.outfit,worn)
 assert.throws(()=>run({op:'wear',id:'kit-star',previous:''},'child'),/STALE_VERSION/)
})
test('14-day observations are private, dated, shared and never count gaps as missed days',()=>{
 const {f,date,run,now}=setup()
 const input=(n,value,previous=f.trial?.revision||'')=>({op:'trial',date:plus(date,n),value,previous,note:'private <hello>'})
 assert.throws(()=>run(input(0,0),'child'),/FORBIDDEN/)
 run(input(0,1))
 assert.throws(()=>run(input(0,0,'')),/STALE_VERSION/)
 run(input(0,0))
 for(const n of [1,2,7,9,13])run(input(n,n<7?1:0),'adult',now+n*86400000)
 const stats=trialStats(f,plus(date,13))
 assert.deepEqual(stats.weeks.map(w=>[w.solo,w.count]),[[1,3],[3,3]])
 assert.equal(stats.days.length,14)
 assert.ok(!JSON.stringify(childView(f,now)).includes('private'))
 const html=trialPanel(f,plus(date,13))
 assert.ok(html.includes('67')&&html.includes('&lt;hello&gt;'))
 assert.throws(()=>run(input(14,0),'adult',now+14*86400000),/EXPIRED/)
})
test('coach uses repeated observations and omits pending or future activities',()=>{
 const {f,date,minute,now}=setup()
 const row=prepare(f,now).rows.find(r=>r.goal)
 const task={...row,goal:{id:'a',ar:'اختبار',en:'example'},state:'needs_help',start:50,end:100}
 f.days={[date]:[task,{...task,state:'pending'},{...task,end:minute+5}]}
 assert.doesNotMatch(coaching(f,date,minute),/اختبار/)
 f.days[plus(date,-1)]=[task]
 assert.match(coaching(f,date,minute),/اختبار/)
})
test('custom iPhone days, pause, exact expiry and early return retain the linked shortcut',()=>{
 const {f,run,date,minute,now}=setup()
 const phone=(mode,options={},role='adult')=>run({op:'phoneControl',mode,previous:f.iphone?.version||'',...options},role)
 phone('connect')
 const id=f.iphone.id
 const rule={days:[new Date(date).getUTCDay()],start:minute,end:minute+30}
 const check=(offset=0,d=date)=>phoneDecision(f,d,minute+offset,now+offset*60000).allowed
 assert.throws(()=>phone('custom',rule,'child'),/FORBIDDEN/)
 assert.throws(()=>phone('custom',{...rule,days:[]}),/INVALID/)
 assert.throws(()=>phone('custom',{...rule,end:minute}),/INVALID/)
 phone('custom',rule)
 assert.equal(check(),true)
 assert.equal(check(30),false)
 assert.equal(check(0,plus(date,1)),false)
 phone('pause',{minutes:5})
 assert.equal(check(4),false)
 assert.equal(check(5),true)
 phone('resume')
 assert.equal(check(),true)
 phone('block')
 phone('temporary',{minutes:9})
 assert.equal(check(8),true)
 assert.equal(check(9),false)
 assert.equal(f.iphone.id,id)
 assert.equal(childView(f,now).iphone,undefined)
})
