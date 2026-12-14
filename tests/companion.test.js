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
