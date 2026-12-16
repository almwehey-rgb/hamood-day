import test from 'node:test'
import assert from 'node:assert/strict'
import {sheets,sceneKey,panelMarkup} from '../public/story-art.js'
import {drawSheet,artUsage,pagePrompt} from '../lib/story-art.js'
import {openPicture} from '../lib/art.js'
import {grantEnd} from '../lib/bedtime-story.js'
import {sceneAt,seriesId} from '../public/series.js'

const route=name=>Object.fromEntries(['after','challenge','resultA','resultB','last','endA','endB'].map(key=>[key,name+'.'+key]))
const plan={title:'حمّود',start:'start',left:route('left'),right:route('right'),own:route('own')}
const id=crypto.randomUUID()
test('each reachable story moment has its own illustration, plus a separate cover',()=>{
 const keys=new Set()
 for(const first of ['a','b','own'])for(const middle of ['a','b'])for(const last of ['a','b']){
  const path=[first,middle,last]
  for(let step=1;step<=6;step++){
   const key=sceneKey(step,path)
   assert.equal(sceneAt(plan,step,path).text,key)
   const sheet=sheets.findIndex(s=>s.includes(key))
   assert.ok(sheet>=0&&pagePrompt(plan,sheet).includes(key))
   assert.ok(panelMarkup(id,{[sheet]:true},key).includes('sheet='+sheet))
   keys.add(key)
  }
 }
 assert.equal(keys.size,22)
 assert.equal(new Set(sheets.flat()).size,24)
 assert.equal(panelMarkup(id,{},'cover'),'')
 assert.equal(panelMarkup('" onload="',{0:true},'cover'),'')
 assert.ok(panelMarkup(id,{0:true},'cover').includes('q0'))
})
function input(){
 const data={aiBooks:[{id,story:['📚',plan.title,{kind:seriesId,plan}]}],photo:'private-photo'}
 const calls=[]
 const jpg=Buffer.concat([Buffer.from([255,216]),Buffer.alloc(200,1),Buffer.from([255,217])])
 return {state:{role:'adult',owner:true,session:'session',data,me:{fid:'test'}},source:()=>'test-art',gateway:'a'.repeat(64),
 body:{session:'session',grantOnly:true,book:id,sheet:0,claim:crypto.randomUUID(),idea:'private-idea'},
 production:true,now:grantEnd-500000,key:'fake',calls,jpg,
 picture:async data=>{calls.push(data);return data.op==='reserve'?{reserved:true}:{ready:true}},
 request:async(url,opts)=>{calls.push(JSON.parse(opts.body));return Response.json({data:[{b64_json:jpg.toString('base64')}]})}}
}
test('only saved story and illustration go to image model, result sealed for this family and panel',async()=>{
 const a=input()
 assert.ok((await drawSheet(a)).ready)
 const [reserve,request,save]=a.calls
 assert.equal(reserve.op,'reserve')
 assert.doesNotMatch(JSON.stringify(request),/private-|session/)
 assert.equal(request.n,1)
 assert.equal(save.op,'save')
 assert.deepEqual(openPicture(save.sealed,a.gateway,artUsage(id,0)),a.jpg)
 assert.throws(()=>openPicture(save.sealed,a.gateway,artUsage(id,1)))
})
test('authorization, expiry, paused, missing consent and completed sheets prevent image charges',async()=>{
 for(const state of [{owner:false},{role:'child'},{demo:true},{session:'wrong'}]){
  const a=input()
  await assert.rejects(drawSheet({...a,state:{...a.state,...state}}),/FORBIDDEN/)
  assert.equal(a.calls.length,0)
 }
 for(const patch of [{now:grantEnd},{key:null},{production:false},{paused:true},{saved:true},{grantOnly:false}]){
  const a=input()
  if(patch.paused)a.state.data.storyQuota={paused:true}
  if(patch.saved)a.state.data.aiBooks[0].story[2].art={0:true}
  if(patch.grantOnly===false)a.body.grantOnly=false
  await drawSheet({...a,...patch})
  assert.equal(a.calls.length,0)
 }
})
test('concurrent request is blocked, exhaustion pauses without retry',async()=>{
 const a=input()
 assert.equal((await drawSheet({...a,picture:async()=>({busy:true})})).reason,'artBusy')
 assert.equal(a.calls.length,0)
 let count=0
 const result=await drawSheet({...a,request:async()=>{count++;return Response.json({error:{code:'credit_balance_exhausted'}},{status:429})}})
 assert.equal(result.reason,'storyPaused')
 assert.equal(count,1)
 assert.deepEqual(a.calls.map(c=>c.op),['reserve','pause'])
})
