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
 run(advance())
 assert.equal(today().current.ar,'لعب')
 const record=today().rows.find(x=>x.key===shower.key)
 assert.equal(record.state,'pending')
 assert.equal(record.historyOnly,true)
 assert.equal(f.exceptions[today().date].some(x=>x.id===shower.id),false)
 assert.ok(f.exceptions[today().date].every(x=>x.start<x.end))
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

test('saved sequences stay private, persist across days and start from the server copy',()=>{
 const {f,run,today,plan}=setup()
 const before=structuredClone(f.days)
 const save={op:'saveSequence',name:'  بعد المدرسة ',version:f.version,items:plan('تسبح 10، لعب 15').items}
 Object.assign(save.items[0],{points:3,choice:'ball',key:'old',state:'approved'})
 assert.equal(startsActivity(save),false)
 assert.throws(()=>run(save,'child'),/FORBIDDEN/)
 run(save)
 assert.deepEqual(f.days,before)
 const [preset]=f.sequencePresets
 assert.equal(preset.name,'بعد المدرسة')
 assert.equal(preset.items[0].state,undefined)
 assert.equal(childView(f,now).sequencePresets,undefined)
 assert.throws(()=>run(save),/STALE_VERSION/)
 assert.throws(()=>run({...save,version:f.version}),/sideDuplicate/)
 save.items[0].points=5
 const start={...plan('أكل',1440),presetId:preset.id}
 const tomorrow=now+86400000
 assert.equal(startsActivity(start),true)
 run(start,'adult',tomorrow)
 assert.throws(()=>run(start,'adult',tomorrow),/STALE_VERSION/)
 assert.equal(today(1440).current.goal.points,3)
 assert.equal(today(1440).current.ar,'تسبح')
 assert.equal(today(1450).current.ar,'لعب')
 assert.equal(f.balance,3)
})
test('edits and deletion never alter a running schedule',()=>{
 const {f,run,today,plan}=setup()
 const save={op:'saveSequence',name:'نشاطين',version:f.version,items:plan('أكل 20، لعب 15').items}
 run(save)
 const id=f.sequencePresets[0].id
 run({...plan(''),presetId:id})
 const old=structuredClone(today().rows)
 run({...save,id,version:f.version,items:plan('لعب 10').items,name:'تمرين'})
 assert.equal(f.sequencePresets.length,1)
 assert.equal(f.sequencePresets[0].name,'تمرين')
 const del={op:'removeSequence',id,version:f.version}
 assert.throws(()=>run(del,'child'),/FORBIDDEN/)
 run(del)
 assert.deepEqual(f.sequencePresets,[])
 assert.throws(()=>run({...plan(''),presetId:id}),/STALE_VERSION/)
 assert.deepEqual(today().rows,old)
})
test('flexible saved play uses the actual time left or the saved fallback',()=>{
 for(const playing of [true,false]){
  const {f,run,today,plan}=setup()
  const items=plan('أكل 10، لعب 15').items
  items[1].remaining=true
  run({op:'saveSequence',name:'الرجعة',version:f.version,items})
  if(playing)run({op:'choice',key:today().current.key,value:'ball'},'child')
  else run(plan('تسبح 10'))
  run({...plan(''),presetId:f.sequencePresets[0].id})
  const game=today(10).current
  assert.equal(game.end-game.start,playing?40:15)
  assert.equal(game.choice,playing?'ball':undefined)
 }
})
test('invalid sequences cannot be saved or scheduled',()=>{
 const {f,run,plan}=setup()
 const item=plan('لعب').items[0]
 for(const items of [[],Array(9).fill(item),[{...item,points:6}],[{...item,remaining:true}],[{...item,length:-1}],[{...item,icon:'bad'}]]){
  assert.throws(()=>run({op:'saveSequence',name:'جدول',items,version:f.version}))
 }
 assert.equal(f.sequencePresets?.length||0,0)
})

test('parents can advance an ordinary slot without spending stars or extending the next activity',()=>{
 const {f,run,today,advance}=setup()
 const {current,next,rows}=today()
 const after=structuredClone(rows.slice(rows.indexOf(next)+1))
 const action=advance()
 assert.throws(()=>run(action,'child'),/FORBIDDEN/)
 assert.throws(()=>run({...action,next:after[0].key}),/EXPIRED/)
 run(action)
 assert.equal(today().current.key,next.key)
 assert.equal(today().current.start,905)
 assert.equal(today().current.end,905+next.end-next.start)
 assert.equal(today().current.instant,true)
 assert.equal(today().rows.find(x=>x.key===current.key).end,905)
 assert.deepEqual(today().rows.slice(rows.indexOf(next)+1),after)
 assert.throws(()=>run(action),/STALE_VERSION/)
 assert.equal(f.balance,3)
 const gap=today(16)
 assert.equal(gap.current,undefined)
 run({op:'nextNow',version:f.version,key:'',next:gap.next.key},'adult',now+16*60000)
 assert.equal(today(16).current.key,gap.next.key)
})
test('advancing a regular timed goal stops its timer and keeps the review available',()=>{
 const {f,run,today,advance}=setup()
 const tidy=today(41).current
 assert.equal(tidy.mode,'duration')
 run({op:'timer',key:tidy.key,running:false},'child',now+41*60000)
 run({op:'done',key:tidy.key},'child',now+42*60000)
 run(advance(42),'adult',now+42*60000)
 const prior=today(42).rows.find(x=>x.key===tidy.key)
 assert.equal(prior.state,'pending')
 assert.equal(prior.started,undefined)
 assert.equal(prior.elapsed,60000)
 assert.equal(f.balance,3)
 run({op:'review',key:prior.key,value:'approved',request:prior.request},'adult',now+42*60000)
 assert.equal(f.balance,4)
})
