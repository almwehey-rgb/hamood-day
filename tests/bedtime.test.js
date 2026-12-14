import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createHash} from 'node:crypto'
import {family,childView,apply} from '../public/model.js'
import {bedtimeDue} from '../public/bedtime.js'

const normal=Date.parse('2026-12-14T16:30:00Z')
const tonight=normal+90*60000
function fixture(){
 const f=family('Test','Test')
 f.published=true
 f.flex={date:'2026-12-14',bed:1260,from:1020,to:1035}
 return f
}

test('bedtime uses Kuwait date, a temporary override and the usual time tomorrow',()=>{
 const f=fixture()
 assert.equal(bedtimeDue(f,normal),null)
 assert.equal(bedtimeDue(f,tonight-1),null)
 assert.deepEqual(bedtimeDue(childView(f,tonight),tonight),{bed:1260,key:'2026-12-14-1260'})
 assert.equal(bedtimeDue(f,tonight+90000).key,bedtimeDue(f,tonight).key)
 assert.equal(bedtimeDue(f,tonight+120000),null)
 assert.equal(bedtimeDue(f,normal+86400000).bed,1170)
 f.published=false
 assert.equal(bedtimeDue(f,tonight),null)
})
test('only parents change the family alarm and doing so preserves bedtime and stars',()=>{
 const f=fixture(),action={op:'bedAlarm',version:0,enabled:false}
 const attempt=(a,role='adult')=>apply(f,a,role,'actor',normal,'request')
 assert.throws(()=>attempt(action,'child'),/FORBIDDEN/)
 attempt(action)
 assert.equal(bedtimeDue(childView(f,tonight),tonight),null)
 assert.throws(()=>attempt(action),/STALE_VERSION/)
 attempt({...action,version:1,enabled:true})
 assert.equal(bedtimeDue(childView(f,tonight),tonight).bed,1260)
 assert.equal(f.balance,0)
 assert.equal(f.config.bed,1170)
})
test('bedtime push shows a generic sleep notification and opens the home screen',async()=>{
 const handlers={},messages=[],opened=[]
 let job
 const waitUntil=p=>{job=p}
 const self={addEventListener:(k,f)=>handlers[k]=f,clients:{matchAll:async()=>[],openWindow:async url=>opened.push(url)},
  registration:{showNotification:async(title,config)=>messages.push(config)}}
 runInNewContext(readFileSync('public/sw.js','utf8'),{self})
 handlers.push({waitUntil,data:{json:()=>({kind:'bedtime',name:'ignored'})}})
 await job
 assert.equal(messages[0].tag,'bedtime')
 assert.match(messages[0].body,/وقت النوم/)
 assert.ok(!JSON.stringify(messages).includes('ignored'))
 handlers.notificationclick({waitUntil,notification:{...messages[0],close(){}}})
 await job
 assert.deepEqual(opened,['/'])
})
test('the alarm endpoint exchanges a ticket digest for authorized subscriptions only',async()=>{
 const env={...process.env},orig=global.fetch
 try{
  process.env.SUPABASE_URL='https://mock.invalid'
  process.env.SUPABASE_PUBLISHABLE_KEY='test'
  process.env.HAMOOD_SERVER_KEY='b'.repeat(64)
  const handler=(await import('../api/day.js?test-bedtime')).default
  const ticket='a'.repeat(64),calls=[]
  global.fetch=async(url,opts)=>{
   calls.push({url,p:JSON.parse(opts.body)})
   return {ok:true,json:async()=>({ok:calls.length===1,targets:[]})}
  }
  const issue=async ticket=>{
   const res={setHeader(){},end(body){this.body=JSON.parse(body)}}
   await handler({headers:{host:'test'},method:'POST',body:{op:'bedtimeTick',ticket}},res)
   return res.statusCode
  }
  assert.equal(await issue('bad'),403)
  assert.equal(calls.length,0)
  assert.equal(await issue(ticket),200)
  assert.deepEqual(calls[0],{url:'https://mock.invalid/rest/v1/rpc/hamood_bedtime_claim',p:{ticket_hash:createHash('sha256').update(ticket).digest('hex')}})
  assert.equal(await issue(ticket),403)
 }finally{global.fetch=orig;process.env=env}
})
