import test from 'node:test'
import assert from 'node:assert/strict'
import {generateStory,grantEnd,parseStory} from '../lib/bedtime-story.js'
import {childView,family} from '../public/model.js'

const now=Date.parse('2026-12-16T09:00:00Z')
const book={title:'حَمّود والضوء',pages:Array.from({length:9},(_,i)=>'قال فلفول لحمّود يا هلا '+i)}
const complete=b=>({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(b)}]}]})
function withCatalog(generate,models=['gpt-5.4-mini']){
 return async (url,init)=>url==='https://api.openai.com/v1/models'
  ?Response.json({data:models.map(id=>({id}))}):generate(url,init)
}
function setup(){
 const state={data:family('Private','KidName'),owner:true,role:'adult',rev:8,session:'test'}
 state.data.published=true
 const body={rid:crypto.randomUUID(),session:'test',grantOnly:true,value:1,extra:'Private note'}
 const calls=[],requests=[]
 const rpc=async(op,args)=>{
  calls.push(op)
  if(op==='read')return structuredClone(state)
  assert.equal(args.rev,state.rev)
  state.data=args.data;state.rev++
  return {ok:true}
 }
 const request=async(url,init)=>{
  requests.push({url,data:JSON.parse(init.body)})
  return Response.json(complete(book))
 }
 return {state,body,key:'fake',rpc,request:withCatalog(request),now,production:true,requests,calls}
}
test('no external calls from children, nonowners, demo, expired grants, unconfirmed billing or over-limit accounts',async()=>{
 for(const change of [{role:'child'},{owner:false},{demo:true},{session:'other'}]){
  const a=setup()
  Object.assign(a.state,change)
  await assert.rejects(generateStory(a),/FORBIDDEN/)
  assert.deepEqual(a.calls,[]);assert.deepEqual(a.requests,[])
 }
 for(const patch of [{now:grantEnd-20000},{production:false},{key:null},{quota:{paused:true}},{quota:{at:now}},{quota:{day:'2026-12-16',count:6}},{consent:false}]){
  const a=setup()
  a.state.data.storyQuota=patch.quota
  a.body.grantOnly=patch.consent??true
  assert.ok((await generateStory({...a,...patch})).reason)
  assert.deepEqual(a.calls,[]);assert.deepEqual(a.requests,[])
 }
})
test('one fixed-value call saves to the parents only and tolerates simultaneous edits',async()=>{
 const a=setup()
 const rpc=a.rpc
 let retry=true
 a.rpc=async(op,args)=>{
  if(op==='prepare'&&retry){
   retry=false
   a.state.data.note='new'
   a.state.rev++
   throw Error('RETRY')
  }
  return rpc(op,args)
 }
 a.state.data.aiBooks=Array.from({length:12},(_,n)=>({id:String(n)}))
 const out=await generateStory(a)
 assert.ok(out.saved)
 assert.equal(a.requests.length,1)
 const [{url,data}]=a.requests
 assert.equal(data.store,false)
 assert.equal(data.model,'gpt-5.4-mini')
 assert.equal(data.reasoning,undefined)
 assert.equal(url,'https://api.openai.com/v1/responses')
 assert.doesNotMatch(JSON.stringify(data),/Private|KidName/)
 assert.equal(a.state.data.note,'new')
 assert.equal(a.state.data.aiBooks.length,12)
 assert.deepEqual(a.state.data.aiBooks[0].story,['🌙',book.title,...book.pages])
 const child=childView(a.state.data,now)
 assert.equal(child.aiBooks,undefined)
 assert.equal(child.storyQuota,undefined)
 assert.equal((await generateStory({...a,now:now+60000})).reason,'storyLimit')
 assert.equal(a.requests.length,1)
})
test('no regeneration for duplicate claims, failed balance or uncertain delivery',async()=>{
 const a=setup()
 const duplicate=await generateStory({...a,rpc:async()=>({ok:true,duplicate:true})})
 assert.equal(duplicate.reason,'storyLimit')
 assert.equal(a.requests.length,0)
 let sent=0
 const request=async()=>{sent++;return Response.json({error:{code:'credit_balance_exhausted'}},{status:429})}
 assert.equal((await generateStory({...a,request:withCatalog(request)})).reason,'storyPaused')
 assert.equal(a.state.data.storyQuota.paused,true)
 assert.equal(sent,1)
 const b=setup()
 assert.equal((await generateStory({...b,request:withCatalog(async()=>{sent++;throw Error('timeout')})})).reason,'storyFailed')
 assert.equal(sent,2)
})
test('incomplete, malformed or unsafe HTML is never displayed as a book',()=>{
 assert.equal(parseStory({...complete(book),status:'incomplete'}),null)
 assert.equal(parseStory(complete({...book,title:'حمود <script>'})),null)
 assert.equal(parseStory(complete({...book,pages:['واحد']})),null)
 assert.equal(parseStory(complete({...book,pages:[...book.pages,'https://example.com/قصة']})),null)
})

test('Arabic titles with kashida or the hero named only in the text keep all pages',()=>{
 const a=complete({...book,title:'حمّـود والليل'})
 assert.equal(parseStory(a)[1],'حمّـود والليل')
 const b=complete({...book,title:'سوق الفقاعات'})
 assert.equal(parseStory(b)[1],'حمّود في سوق الفقاعات')
 b.output[0].content.push({type:'refusal'})
 assert.equal(parseStory(b),null)
 assert.equal(parseStory(complete({...book,title:'قصة',pages:book.pages.map((_,i)=>'سلام '+i)})),null)
})

test('check project model access before reserving or sending any story',async()=>{
 const a=setup()
 const request=withCatalog(a.request,['audio-only','other-model'])
 assert.equal((await generateStory({...a,request})).reason,'storyAccess')
 assert.deepEqual(a.calls,[])
 assert.equal(a.requests.length,0)
 const available=withCatalog(a.request,['gpt-4.1-mini'])
 assert.equal((await generateStory({...a,request:available})).saved,true)
 assert.equal(a.requests.length,1)
 assert.equal(a.requests[0].data.model,'gpt-4.1-mini')
})
