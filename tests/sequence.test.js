import test from 'node:test'
import assert from 'node:assert/strict'
import {demo} from '../public/demo.js'
import {apply,prepare,childView,movable,nowPlan,dayTiming} from '../public/model.js'
import {parseSequence} from '../public/sequence.js'
import {startsActivity} from '../lib/push.js'
import {childPage} from '../public/ui.js'
const now=Date.parse('2026-12-21T12:05Z')
function setup(){
 const {data:f}=demo()
 f.days={};f.exceptions={};f.calendarMode='manual'
 const run=(action,role='adult',stamp=now)=>apply(f,action,role,'test',stamp,crypto.randomUUID())
 const today=(add=0)=>prepare(f,now+add*60000)
 const plan=(text,add=0)=>{
  const {date,rows,current}=today(add)
  return {op:'sequence',version:f.version,date,current:current?.key||'',keys:rows.map(r=>r.key),
   choice:current?.choice||'',cut:!!current&&!movable(current),items:parseSequence(text,f)}
 }
 const advance=(add=0)=>{
  const {current,next}=today(add)
  return {op:'nextNow',version:f.version,key:current.key,next:next.key}
 }
 today()
 return {f,run,today,plan,advance}
}
test('Now displays stadium, teams, countdown and reward state in the same button',()=>{
 const {f}=setup()
 f.config.rewards[0].icon='ronaldo'
 const page=childPage({role:'child',data:childView(f,now)},'home',now)
 const card=page.split('class="side prize"')[1].split('</button>')[0]
 for(const part of ['stadium','النصر','الأهلي','51:55:00','match-status','/ronaldo.jpg'])assert.ok(card.includes(part),part)
})
test('multiple activities run once in order with separate play choices and untouched templates',()=>{
 const {f,run,today,plan}=setup()
 const template=structuredClone(f.config),bed=dayTiming(f,today().date).bed
 const action=plan('لعب ٢٠، أكل ١٥، لعب ٣٠')
 assert.equal(startsActivity(action),true)
 assert.throws(()=>run(action,'child'),/FORBIDDEN/)
 run(action)
 const batch=today().rows.filter(x=>x.sequence)
 assert.deepEqual(batch.map(x=>[x.ar,x.start,x.end]),[['لعب',905,925],['أكل',925,940],['لعب',940,970]])
 assert.equal(new Set(batch.map(x=>x.key)).size,3)
 run({op:'choice',key:batch[0].key,value:'ball'},'child')
 assert.equal(today(20).current.ar,'أكل')
 assert.ok(today(35).current.options.includes('ball'))
 assert.equal(today(35).current.choice,undefined)
 assert.equal(today().rows.at(-1).end,bed)
 assert.deepEqual(f.config,template)
 assert.equal(Object.keys(f.exceptions).length,1)
 assert.equal(f.balance,3)
})
test('pause preserves the game and actual time remaining even if the parent takes a minute',()=>{
 const {run,today,plan}=setup()
 run({op:'choice',key:today().current.key,value:'blocks'},'child')
 const action=plan('أكل ١٥ ثم لعب')
 action.items[1].remaining=true
 run(action,'adult',now+60000)
 const resumed=today(16).current
 assert.equal(resumed.end-resumed.start,39)
 assert.equal(resumed.choice,'blocks')
 assert.equal(today(15).current.ar,'أكل')
})
test('skip starts the next activity immediately, leaves pending reviews intact and never awards stars',()=>{
 const {f,run,today,plan,advance}=setup()
 const action=plan('لعب 10\nتسبح 20\nلعب 15')
 action.items[1].points=3
 run(action)
 const skip=advance()
 assert.equal(startsActivity(skip),true)
 assert.throws(()=>run(skip,'child'),/FORBIDDEN/)
 run(skip)
 assert.throws(()=>run(skip),/STALE_VERSION/)
 const shower=today().current
 assert.equal(shower.ar,'تسبح')
 run({op:'done',key:shower.key},'child')
 assert.throws(()=>run(advance()),/nowWait/)
 run(advance(1),'adult',now+60000)
 assert.equal(today(1).current.ar,'لعب')
 assert.equal(f.balance,3)
 const entry=run({op:'review',key:shower.key,request:shower.request,value:'approved'},'adult',now+60000)
 assert.equal(entry.amount,3)
 assert.match(entry.source,/^\d{4}-\d\d-\d\d_once-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
 assert.equal(f.balance,6)
})
test('typed activities respect limits, parent versions, game selections and bedtime',()=>{
 const {f,run,today,plan}=setup()
 const action=plan('لعب واكل ولعب')
 assert.equal(action.items.length,3)
 const old=structuredClone(f.days)
 for(const text of ['','لعب 0','لعب 900','أكل،'.repeat(9)])assert.throws(()=>nowPlan(f,plan(text),now))
 assert.deepEqual(f.days,old)
 run({op:'choice',key:today().current.key,value:'car'},'child')
 assert.throws(()=>run(action),/STALE_VERSION/)
 assert.throws(()=>run({...plan('تسبح'),version:-1}),/STALE_VERSION/)
})
