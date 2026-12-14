import test from 'node:test'
import assert from 'node:assert/strict'
import {designReward} from '../lib/reward-design.js'
import {fallbackIcon,isBadge} from '../public/badges.js'
import {art,voiceTasks} from '../public/ui.js'
import {wav} from '../public/voice.js'
import {defaults,validate} from '../public/model.js'

test('Design generation refuses unknown and nonzero pricing and accepts safe artwork only',async()=>{
 const save=global.fetch
 let price=null,calls=0
 global.fetch=async(url,opts)=>{
  if(url.endsWith('/models'))return {ok:true,json:async()=>({data:[{type:'language',id:'nvidia/nemotron-3.5-lightning-free',pricing:price}]})}
  calls++
  const body=JSON.parse(opts.body)
  assert.ok(body.model.endsWith('-free'))
  assert.deepEqual(JSON.parse(body.messages[1].content),{name:'Bike ride'})
  return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({palette:1,layout:2,main:'🚲',extra:'⭐'})}}]})}
 }
 try{
  for(price of [null,{input:'0',output:'1'},{input:'0',output:'0',image:'0.1'}])assert.equal(await designReward('Bike ride','test'),null)
  assert.equal(calls,0)
  price={input:'0',output:'0'}
  const key=await designReward('Bike ride','test')
  assert.match(art(key),/generated-badge/)
  assert.equal(fallbackIcon('نبحث عن الكنز'),'treasure')
  assert.ok(isBadge(fallbackIcon('نركب دراجة')))
  const c=defaults()
  c.rewards[0].icon=key;validate(c)
  c.rewards[0].icon='badge-2-1-<script>-x'
  assert.throws(()=>validate(c))
 }finally{global.fetch=save}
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
