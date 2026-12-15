import test from 'node:test'
import assert from 'node:assert/strict'
import {demo} from '../public/demo.js'
import {apply,childView} from '../public/model.js'
import {childPage} from '../public/ui.js'
import {adultPage} from '../public/adult.js'
import {approvedRewards,countdown} from '../public/reward-spend.js'

function request(){
 const s=demo(),f=s.data,now=s.now
 f.balance=8
 const snapshot=()=>({...s,data:structuredClone(childView(f,now))})
 const reward=f.config.rewards[0]
 apply(f,{op:'request',id:reward.id,cost:reward.cost},'child','child',now,'prize')
 const review=(value='approve',state='requested')=>apply(f,{op:'order',id:'prize',state,value,reason:'later'},'adult','parent',now+1000,'review')
 return {s,f,snapshot,review}
}

test('request waits for a parent, then a single full debit drives the child countdown',()=>{
 const {s,f,snapshot,review}=request()
 const pending=snapshot()
 assert.equal(f.balance,8)
 assert.match(adultPage({...s,role:'adult'},'dashboard',s.now),/order:prize:approve/)
 assert.match(childPage(pending,'rewards',s.now),/child-order/)
 const entry=review()
 assert.equal(entry.amount,-5)
 assert.equal(f.balance,3)
 assert.throws(()=>review(),/ALREADY_REVIEWED/)
 assert.equal(f.balance,3)
 const paid=snapshot()
 const receipts=approvedRewards(pending,paid)
 assert.equal(receipts.length,1)
 assert.equal(receipts[0].by,undefined)
 assert.deepEqual(countdown(receipts[0]),[8,7,6,5,4,3])
 assert.match(childPage(paid,'rewards',s.now),/−5/)
 assert.doesNotMatch(adultPage({...s,role:'adult'},'dashboard',s.now),/order:prize:approve/)
 review('delay','scheduled')
 assert.deepEqual(approvedRewards(paid,snapshot()),[])
 review('cancel','scheduled')
 assert.equal(f.balance,8)
 assert.deepEqual(approvedRewards(pending,snapshot()),[])
})

test('only newly approved rewards from the same child session animate',()=>{
 const {snapshot,review}=request()
 const pending=snapshot()
 review()
 const paid=snapshot()
 assert.deepEqual(approvedRewards(undefined,paid),[])
 assert.deepEqual(approvedRewards(paid,paid),[])
 assert.deepEqual(approvedRewards({...pending,session:'another'},paid),[])
 assert.deepEqual(approvedRewards(pending,{...paid,role:'adult'}),[])
 const otherDevice={...pending,data:{orders:[]}}
 assert.equal(approvedRewards(otherDevice,paid).length,1)
 assert.deepEqual(approvedRewards({...otherDevice,now:paid.now+2000},paid),[])
 delete paid.data.orders[0].paidBalance
 assert.deepEqual(approvedRewards(pending,paid),[])
})

test('insufficient funds leave the request pending and no countdown plays',()=>{
 const {f,snapshot,review}=request()
 const pending=snapshot()
 f.balance=4
 assert.throws(()=>review(),/INSUFFICIENT_STARS/)
 assert.equal(f.balance,4)
 assert.equal(f.orders[0].state,'requested')
 assert.deepEqual(approvedRewards(pending,snapshot()),[])
})
