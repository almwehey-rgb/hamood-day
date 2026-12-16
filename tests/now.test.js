import assert from 'node:assert/strict'
import cryptoNode from 'node:crypto'
import test from 'node:test'
import {apply,childView,dayTiming,family,nowPlan,prepare,sideTasks,sideEstimate} from '../public/model.js'
import {titles} from '../lib/narration.js'
import {art,childPage} from '../public/ui.js'
const now=Date.parse('2026-12-14T13:40:00Z')
function fixture(time=now){
 const f=family('Test','Test')
 f.published=true
 const {date,rows,current,minute}=prepare(f,time)
 const action={op:'startNow',cut:false,version:0,current:current?.key||'',date,keys:rows.map(x=>x.key),length:10}
 const act=(a,role='adult',rid='test')=>apply(f,a,role,'actor',time,rid)
 return {f,rows,current,date,minute,action,act}
}

test('one-off tasks are visual, optional, today only and not sent for narration',()=>{
 const {f,rows,current,date,minute,action,act}=fixture()
 const config=structuredClone(f.config)
 const label='أرتب غرفتي قبل الطلعة'
 const a={...action,label,icon:'bag'}
 const draft=nowPlan(f,a,now)
 assert.equal(draft.updated[draft.position].ar,label)
 assert.equal(f.days[date],rows)
 act(a)
 const day=prepare(f,now)
 assert.equal(day.current.ar,label)
 assert.equal(day.current.start,minute)
 assert.equal(day.current.end,minute+10)
 assert.equal(day.current.goal,null)
 assert.equal(day.next.key,current.key)
 assert.equal(dayTiming(f,date).bed,config.bed)
 assert.deepEqual(f.config,config)
 assert.equal(f.balance,0)
 const view=childView(f,now)
 assert.equal(prepare(view,now).current.ar,label)
 assert.ok(!titles(f,now).includes(label))
 assert.ok(!titles(view,now).includes(label))
 const s={data:view,role:'child',demo:true}
 for(const page of ['home','day'])assert.ok(childPage(s,page,now).includes(label))
 assert.equal(prepare(f,now+86400000).rows.some(r=>r.ar===label),false)
})

test('each side task has a visible icon and its own duration',()=>{
 for(const task of sideTasks){
  const {f,minute,action,act}=fixture()
  act({...action,preset:task.icon,length:task.mins})
  const {current}=prepare(f,now)
  assert.equal(current.start,minute)
  assert.equal(current.ar,task.ar)
  assert.equal(current.en,task.en)
  assert.equal(current.end,minute+task.mins)
  assert.ok(art(current.icon).includes(task.icon==='toothbrush'?'<svg':task.emoji))
  assert.equal(current.goal,null)
 }
})

test('a shower star is optional and earned once after approval',()=>{
 const {f,action,act}=fixture()
 act({...action,preset:'shower',length:15,star:true})
 const {key}=prepare(f,now).current
 act({op:'done',key},'child','finished')
 assert.equal(f.balance,0)
 const review={op:'review',key,request:'finished',value:'approved'}
 act(review)
 assert.equal(f.balance,1)
 assert.throws(()=>act(review),/ALREADY_REVIEWED/)
 assert.equal(f.balance,1)
})

test('move an existing task instead of duplicating it and follow the reward window',()=>{
 const {f,rows,minute,action,act,date}=fixture()
 const reward=rows.find(r=>r.id==='reward')
 act({...action,key:reward.key})
 const day=prepare(f,now)
 assert.equal(day.current.key,reward.key)
 assert.equal(day.rows.length,rows.length)
 assert.deepEqual(day.rows.map(r=>r.key).sort(),rows.map(r=>r.key).sort())
 assert.equal(dayTiming(f,date).from,minute)
 assert.equal(dayTiming(f,date).to,minute+10)
 assert.ok(day.rows.every((r,i)=>!i||day.rows[i-1].end<=r.start))
})

test('preserve history, partial progress and an earlier bedtime',()=>{
 const {f,rows,date,act,current,action,minute}=fixture()
 f.flex={date,bed:1150,from:1020,to:1035}
 rows[4].state='approved'
 const original=structuredClone(rows.slice(0,6))
 act({op:'done',key:current.key},'child','submitted')
 assert.throws(()=>act({...action,preset:'water',length:2}),/STALE_VERSION/)
 act({...action,cut:true,preset:'water',length:2})
 const day=prepare(f,now)
 assert.deepEqual(day.rows.slice(0,6),original)
 const reviewed=day.rows.find(x=>x.key===current.key)
 assert.equal(reviewed.state,'pending')
 assert.equal(reviewed.request,'submitted')
 assert.equal(reviewed.end,minute)
 assert.equal(day.rows.at(-1).end,1150)
 assert.equal(f.flex.bed,1150)
})

test('adults only, no stale plans, impossible durations, finished rows or unknown presets',()=>{
 const {f,rows,act,action}=fixture()
 const a={...action,preset:'shower'}
 assert.throws(()=>act(a,'child'),/FORBIDDEN/)
 assert.throws(()=>act({...a,current:'old'}),/STALE_VERSION/)
 assert.throws(()=>act({...a,length:200}),/flexShort/)
 assert.throws(()=>act({...a,preset:'unknown'}),/INVALID/)
 assert.throws(()=>act({...action,label:'  ',icon:'bag'}),/INVALID/)
 rows[1].state='done'
 assert.throws(()=>act({...action,key:rows[1].key}),/flexLocked/)
 act(a)
 assert.throws(()=>act(a),/STALE_VERSION/)
 assert.equal(f.version,1)
})

test('automatic activity stars reflect effort and duration and are frozen at start',()=>{
 assert.deepEqual(sideTasks.map(t=>sideEstimate(t.ar,t.mins)),[3,2,2,1,1,2,3,2,3])
 const {f,action,act}=fixture()
 act({...action,preset:'water',length:20,points:'auto'})
 const {current}=prepare(f,now)
 assert.equal(current.goal.points,4)
 assert.equal(f.balance,0)
 const view=childView(f,now)
 assert.ok(!view.sideStars)
 const s={data:view,role:'child',demo:true}
 for(const page of ['home','day'])assert.ok(childPage(s,page,now).includes('4 نجوم'))
 act({op:'done',key:current.key,points:5},'child','done')
 assert.equal(f.balance,0)
 const review={op:'review',key:current.key,value:'approved',request:'done',points:5}
 const entry=act(review)
 assert.equal(entry.amount,4)
 assert.equal(entry.source,current.key)
 assert.equal(f.balance,4)
 assert.throws(()=>act(review),/ALREADY_REVIEWED/)
 assert.equal(f.balance,4)
})

test('manual scores and no-star preferences stay separate per activity and can reset',()=>{
 const {f,action,act}=fixture()
 f.sideStars={water:2,shower:1}
 act({...action,preset:'shower',points:5})
 const {current}=prepare(f,now)
 assert.deepEqual(f.sideStars,{water:2,shower:5})
 assert.equal(current.goal.points,5)
 assert.equal(act({op:'review',key:current.key,direct:true,value:'approved'}).amount,5)
 const t=fixture()
 t.f.sideStars={water:0,shower:5}
 t.act({...t.action,preset:'shower',points:'auto'})
 assert.deepEqual(t.f.sideStars,{water:0})
 assert.equal(prepare(t.f,now).current.goal.points,3)
 const u=fixture()
 u.act({...u.action,preset:'shower',points:0})
 assert.equal(u.f.sideStars.shower,0)
 assert.equal(prepare(u.f,now).current.goal,null)
})

test('reject malformed awards and disregard attempts to change a routine award',()=>{
 const {f,action,act,current}=fixture()
 for(const points of [-1,6,1.5,'4',false,null]){
  assert.throws(()=>act({...action,preset:'water',points}),/INVALID/)
 }
 assert.equal(f.version,0)
 assert.equal(act({op:'review',key:current.key,direct:true,points:5,value:'approved'}).amount,1)
 const t=fixture()
 t.act({...t.action,label:'أرتب غرفتي',icon:'boy',points:'auto',length:2})
 assert.equal(prepare(t.f,now).current.goal.points,3)
 assert.ok(!t.f.sideStars)
})

const customSide={op:'saveSide',label:'أرتّب كتبي',icon:'bag',mins:5,points:4,version:0}

test('a saved activity belongs to the family and is available tomorrow without scheduling or awarding it',()=>{
 const {f,act}=fixture()
 const before=structuredClone(f.days)
 const voiceBefore=titles(f,now)
 act(customSide,'adult','books')
 assert.deepEqual(f.days,before)
 assert.equal(f.balance,0)
 assert.deepEqual(titles(f,now),voiceBefore)
 assert.equal(childView(f,now).customSides,undefined)
 const saved=JSON.parse(JSON.stringify(f))
 const tomorrow=now+86400000
 const {date,rows,current}=prepare(saved,tomorrow)
 assert.equal(saved.customSides[0].id,'side-books')
 assert.equal(saved.sideStars['side-books'],4)
 assert.ok(!rows.some(x=>x.ar===customSide.label))
 const a={op:'startNow',preset:'side-books',current:current.key,cut:false,version:1,date,
  keys:rows.map(x=>x.key),points:4,length:5}
 apply(saved,a,'adult','second-parent',tomorrow,'new')
 const started=prepare(saved,tomorrow).current
 assert.equal(started.ar,customSide.label)
 assert.equal(started.goal.points,4)
 assert.equal(started.end-started.start,5)
})

test('same icon can have independent preferences and edits never change active tasks',()=>{
 const {f,act,action}=fixture()
 f.sideStars={water:2}
 act({...customSide,icon:'water'},'adult','books')
 act({...customSide,version:1,label:'أسقي الزرع',icon:'water',points:0},'adult','plant')
 assert.deepEqual(f.sideStars,{water:2,'side-books':4,'side-plant':0})
 act({...action,preset:'side-books',points:3,version:2},'adult','task')
 const started=structuredClone(prepare(f,now).current)
 act({...customSide,id:'side-books',label:'أجمع كتبي',points:'auto',version:3})
 assert.equal(f.customSides.find(t=>t.id==='side-books').ar,'أجمع كتبي')
 assert.deepEqual(f.sideStars,{water:2,'side-plant':0})
 act({op:'removeSide',id:'side-plant',version:4})
 act({op:'removeSide',id:'side-books',version:5})
 assert.deepEqual(f.sideStars,{water:2})
 assert.deepEqual(f.customSides,[])
 assert.deepEqual(prepare(f,now).current,started)
 act({op:'done',key:started.key},'child','completed')
 assert.equal(act({op:'review',key:started.key,request:'completed',value:'approved'}).amount,3)
})

test('protect built-ins and reject duplicate, malformed, stale and child edits',()=>{
 const {f,act}=fixture()
 assert.throws(()=>act(customSide,'child'),/FORBIDDEN/)
 assert.throws(()=>act({...customSide,label:'اتسبح'}),/sideDuplicate/)
 for(const bad of [{label:''},{icon:'unknown'},{points:'1'},{mins:0},{mins:1.5}]){
  assert.throws(()=>act({...customSide,...bad}),/INVALID/)
 }
 act(customSide,'adult','books')
 assert.throws(()=>act(customSide),/STALE_VERSION/)
 assert.throws(()=>act({...customSide,label:'ارتب   كتبي',version:1},'adult','two'),/sideDuplicate/)
 assert.throws(()=>act({op:'removeSide',version:1,id:'water'}),/STALE_VERSION/)
 assert.throws(()=>act({op:'removeSide',version:1,id:'side-books'},'child'),/FORBIDDEN/)
 assert.equal(f.customSides.length,1)
 assert.equal(f.version,1)
})

test('save and start is one version change, and an impossible start never leaves a saved card',()=>{
 const {f,action,act}=fixture()
 const saved={...action,...customSide,startNow:true}
 const before=structuredClone(f)
 assert.throws(()=>act({...saved,mins:250}),/flexShort/)
 assert.deepEqual(f,before)
 act(saved,'adult','combined')
 assert.equal(f.version,1)
 assert.equal(f.customSides.length,1)
 assert.equal(f.customSides[0].ar,customSide.label)
 assert.equal(f.sideStars['side-combined'],4)
 const at=prepare(childView(f,now),now).current
 assert.equal(at.ar,customSide.label)
 assert.equal(at.end-at.start,5)
 assert.equal(at.goal.points,4)
 assert.ok(at.instant)
 assert.equal(f.balance,0)
 assert.throws(()=>act(saved),/STALE_VERSION/)
 assert.equal(f.customSides.length,1)
})

test('quick checks use the session cookie and only a changed revision returns a fresh child view',async()=>{
 const env={...process.env},savedFetch=global.fetch
 try{
  process.env.SUPABASE_URL='https://mock.invalid'
  process.env.SUPABASE_PUBLISHABLE_KEY='sb_publishable_test'
  process.env.HAMOOD_SERVER_KEY='b'.repeat(64)
  delete process.env.VERCEL
  const handler=(await import('../api/day.js?revision-test')).default
  const {f}=fixture()
  f.customSides=[{id:'side-test',ar:'Private draft'}]
  const calls=[]
  global.fetch=async(url,opts)=>{
   const {p}=JSON.parse(opts.body)
   assert.match(p.token,/^[0-9a-f]{64}$/)
   assert.equal(opts.headers['x-hamood-key'],process.env.HAMOOD_SERVER_KEY)
   calls.push(url.split('/').at(-1))
   const match=p.session==='child-session'&&p.rev===8
   return {ok:true,json:async()=>url.endsWith('hamood_child_current')?match:
    {role:'child',session:'child-session',data:structuredClone(f),rev:8}}
  }
  async function read(extra){
   const headers={host:'test',origin:'http://test','x-day':'1','content-type':'application/json',cookie:'hamood=test'}
   const res={setHeader(){},end(body){this.body=JSON.parse(body)}}
   await handler({headers,method:'POST',url:'/api/day',body:{op:'read',session:'child-session',...extra}},res)
   return res.body
  }
  assert.deepEqual(await read({knownRev:8}),{unchanged:true})
  assert.deepEqual(calls,['hamood_child_current'])
  const fresh=await read({knownRev:7})
  assert.equal(fresh.role,'child')
  const digest=x=>cryptoNode.createHash('sha256').update(x).digest('hex')
  assert.deepEqual(fresh.live,{key:'sb_publishable_test',channel:'hd-'+digest('hamood-live-v1:'+digest('test')+':child-session')})
  assert.ok(!JSON.stringify(fresh).includes(digest('test')))
  assert.equal(fresh.data.customSides,undefined)
  assert.ok(calls.includes('hamood_companion'))
  assert.equal((await read({knownRev:8,session:'other'})).role,'child')
 }finally{global.fetch=savedFetch;process.env=env}
})

test('parent star bonuses are recorded separately from activity approvals',()=>{
 const {f,act,rows}=fixture()
 const bonus={op:'bonus',amount:4,reason:'  ساعدني  '}
 const before=structuredClone(rows)
 assert.throws(()=>act(bonus,'child'),/FORBIDDEN/)
 for(const amount of [-1,0,1.5,6,'5'])assert.throws(()=>act({...bonus,amount}),/INVALID/)
 assert.equal(f.balance,0)
 const id=crypto.randomUUID()
 const entry=act(bonus,'adult',id)
 assert.equal(entry.type,'bonus')
 assert.equal(entry.actor,'actor')
 assert.equal(entry.reason,'ساعدني')
 assert.equal(entry.source,'bonus-'+id)
 assert.equal(f.balance,4)
 assert.deepEqual(rows,before)
 assert.ok(!JSON.stringify(childView(f,now)).includes('ساعدني'))
 act({...bonus,amount:1,reason:''},'adult',crypto.randomUUID())
 assert.equal(f.balance,5)
})

test('parent deductions require a reason and the displayed balance, and never change the routine',()=>{
 const {f,act,rows}=fixture()
 f.balance=5
 const before=structuredClone(rows)
 const minus={op:'deduct',amount:2,balance:5,reason:'  اختبار  '}
 assert.throws(()=>act(minus,'child'),/FORBIDDEN/)
 for(const amount of [0,-1,1.25,6,'3'])assert.throws(()=>act({...minus,amount}),/INVALID/)
 for(const reason of [undefined,'','   ','a'.repeat(121)])assert.throws(()=>act({...minus,reason}),/REASON/)
 assert.throws(()=>act({...minus,balance:6}),/BALANCE_CHANGED/)
 assert.equal(f.balance,5)
 const id=crypto.randomUUID()
 const entry=act(minus,'adult',id)
 assert.equal(entry.type,'deduct')
 assert.equal(entry.amount,-2)
 assert.equal(entry.source,'deduct-'+id)
 assert.equal(entry.reason,'اختبار')
 assert.equal(entry.actor,'actor')
 assert.equal(f.balance,3)
 assert.throws(()=>act(minus),/BALANCE_CHANGED/)
 assert.throws(()=>act({...minus,balance:3,amount:4}),/INSUFFICIENT_STARS/)
 const view=childView(f,now)
 assert.equal(view.balance,3)
 assert.ok(!JSON.stringify(view).includes('اختبار'))
 act({...minus,balance:3,amount:3},'adult',crypto.randomUUID())
 assert.equal(f.balance,0)
 assert.deepEqual(rows,before)
})

test('play now lets the child choose and switch only enabled games, without awarding stars or modifying templates',()=>{
 const {f,action,act,rows,date,minute}=fixture(Date.parse('2026-12-14T06:00:00Z'))
 const config=structuredClone(f.config)
 rows.find(r=>r.id==='play').options=['blocks','art']
 const rid=cryptoNode.randomUUID()
 act({...action,play:true,options:['fake'],points:5,length:30},'adult',rid)
 const x=f.days[date].find(r=>r.start===minute)
 assert.deepEqual([x.id,x.end,x.options,x.choice,x.goal],['once-'+rid,minute+30,['blocks','art'],undefined,null])
 const choose=value=>act({op:'choice',key:x.key,value},'child')
 choose('blocks')
 choose('art')
 assert.equal(x.choice,'art')
 assert.throws(()=>choose('fake'),/FORBIDDEN/)
 act({op:'gamePlan',ids:['blocks'],date,slot:x.key,version:f.version,regular:false})
 assert.equal(x.choice,undefined)
 assert.deepEqual(f.config,config)
 assert.equal(f.balance,0)
})
