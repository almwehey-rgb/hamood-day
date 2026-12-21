import test from 'node:test'
import assert from 'node:assert/strict'
import {createECDH,createPublicKey,createDecipheriv,hkdfSync,randomBytes,verify} from 'node:crypto'
import {packet,subscription,notify,alertFor,pushKeys} from '../lib/push.js'
import {sealPicture} from '../lib/art.js'
import {demo} from '../public/demo.js'
import {childView,prepare,apply,weekProgress} from '../public/model.js'

function keys(){
 const root=randomBytes(32).toString('hex'),receiver=createECDH('prime256v1'),pub=receiver.generateKeys(),auth=randomBytes(16)
 const sub={endpoint:'https://web.push.apple.com/test',keys:{auth:auth.toString('base64url'),p256dh:pub.toString('base64url')}}
 return {root,receiver,pub,auth,sub}
}
test('Web Push JWT and encrypted payload can be verified by the intended device',()=>{
 const {root,receiver,pub,auth,sub}=keys()
 const {headers,body}=packet(sub,'help',root)
 const [jwt,k]=headers.Authorization.slice(8).split(', k=')
 assert.equal(k,pushKeys(root).publicKey)
 const [h,p,sig]=jwt.split('.'),raw=Buffer.from(k,'base64url')
 const key=createPublicKey({key:{kty:'EC',crv:'P-256',x:raw.subarray(1,33).toString('base64url'),y:raw.subarray(33).toString('base64url')},format:'jwk'})
 assert.ok(verify('sha256',Buffer.from(h+'.'+p),{key,dsaEncoding:'ieee-p1363'},Buffer.from(sig,'base64url')))
 assert.equal(JSON.parse(Buffer.from(p,'base64url')).aud,'https://web.push.apple.com')
 assert.equal(body.readUInt32BE(16),4096)
 assert.equal(body[20],65)
 const salt=body.subarray(0,16),sender=body.subarray(21,86)
 const info=Buffer.concat([Buffer.from('WebPush: info\0'),pub,sender])
 const ikm=hkdfSync('sha256',receiver.computeSecret(sender),auth,info,32)
 const dec=createDecipheriv('aes-128-gcm',hkdfSync('sha256',ikm,salt,'Content-Encoding: aes128gcm\0',16),hkdfSync('sha256',ikm,salt,'Content-Encoding: nonce\0',12))
 dec.setAuthTag(body.subarray(-16))
 assert.equal(Buffer.concat([dec.update(body.subarray(86,-16)),dec.final()]).toString(),'{"kind":"help"}\x02')
})
test('Push restricts destinations, retires expired subscriptions and excludes unrelated actions',async()=>{
 const {sub,root}=keys()
 for(const endpoint of ['https://example.com','http://fcm.googleapis.com','https://web.push.apple.com.example.com']){
  assert.throws(()=>subscription({...sub,endpoint}))
 }
 const original=globalThis.fetch
 const box=sealPicture(Buffer.from(JSON.stringify(sub)),root,'device','webpush')
 const calls=[]
 try{
  globalThis.fetch=async()=>({status:410,ok:false})
  await notify(async args=>{calls.push(args.op);return {targets:[{box,sid:'device'}]}},root,'help')
  assert.deepEqual(calls,['targets','prune'])
 }finally{globalThis.fetch=original}
 assert.equal(alertFor({op:'feel',value:'sad'}),'checkin')
 assert.equal(alertFor({op:'feel',value:'happy'}),undefined)
 assert.equal(alertFor({op:'help'},'new',{help:[{id:'old'}]}),undefined)
})
test('A badge requires three approvals and remains stable without spending a star',()=>{
 const {data:f,now}=demo(),{rows,date}=prepare(f,now)
 const open=id=>apply(f,{op:'surprise',date},'child','child',now,id)
 assert.throws(()=>open('11111111'),/FORBIDDEN/)
 for(const x of rows.slice(0,3)){x.state='approved';x.goal={id:'example'}}
 const balance=f.balance
 open('11111111')
 open('22222222')
 assert.equal(childView(f,now).days[date][0].badge,1)
 assert.equal(f.balance,balance)
 const report=weekProgress(f,date)
 assert.equal(report.length,7)
 assert.equal(report[6].approved,3)
})
test('Delayed reports can only submit a due goal for adult approval and cannot award stars',()=>{
 const {data:f,now}=demo(),{rows}=prepare(f,now),balance=f.balance
 const submit=x=>apply(f,{op:'done',key:x.key,queued:true},'child','child',now,'id')
 const x=rows[0];x.goal={id:'example'};x.state='open';x.options=[]
 submit(x)
 assert.equal(x.state,'pending')
 assert.equal(f.balance,balance)
 assert.equal(alertFor({op:'done'},'id',f),'done')
 assert.throws(()=>submit(rows.at(-1)),/EXPIRED/)
})

test('notify child subscriptions only after committing a new activity, never for drafts or retries',async()=>{
 const env={...process.env},savedFetch=globalThis.fetch,clock=Date.now
 const {root,sub}=keys()
 try{
  const {now,data}=demo()
  Date.now=()=>now
  process.env.SUPABASE_URL='https://example.invalid'
  process.env.SUPABASE_PUBLISHABLE_KEY='test'
  process.env.HAMOOD_SERVER_KEY=root
  delete process.env.VERCEL
  const handler=(await import('../api/day.js?activity-push')).default
  const {date,current,rows}=prepare(data,now)
  const sid='child-device',box=sealPicture(Buffer.from(JSON.stringify(sub)),root,sid,'webpush')
  let status=201,targets=[{sid,box}],duplicate=false
  const trace=[],packets=[],lookups=[]
  globalThis.fetch=async(url,opts)=>{
   if(url===sub.endpoint){
    trace.push('push')
    packets.push(opts)
    return {ok:status===201,status}
   }
   const {p}=JSON.parse(opts.body)
   trace.push(p.op)
   if(p.op==='targets')lookups.push(p)
   const result=p.op==='read'?{role:'adult',session:'parent',data:structuredClone(data),actor:'user',rev:1}:
    p.op==='check'?{duplicate}:p.op==='targets'?{targets}:{ok:true}
   return {ok:true,json:async()=>result}
  }
  const run=async action=>{
   const headers={host:'test',origin:'http://test','x-day':'1','content-type':'application/json',cookie:'hamood=demo'}
   const res={setHeader(){},end(body){this.body=JSON.parse(body)}}
   await handler({headers,method:'POST',url:'/api/day',body:{op:'act',session:'parent',rid:crypto.randomUUID(),action}},res)
   return res.body
  }
  const action={op:'startNow',preset:'shower',points:3,version:data.version,date,
   current:current.key,cut:false,keys:rows.map(r=>r.key),length:2}
  assert.equal((await run(action)).activityPush,'accepted')
  assert.deepEqual(trace,['read','check','commit','targets','push'])
  assert.equal(lookups[0].kind,'activity')
  assert.equal(lookups[0].session,'parent')
  assert.equal(packets[0].headers.Urgency,'high')
  assert.equal(packets[0].headers.TTL,'120')
  const save={...action,op:'saveSide',icon:'bag',label:'private title',mins:5}
  assert.equal((await run(save)).activityPush,undefined)
  assert.equal((await run({...save,startNow:true})).activityPush,'accepted')
  assert.equal(packets.length,2)
  duplicate=true
  assert.ok((await run(action)).duplicate)
  duplicate=false
  assert.equal((await run({...action,length:-1})).error,'flexShort')
  assert.equal(packets.length,2)
  status=503
  const failed=await run(action)
  assert.equal(failed.activityPush,'failed')
  assert.equal(failed.ok,true)
  targets=[]
  assert.equal((await run(action)).activityPush,'unsubscribed')
  targets=[{sid,box}];status=201
  const r=data.config.rewards[0]
  const order={id:crypto.randomUUID(),date,state:'scheduled',reward:{...r,event:false}}
  data.orders.push(order)
  const edit={op:'orderTime',id:order.id,previousDate:date,version:data.version,
   event:{date:'2099-12-21',minute:990,lead:15,match:false}}
  trace.length=0
  assert.equal((await run(edit)).rewardPush,'accepted')
  assert.deepEqual(trace,['read','check','commit','targets','push'])
  assert.equal(lookups.at(-1).kind,'rewardTime')
  assert.equal(lookups.at(-1).session,'parent')
  duplicate=true
  assert.equal((await run(edit)).rewardPush,undefined)
  duplicate=false
  order.reward.event=edit.event
  order.date=edit.previousDate=edit.event.date
  assert.equal((await run({...edit,event:{...edit.event,lead:5}})).rewardPush,undefined)
  assert.equal(trace.filter(x=>x==='push').length,1)
  targets=[]
  assert.equal((await run({...edit,event:{...edit.event,minute:1030}})).rewardPush,'unsubscribed')
 }finally{globalThis.fetch=savedFetch;Date.now=clock;process.env=env}
})
