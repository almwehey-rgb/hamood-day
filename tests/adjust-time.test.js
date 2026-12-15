import test from 'node:test'
import assert from 'node:assert/strict'
import {demo} from '../public/demo.js'
import {adjustTimePlan,apply,childView,prepare,remaining} from '../public/model.js'
import {timeChangeNotice} from '../public/today.js'

function fixture(){
 const {data:f,now}=demo()
 const {current,date,rows}=prepare(f,now)
 const action=delta=>({op:'adjustTime',version:f.version,key:current.key,end:prepare(f,now).current.end,delta})
 const save=a=>apply(f,a,'adult','parent',now,'update')
 return {f,now,rows,date,current,action,save}
}

test('quick adjustment only affects the active day and the minimum number of later slots',()=>{
 const {f,now,rows,date,current,action,save}=fixture()
 const original=structuredClone(rows),regular=structuredClone(f.config)
 const before=structuredClone(childView(f,now))
 const preview=adjustTimePlan(f,action(5),now)
 assert.deepEqual(rows,original)
 save(action(5))
 const view=childView(f,now),updated=prepare(view,now)
 assert.equal(updated.current.end,current.end+5)
 assert.equal(remaining(updated.current,now,f.config.zone),25*60000)
 assert.ok(timeChangeNotice(before,updated.current,now).includes('5'))
 assert.equal(updated.next.start,updated.current.end)
 assert.equal(updated.next.end,rows[5].end)
 assert.deepEqual(updated.rows.slice(6),original.slice(6))
 assert.equal(view.timeBase,undefined)
 assert.deepEqual(f.days[date],preview.updated)
 assert.deepEqual(f.config,regular)
 assert.equal(f.flex.bed,regular.bed)
 save(action(-5))
 assert.deepEqual(f.days[date],original)
 assert.equal(f.timeBase,undefined)
})

test('a shorter activity leaves free play and an extension can use that gap',()=>{
 const {f,now,rows,action,save}=fixture()
 save(action(-10))
 const day=prepare(f,now)
 assert.equal(day.next.start-day.current.end,10)
 save(action(5))
 assert.deepEqual(prepare(f,now).rows.slice(5),rows.slice(5))
})

test('a running duration timer gains the same minutes without losing elapsed time or progress',()=>{
 const {f,now,current,action,save}=fixture()
 Object.assign(current,{mode:'duration',duration:10,elapsed:30000,started:now-60000})
 const original=remaining(current,now,f.config.zone)
 save(action(5))
 const updated=prepare(f,now).current
 assert.equal(remaining(updated,now,f.config.zone),original+300000)
 assert.equal(updated.started,current.started)
 assert.equal(updated.elapsed,current.elapsed)
 assert.throws(()=>save(action(-14)),/timeTooShort/)
})

test('a child, a stale preview and an expired activity cannot change a timer',()=>{
 const {f,now,action,save}=fixture()
 const a=action(1)
 assert.throws(()=>apply(f,a,'child','c',now,'r'),/FORBIDDEN/)
 assert.throws(()=>apply(f,a,'adult','p',now+20*60000,'r'),/EXPIRED/)
 assert.throws(()=>save(action(-20)),/timeTooShort/)
 assert.throws(()=>save(action(210)),/flexShort/)
 assert.throws(()=>save(action(.5)),/INVALID/)
 save(a)
 assert.throws(()=>save(a),/STALE_VERSION/)
 assert.equal(f.version,1)
})
