import test from 'node:test'
import assert from 'node:assert/strict'
import {designReward} from '../lib/reward-design.js'
import {fallbackIcon,isBadge} from '../public/badges.js'
import {art,voiceTasks} from '../public/ui.js'
import {wav} from '../public/voice.js'
import {defaults,validate} from '../public/model.js'

test('Only confirmed grant draws in production can send a reward title to OpenAI',async()=>{
 const save=global.fetch
 let calls=0,paused=false,exhaust=false
 const opts={name:'Bike ride',key:'test',production:true,now:Date.parse('2026-12-15'),confirmed:true,
  rpc:async({op})=>{if(op==='pause')paused=true;return {reserved:!paused}}}
 global.fetch=async(url,request)=>{
  calls++
  const body=JSON.parse(request.body)
  assert.equal(url,'https://api.openai.com/v1/images/generations')
  assert.equal(body.n,3)
  assert.equal(body.output_format,'jpeg')
  assert.ok(body.prompt.endsWith('"Bike ride"'))
  assert.ok(!request.body.includes('secret-fixture'))
  if(exhaust)return {ok:false,status:429,json:async()=>({error:{code:'credit_balance_exhausted'}})}
  return {ok:true,json:async()=>({data:Array(3).fill({b64_json:'/9j/AA=='})})}
 }
 try{
  for(const fields of [{confirmed:false},{production:false},{key:null},{now:Date.parse('2027-01-11T20:07:25Z')},{rpc:async()=>({limited:true})}]){
   assert.ok((await designReward({...opts,...fields})).reason)
  }
  assert.equal(calls,0)
  assert.equal((await designReward({...opts,photo:'secret-fixture'})).images.length,3)
  exhaust=true
  assert.equal((await designReward(opts)).reason,'paused')
  assert.ok(paused)
  assert.equal((await designReward(opts)).reason,'paused')
  assert.equal(calls,2)
 }finally{global.fetch=save}
})
test('Fallback badges only accept safe artwork',()=>{
 const key=fallbackIcon('نركب دراجة')
 assert.ok(isBadge(key))
 assert.match(art(key),/generated-badge/)
 assert.equal(fallbackIcon('نبحث عن الكنز'),'treasure')
 const c=defaults()
 c.rewards[0].icon=key;validate(c)
 c.rewards[0].icon='badge-2-1-<script>-x'
 assert.throws(()=>validate(c))
})
test('Voice samples are private, bounded, encrypted and playable as mono WAV',async()=>{
 const env={...process.env},save=global.fetch
 process.env.SUPABASE_URL='https://mock.invalid'
 process.env.SUPABASE_PUBLISHABLE_KEY='test'
 process.env.HAMOOD_SERVER_KEY='1'.repeat(64)
 delete process.env.VERCEL
 try{
  const handler=(await import('../api/day.js?voice-test')).default
  let role='adult',clip
  global.fetch=async(url,opts)=>{
   const {p}=JSON.parse(opts.body)
   if(p.op==='create')clip=p.clip
   return {ok:true,json:async()=>({role,session:'s',me:{fid:'f'},clip})}
  }
  const data=Buffer.alloc(640000,25),pcm=data.toString('base64'),id=crypto.randomUUID()
  const req=async fields=>{
   const headers={host:'test',cookie:'hamood=test',origin:'http://test','x-day':'1','content-type':'application/json'}
   const res={statusCode:200,setHeader(){},end(b){this.body=JSON.parse(b)}}
   await handler({headers,method:'POST',url:'/api/day',body:{op:'voice',session:'s',id,...fields}},res)
   return res
  }
  const create={action:'create',label:'Task',points:3,pcm}
  role='child'
  assert.equal((await req(create)).statusCode,403)
  role='adult'
  assert.equal((await req({...create,points:6})).statusCode,400)
  assert.equal((await req({...create,pcm:'short'})).statusCode,400)
  assert.equal((await req(create)).statusCode,200)
  assert.ok(clip.box&&!clip.box.includes(data.toString('hex')))
  role='child'
  assert.equal((await req({action:'listen'})).body.pcm,pcm)
  const wavBytes=Buffer.from(await wav(data).arrayBuffer())
  assert.equal(wavBytes.readUInt32LE(24),16000)
  assert.ok(wavBytes.subarray(44).equals(data))
  const s={voices:[{id,label:'Task',revision:2,points:3,status:'pending'}]}
  assert.doesNotMatch(voiceTasks(s),/approveTask/)
  assert.match(voiceTasks(s,true),/approveTask/)
 }finally{global.fetch=save;process.env=env}
})
