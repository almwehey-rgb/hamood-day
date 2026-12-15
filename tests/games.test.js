import test from 'node:test'
import assert from 'node:assert/strict'
import {family,prepare,apply,gameKeys,childView,gameNames,validate} from '../public/model.js'
import {gameButtons,title} from '../public/ui.js'
import {clipFor} from '../public/narrator.js'
import {handleNarration} from '../lib/narration.js'

const now=Date.parse('2026-12-15T12:00:00Z')
function setup(){
 const f=family('family','child')
 f.published=true
 const {current:x,date}=prepare(f,now)
 const act=(a,role='adult',time=now)=>apply(f,a,role,'user',time,crypto.randomUUID())
 const pick=value=>act({op:'choice',value,key:x.key},'child')
 const plan=(ids,rest={})=>({op:'gamePlan',ids,date,slot:x.key,version:f.version,regular:false,...rest})
 return {x,date,f,act,pick,plan}
}

test('stock play expands to fifteen and remains scoped to the child’s current slot',()=>{
 const {f,x,pick}=setup()
 assert.equal(gameKeys.length,15)
 for(const rows of [f.config.school,f.config.holiday])assert.deepEqual(rows.find(r=>r.id==='play').options,gameKeys)
 const {end,start}=x
 delete x.gameSet;x.options=['ball','blocks','art']
 prepare(f,now)
 assert.deepEqual(x.options,gameKeys)
 for(const key of gameKeys){pick(key);assert.equal(x.choice,key)}
 assert.deepEqual([x.start,x.end,f.balance],[start,end,0])
 assert.throws(()=>pick('robot'),/FORBIDDEN/)
})

test('explicit three-game list persists today, respects adult-only writes and resets tomorrow',()=>{
 const {act,plan,x,pick,f}=setup()
 pick('dad')
 const a=plan(['ball','blocks','art'])
 assert.throws(()=>act(a,'child'),/FORBIDDEN/)
 assert.throws(()=>act(plan([])),/gameRequired/)
 assert.throws(()=>act(plan(['mom','mom'])),/INVALID/)
 assert.throws(()=>act(plan(['unknown'])),/INVALID/)
 act(a)
 assert.equal(x.choice,undefined)
 assert.throws(()=>act(a),/STALE_VERSION/)
 assert.throws(()=>pick('dad'),/FORBIDDEN/)
 assert.deepEqual(prepare(f,now).current.options,a.ids)
 assert.equal(prepare(f,now+86400000).current.options.length,15)
})

test('new games are reusable, escaped and sent to children only when enabled',()=>{
 const {act,plan,x,pick,f}=setup()
 act(plan(['dad'],{name:'صيد <سمك>',icon:'robot'}))
 const id=f.config.games[0].id
 pick(id)
 assert.equal(title(x),'صيد &lt;سمك&gt;')
 assert.match(gameButtons(x,f.config),/صيد &lt;سمك&gt;/)
 assert.ok(gameNames(childView(f,now),now).includes('صيد <سمك>'))
 act(plan(['dad']))
 assert.equal(x.customChoice,undefined)
 assert.ok(!JSON.stringify(childView(f,now)).includes('صيد'))
 assert.throws(()=>act(plan(['mom'],{name:'صيد <سمك>',icon:'ball'})),/gameExists/)
 act(plan([id,'mom'],{regular:true}))
 validate(f.config)
 for(const rows of [f.config.school,f.config.holiday])assert.deepEqual(rows.find(r=>r.id==='play').options,[id,'mom'])
 assert.deepEqual(prepare(f,now+86400000).current.options,[id,'mom'])
})

test('only future templates change after play, with speech for published game names',async()=>{
 const {act,plan,x,f}=setup()
 const later=now+7200000
 const before=structuredClone(x)
 assert.throws(()=>act(plan(['mom'],{slot:''}),'adult',later),/EXPIRED/)
 act(plan(['mom','bike'],{regular:true,slot:''}),'adult',later)
 assert.deepEqual(x,before)
 const result=await handleNarration({state:{role:'adult',session:'a',data:f},body:{action:'pending',session:'a'},now,key:'mock',rpc:async()=>({ready:[]})})
 for(const name of gameNames(f,now))assert.ok(clipFor(name)||result.pending.includes(name),name)
})
