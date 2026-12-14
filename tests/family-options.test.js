import test from 'node:test'
import assert from 'node:assert/strict'
import {family,apply,prepare,defaults,moods,bonusIcons,consoleCue,remaining} from '../public/model.js'
import {emotion,art,childPage} from '../public/ui.js'
import {t} from '../public/lang.js'

test('Daily PS5 time is free. Reporting handoff after the timer only requests one review',()=>{
 const now=Date.parse('2026-12-14T13:30Z'),end=now+1800000
 const f=family('Test','Test'),config=defaults()
 for(const rows of [config.school,config.holiday])rows.find(x=>x.id==='screen').icon='ps5'
 apply(f,{op:'publish',version:0,config,confirm:true},'adult','parent',now,'setup')
 const {current:x,rows}=prepare(f,now)
 assert.equal(remaining(x,now,config.zone),1800000)
 assert.equal(consoleCue(rows,1014),null)
 assert.equal(consoleCue(rows,1015).ended,false)
 assert.equal(consoleCue(rows,1020).ended,true)
 assert.equal(consoleCue(rows,1025),null)
 assert.match(childPage({data:f},'home',end),/data-do="handoff:/)
 assert.throws(()=>apply(f,{op:'handoff',key:'wrong'},'child','kid',end,'wrong'),/EXPIRED/)
 apply(f,{op:'handoff',key:x.key},'child','kid',end,'submitted')
 assert.equal(f.balance,0)
 assert.equal(prepare(f,end).current.id,'reward')
 assert.equal(prepare(f,end).current.state,'open')
 const action={op:'review',key:x.key,value:'approved',request:'submitted'}
 apply(f,action,'adult','parent',end,'one')
 assert.throws(()=>apply(f,action,'adult','other',end,'two'),/ALREADY_REVIEWED/)
 assert.equal(f.balance,1)
})
test('All nine moods offer an idea without points and reward artwork resolves',()=>{
 const f=family('Test','Kid')
 assert.equal(moods.length,9)
 for(const value of moods){
  apply(f,{op:'feel',value},'child','kid',Date.now(),'id')
  assert.equal(f.feeling.value,value)
  assert.notEqual(t(value+'Idea'),t('INVALID'))
  assert.doesNotMatch(emotion(value),/undefined/)
 }
 assert.equal(f.balance,0)
 for(const k of bonusIcons)assert.match(art(k),/bonus-art/)
})
