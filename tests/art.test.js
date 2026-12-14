import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {family} from '../public/model.js'

test('Private artwork requires a session, owner activation and an authentic key',async()=>{
 const savedFetch=global.fetch
 const env={...process.env}
 process.env.SUPABASE_URL='https://example.invalid'
 process.env.HAMOOD_SERVER_KEY='test'
 process.env.SUPABASE_PUBLISHABLE_KEY='test'
 delete process.env.VERCEL
 const handler=(await import('../api/day.js?art-test')).default
 let data=family('example','example'),role='adult',owner=false
 global.fetch=async(url,init)=>{
  const {p}=JSON.parse(init.body)
  if(p.op==='prepare')data=p.data
  return {ok:true,json:async()=>structuredClone({role,owner,session:'s',me:{fid:'mock-family'},data,rev:1})}
 }
 async function request(body,hasSession=true,image='kick'){
  const headers={host:'test',cookie:hasSession?'hamood=test':'',origin:'http://test','x-day':'1','content-type':'application/json'}
  const req={headers,method:body?'POST':'GET',body,url:'/api/day?image='+image}
  const res={statusCode:200,setHeader(){},end(b){this.body=b}}
  await handler(req,res)
  return res
 }
 try{
  assert.equal((await request(null,false)).statusCode,401)
  assert.equal((await request(null,false,'feelings')).statusCode,401)
  assert.equal((await request(null)).statusCode,403)
  const bad={op:'enableArt',session:'s',key:'0'.repeat(64)}
  assert.equal((await request(bad)).statusCode,403)
  owner=true
  assert.equal((await request(bad)).statusCode,400)
  const jpeg=Buffer.concat([Buffer.from('ffd8','hex'),Buffer.alloc(200,1),Buffer.from('ffd9','hex')])
  const photo={op:'photo',session:'s',version:data.version,jpeg:jpeg.toString('base64')}
  role='child';owner=false
  assert.equal((await request(photo)).statusCode,403)
  assert.equal((await request(null,true,'photo')).statusCode,403)
  role='adult'
  assert.equal((await request({...photo,jpeg:'not jpeg'})).statusCode,400)
  assert.equal((await request(photo)).statusCode,200)
  assert.equal((await request(photo)).statusCode,400)
  assert.equal(data.profile.avatar,4)
  assert.ok(data.photo.box&&!JSON.stringify(data).includes(photo.jpeg))
  for(role of ['adult','child']){
   assert.ok((await request(null,true,'photo')).body.equals(jpeg))
   const view=JSON.parse((await request({op:'read'})).body)
   assert.equal(view.hasPhoto,true)
   assert.equal(view.data.photo,undefined)
  }
  role='adult';owner=true
  assert.equal((await request({...photo,version:data.version,remove:true})).statusCode,200)
  assert.equal(data.profile.avatar,0)
  assert.equal((await request(null,true,'photo')).statusCode,403)
  if(!existsSync('private/hamood-family.key'))return
  const key=readFileSync('private/hamood-family.key','utf8')
  assert.equal((await request({...bad,key})).statusCode,200)
  for(role of ['adult','child']){
   const state=await request({op:'read'})
   assert.equal(JSON.parse(state.body).hasArt,true)
   assert.ok(!state.body.includes(key))
   const art=await request(null)
   assert.ok(Buffer.isBuffer(art.body)&&art.body.equals(readFileSync('private/kick.png')))
   const sheet=(await request(null,true,'feelings')).body
   assert.equal(sheet.readUInt32BE(16),sheet.readUInt32BE(20))
  }
  data=family('another','family')
  assert.equal((await request(null,true,'feelings')).statusCode,403)
  assert.equal((await request(null)).statusCode,403)
 }finally{global.fetch=savedFetch;process.env=env}
})
