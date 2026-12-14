import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,prepare,dayTiming,guestReport,childView,family,flexPlan,slot,remaining} from '../public/model.js'
import {alertFor} from '../lib/push.js'
import {rewardChoices,isBadge,rememberRewards} from '../public/badges.js'
const now=Date.parse('2026-12-14T13:40:00Z')
function fixture(){
 const f=family('Test','Test')
 f.published=true
 const {rows,date,current}=prepare(f,now)
 const act=(a,role='adult',id='rid',time=now)=>apply(f,a,role,'actor',time,id)
 const action={op:'flex',key:current.key,keys:rows.map(x=>x.key),version:0,date,start:1000,end:1045,bed:1170,fit:true}
 return {f,rows,date,act,action,current}
}
test('Flexible schedules move today only, keeping reviews, screen time and reward delivery consistent',()=>{
 const {f,date,act,rows,action}=fixture()
 const template=structuredClone(f.config)
 rows[4].state='approved'
 assert.throws(()=>act(action,'child'),/FORBIDDEN/)
 assert.throws(()=>act({...action,fit:false}),/flexFit/)
 assert.throws(()=>act({...action,start:900}),/flexOverlap/)
 assert.throws(()=>act({...action,keys:[]}),/STALE_VERSION/)
 act(action)
 const view=childView(f,now),today=prepare(view,now)
 assert.equal(today.current.start,1000)
 assert.equal(remaining(today.current,now,f.config.zone),45*60000)
 assert.equal(today.rows.at(-1).end,1170)
 assert.equal(today.rows[4].state,'approved')
 assert.equal(view.flex.from,1045)
 assert.equal(slot(view,now+36*60000),date)
 assert.deepEqual(f.config,template)
 assert.throws(()=>act(action),/STALE_VERSION/)
 assert.throws(()=>act({...action,version:1},'adult','new',now+86400000),/EXPIRED/)
 assert.equal(dayTiming(f,'2026-12-15'),f.config)
 assert.equal(prepare(f,now+86400000).current.start,990)
})
test('Missed activities after naps resume without resetting timers, approvals or pending reports',()=>{
 const {f,rows,action,act,current}=fixture()
 const plan=flexPlan(f,{...action,key:rows[4].key},now)
 assert.equal(plan.updated[4].start,1000)
 assert.equal(plan.updated[4].duration,10)
 current.state='pending';current.request='keep'
 assert.throws(()=>act({...action,key:rows[4].key}),/flexLocked/)
 assert.throws(()=>act(action),/flexLocked/)
 act({...action,start:current.start})
 assert.equal(prepare(f,now).current.request,'keep')
})
test('Free play is a gap, not a completed activity',()=>{
 const {f,act,action}=fixture()
 act({...action,start:1030,end:1060,bed:1230})
 assert.equal(prepare(f,now).current,undefined)
 assert.equal(prepare(f,now+30*60000).current.key,action.key)
 assert.equal(f.balance,0)
})
test('Greeting bonus is optional, can be retried, and pays once even across midnight',()=>{
 const {f,act,date}=fixture()
 const send={op:'guestDone',date},approve={op:'guestReview',date,value:'approved'}
 const before=structuredClone(f)
 act(send,'child','one')
 assert.equal(alertFor(send,'one',f),'done')
 assert.equal(guestReport(f,date).state,'pending')
 assert.equal(childView(f,now).guestStatus,'pending')
 assert.equal(f.balance,0)
 assert.deepEqual({...f,help:[]},before)
 assert.throws(()=>act(approve,'child'),/FORBIDDEN/)
 assert.throws(()=>act(send,'child','two'),/ALREADY_REVIEWED/)
 act({...approve,request:'one',value:'retry'})
 act(send,'child','two')
 assert.throws(()=>act({...approve,request:'one'}),/ALREADY_REVIEWED/)
 const later=now+86400000
 assert.equal(act({...approve,request:'two'},'adult','review',later).amount,1)
 assert.throws(()=>act(approve),/ALREADY_REVIEWED/)
 assert.equal(f.balance,1)
 act({...approve,date:'2026-12-15'},'adult','direct',later)
 assert.equal(f.balance,2)
 assert.throws(()=>act({...approve,date:'2026-12-15'},'adult','again',later),/ALREADY_REVIEWED/)
})
test('Kuwaiti reward suggestions remember choices, offer three options and do not leak parent memory',()=>{
 const {f,act}=fixture()
 const ar='العب مباره كرة قدم بالسوني'
 const first=rewardChoices(ar)
 assert.equal(first.options[0],'footballPS5')
 assert.equal(first.cost,3)
 assert.equal(rewardChoices('مباراة بالسوووني').options[0],'footballPS5')
 for(const label of [ar,'مسبح','طلعة للبحر','سينما','آيس كريم','حديقة الحيوان','فكرة جديدة']){
  for(const round of [0,1,2]){
   const {options}=rewardChoices(label,[],round)
   assert.equal(new Set(options).size,3)
   for(const k of options)if(k.startsWith('badge-'))assert.ok(isBadge(k),k)
  }
 }
 const config=structuredClone(f.config),icon='pic-'+'a'.repeat(32)
 Object.assign(config.rewards[0],{ar,icon,manualIcon:true,cost:7})
 act({op:'publish',confirm:true,version:0,config})
 const memory=rememberRewards(f.rewardMemory,[],[])
 const again=rewardChoices('ألعب مُباراة كورة قدم بالسوني',memory)
 assert.equal(again.options[0],icon)
 assert.equal(again.cost,7)
 assert.equal(childView(f,now).rewardMemory,undefined)
})

test('Reward pictures are encrypted and unpublished previews cannot be requested from a child session',async()=>{
 const env={...process.env},save=global.fetch
 try{
  process.env.SUPABASE_URL='https://mock.invalid'
  process.env.SUPABASE_PUBLISHABLE_KEY='test'
  process.env.HAMOOD_SERVER_KEY='a'.repeat(64)
  delete process.env.VERCEL
  const handler=(await import('../api/day.js?reward-test')).default
  const {f}=fixture()
  let role='adult',sealed
  global.fetch=async(url,opts)=>{
   const {p}=JSON.parse(opts.body)
   if(p.op==='save')sealed=p.sealed
   return {ok:true,json:async()=>p.op==='load'?sealed:p.op==='save'?{icon:p.id}:{role,me:{fid:'f'},session:'s',data:f}}
  }
  async function call(body,id){
   const headers={host:'test',origin:'http://test','x-day':'1','content-type':'application/json',cookie:'hamood=test'}
   const res={statusCode:200,setHeader(){},end(b){this.body=b}}
   await handler({headers,body,method:body?'POST':'GET',url:'/api/day?image=reward&id='+id},res)
   return res
  }
  const jpeg=Buffer.concat([Buffer.from('ffd8','hex'),Buffer.alloc(200,1),Buffer.from('ffd9','hex')])
  const body={op:'rewardPicture',session:'s',jpeg:jpeg.toString('base64')}
  assert.equal((await call({...body,session:'other'})).statusCode,403)
  const {icon}=JSON.parse((await call(body)).body)
  assert.match(icon,/^pic-[0-9a-f]{32}$/)
  assert.ok(sealed.box&&!sealed.box.includes(jpeg.toString('hex')))
  assert.ok((await call(null,icon)).body.equals(jpeg))
  role='child'
  assert.equal((await call(body)).statusCode,403)
  assert.equal((await call({op:'rewardDesign',session:'s',grantOnly:true,name:'Play'})).statusCode,403)
  assert.equal((await call(null,icon)).statusCode,403)
  f.config.rewards[0].icon=icon
  assert.ok((await call(null,icon)).body.equals(jpeg))
  f.config.rewards[0].active=false
  assert.equal((await call(null,icon)).statusCode,403)
 }finally{global.fetch=save;process.env=env}
})

test('Tonight can move independently of a finished dinner and the normal school schedule',()=>{
 const {f,act,date,action,rows}=fixture()
 const evening=Date.parse('2026-12-14T14:50:00Z')
 const dinner=rows.at(-2),sleep=rows.at(-1)
 dinner.state='done'
 const before=structuredClone(f.config)
 const bed={...action,bedOnly:true,key:'',bed:1185}
 const plan=flexPlan(f,bed,evening)
 assert.deepEqual(plan.updated.at(-2),dinner)
 assert.equal(plan.updated.at(-1).start,1125)
 assert.equal(plan.updated.at(-1).end,1185)
 act(bed,'adult','later',evening)
 assert.equal(dayTiming(childView(f,evening),date).bed,1185)
 assert.equal(dayTiming(f,'2026-12-15').bed,1170)
 act({...bed,version:1,bed:1170},'adult','reset',evening)
 assert.equal(f.days[date].at(-1).end,1170)
 assert.equal(sleep.end,1170)
 assert.deepEqual(f.config,before)
 assert.equal(f.balance,0)
 assert.throws(()=>act({...bed,version:2,bed:1050},'adult','past',evening),/flexTime/)
 assert.throws(()=>act({...bed,version:2},'child','bad',evening),/FORBIDDEN/)
})
test('Choose future activities directly and only trim an overlapping neighbour when enabled',()=>{
 const {f,action,rows,act}=fixture()
 const dinner=rows.at(-2)
 const future={...action,key:dinner.key,start:1030,end:1090}
 assert.throws(()=>flexPlan(f,{...future,fit:false},now),/flexOverlap/)
 assert.throws(()=>flexPlan(f,{...future,start:1001},now),/flexOverlap/)
 const plan=flexPlan(f,future,now)
 assert.deepEqual(plan.updated.slice(0,-3),rows.slice(0,-3))
 assert.equal(plan.updated.at(-3).end,1030)
 assert.equal(plan.timing.to,1030)
 assert.equal(plan.updated.at(-2).start,1030)
 assert.equal(plan.updated.at(-1).end,1170)
 rows.at(-3).state='pending'
 assert.throws(()=>act(future),/flexOverlap/)
})
test('Bedtime is a marker, not a task, and follows the end of getting ready',async()=>{
 const {childPage,clock}=await import('../public/ui.js')
 const {f,rows}=fixture()
 const count=rows.length
 const s={data:f,role:'child',demo:true}
 const before=Date.parse('2026-12-14T16:29:00Z')
 const day=childPage(s,'day',before)
 assert.ok(day.includes(clock(1110))&&day.includes(clock(1170)))
 assert.match(day,/sleep-mark/)
 const home=childPage(s,'home',before)
 assert.match(home,/أستعد للنوم/)
 assert.ok(home.includes(clock(1170)))
 assert.match(childPage(s,'home',before+60000),/<h2>وقت النوم<\/h2>/)
 assert.equal(rows.length,count)
})
