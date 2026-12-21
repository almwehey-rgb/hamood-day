import test from 'node:test'
import assert from 'node:assert/strict'
import {generateStory,grantEnd,parseStory,qualityScore,repeatedStory} from '../lib/bedtime-story.js'
import {childView,family} from '../public/model.js'

const now=Date.parse('2026-12-16T09:00:00Z')
import {sceneAt,seriesId} from '../public/series.js'
const route=tag=>({
 checkpoint:'رجعت الورقة إلى الفريق '+tag,
 after:'بدأ الفريق '+tag+' بالخطوة اللي اختارها حمّود، ووقف سالم سعد يمّ الخط عشان يشوف وين توصل الكورة.',
 challenge:'طارت ورقة النتيجة مع الهوا صوب الكرسي البعيد. ركض سالم سلطان ووقف قبل ما يدوس عليها بالغلط.',
 ask:'شلون نلقطها؟',a:'بشبكة',b:'بسلة',
 resultA:'مسكها سالم سعد بالشبكة بهدوء، وحمّود طلع الورقة منها وحطها يمّ المرمى عشان يسجل الهدف الأخير.',
 resultB:'حطت حصّة السلة تحت الورقة وهي تنزل، وطلعها حمّود منها وحطها يمّ المرمى عشان يسجل الهدف الأخير.',
 last:'ظلّت آخر محاولة للفريق '+tag+'، وقال عمّور إنهم يقدرون يختارون حركة يجرّبونها من عند الخط قبل نهاية اللعب.',
 lastAsk:'شنو تسوي ويا '+tag+'؟',lastA:'تمريرة '+tag,lastB:'صدّة '+tag,
 endA:'فاز '+tag+' بعد التمريرة، وحمّود شال ورقة النتيجة وقال للربع إنهم يقدرون يلعبون مرة ثانية باجر.',
 endB:'صدّها '+tag+' بيده، والربع جمعوا أغراض الملعب وراحوا يشربون الماي وهم يضحكون عن المحاولة الأخيرة اليوم.',
 question:'شنو اللي ساعد رفيجك؟'
})
const book={premise:'تحدّي كورة بين الربع',title:'حمّود وربعه',start:'حمّود مرّرها. سالم سعد نط وسالم سلطان وقف. عمّور قلّد صوت حصّة، وحطوا ورقة النتيجة يمّ المرمى.',ask:'شلون نبدأ؟',a:'نجرب التمريرة',b:'ندحرجها',c:'نرفعها شوي',left:route('الأحمر'),right:route('الأخضر'),own:route('فريق الفكرة')}
const editor={logic:9,choices:9,engagement:9,age:9,language:9,originality:9,value:9,verifiedPaths:12}
const quote=s=>String(s||'عبارة اختبار عند فقد حقل في النص').match(/[\p{L}\p{N}\p{M}]+/gu)?.slice(0,7).join(' ')||''
const auditFor=b=>({hook:quote(b.page1??b.start),turn:quote(b.page3??b.left?.challenge),payoff:quote(b.page5??b.left?.endA),delight:quote(b.page2??b.left?.after),notes:'راجعت النص والانتقال بين المشاهد.'})
const complete=b=>({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({editor,audit:auditFor(b),...b})}]}]})
function withCatalog(generate,models=['gpt-5.4-mini']){
 return async (url,init)=>url==='https://api.openai.com/v1/models'
  ?Response.json({data:models.map(id=>({id}))}):generate(url,init)
}
function setup(){
 const state={data:family('Private','KidName'),owner:true,role:'adult',rev:8,session:'test'}
 state.data.published=true
 const body={rid:crypto.randomUUID(),session:'test',grantOnly:true,editorial:true,value:1,extra:'Private note'}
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
test('no external calls from children, nonowners, demo, expired grants, unconfirmed billing or paused accounts',async()=>{
 for(const change of [{role:'child'},{owner:false},{demo:true},{session:'other'}]){
  const a=setup()
  Object.assign(a.state,change)
  await assert.rejects(generateStory(a),/FORBIDDEN/)
  assert.deepEqual(a.calls,[]);assert.deepEqual(a.requests,[])
 }
 for(const patch of [{now:grantEnd-20000},{production:false},{key:null},{quota:{paused:true}},{consent:false}]){
  const a=setup()
  a.state.data.storyQuota=patch.quota
  a.body.grantOnly=patch.consent??true
  assert.ok((await generateStory({...a,...patch})).reason)
  assert.deepEqual(a.calls,[]);assert.deepEqual(a.requests,[])
 }
})
test('two distinct requests save only the reviewed version and tolerate simultaneous edits',async()=>{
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
 assert.equal(a.requests.length,2)
 const [{url,data},review]=a.requests
 assert.equal(data.text.format.name,'bedtime_draft')
 assert.equal(review.data.text.format.name,'bedtime_story')
 assert.notEqual(data.instructions,review.data.instructions)
 assert.deepEqual(JSON.parse(review.data.input).مسودة,book)
 assert.equal(review.data.store,false)
 assert.doesNotMatch(JSON.stringify(review.data),/Private|KidName/)
 assert.equal(data.store,false)
 assert.equal(data.model,'gpt-5.4-mini')
 assert.equal(data.reasoning,undefined)
 assert.equal(url,'https://api.openai.com/v1/responses')
 assert.doesNotMatch(JSON.stringify(data),/Private|KidName/)
 assert.equal(a.state.data.note,'new')
 assert.equal(a.state.data.aiBooks.length,12)
 assert.deepEqual(a.state.data.aiBooks[0].story,['📚',book.title,{kind:seriesId,plan:book}])
 const child=childView(a.state.data,now)
 assert.equal(child.aiBooks,undefined)
 assert.equal(child.storyQuota,undefined)
 assert.equal((await generateStory({...a,now:now+60000})).reason,'storyDuplicate')
 assert.equal(a.requests.length,2)
})
test('no regeneration for duplicate claims, failed balance or uncertain delivery',async()=>{
 const a=setup()
 const duplicate=await generateStory({...a,rpc:async()=>({ok:true,duplicate:true})})
 assert.equal(duplicate.reason,'storyDuplicate')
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
 assert.equal(parseStory(complete({...book,own:null})),null)
 assert.equal(parseStory(complete({...book,left:{...book.left,last:'https://example.com/قصة'}})),null)
 assert.equal(parseStory(complete({...book,right:{...book.right,endA:book.left.endA}})),null)
 assert.equal(parseStory(complete({...book,start:'اختفى كل الربع'})),null)
 const refused=complete(book)
 refused.output[0].content.push({type:'refusal'})
 assert.equal(parseStory(refused),null)
})
test('the parent topic goes only into the fixed series request after confirmation',async()=>{
 const a=setup()
 a.body.topic='  لعبة كورة بالفرصة  '
 assert.equal((await generateStory(a)).saved,true)
 const request=a.requests[0].data
 assert.equal(JSON.parse(request.input).موضوع,'لعبة كورة بالفرصة')
 assert.equal(JSON.parse(request.input).سلوك,'انتظار الدور')
 assert.match(request.instructions,/سالم سلطان/)
 assert.match(request.instructions,/النعّالة الطيّارة/)
 const b=setup()
 b.body.topic='http://example.test'
 assert.equal((await generateStory(b)).reason,'storyTopicInvalid')
 assert.equal(b.calls.length,0)
 assert.equal(b.requests.length,0)
})
test('all twelve paths show the chosen first action and route-specific final decision',()=>{
 for(const mid of ['a','b'])for(const last of ['a','b']){
  const outcomes=new Set()
  for(const first of ['a','b','own']){
   const scenes=Array.from({length:6},(_,i)=>sceneAt(book,i+1,[first,mid,last],'اقتراحي'))
   assert.equal(scenes.filter(x=>x.buttons).length,3)
   assert.ok(scenes.every(x=>x.text))
   assert.ok(!scenes.at(-1).idea)
   assert.deepEqual(scenes[0].buttons,[book.a,book.b,book.c])
   assert.equal(scenes.at(-1).ask,'شنو اللي ساعد رفيجك؟')
   const route=book[{a:'left',b:'right',own:'own'}[first]]
   assert.deepEqual(scenes[4].buttons,[route.lastA,route.lastB])
   assert.equal(scenes[4].ask,route.lastAsk)
   assert.equal(scenes[3].text,mid==='a'?route.resultA:route.resultB)
   outcomes.add(scenes.at(-1).text)
  }
  assert.equal(outcomes.size,3)
 }
})

test('check project model access before reserving or sending any story',async()=>{
 const a=setup()
 const request=withCatalog(a.request,['audio-only','other-model'])
 assert.equal((await generateStory({...a,request})).reason,'storyAccess')
 assert.deepEqual(a.calls,[])
 assert.equal(a.requests.length,0)
 const available=withCatalog(a.request,['gpt-4.1-mini'])
 assert.equal((await generateStory({...a,request:available})).saved,true)
 assert.equal(a.requests.length,2)
 assert.equal(a.requests[0].data.model,'gpt-4.1-mini')
})

test('dialogue questions, quoted reflection and dialect spelling do not discard a complete book',async()=>{
 const a=setup(),draft=structuredClone(book)
 draft.start='حمّود ويا سالم سعد وسالم سلطان. عمّور يقلّد حصّه، ويحاول يمشي معاهم صوب الملعب قبل لا يبدون.'
 draft.left.question='«شنو اللي ساعد رفيجك؟»'
 draft.left.endA='قال عمّور «وين راحت الكورة؟» وضحك الفريق الأحمر، وجمعوا كل الأغراض قبل لا يرجعون بيوتهم بهدوء.\nشنو اللي ساعد رفيجك؟'
 draft.right.question='شتسوي مكانه? وليش؟'
 draft.right.a='١'
 draft.right.b='٢'
 let sent=0
 const request=withCatalog(async()=>{sent++;return Response.json(complete(draft))})
 const result=await generateStory({...a,request})
 assert.equal(sent,2)
 assert.equal(result.saved,true)
 const {plan}=a.state.data.aiBooks[0].story[2]
 assert.equal(plan.left.question,book.left.question)
 assert.equal(plan.left.endA,'قال عمّور «وين راحت الكورة؟» وضحك الفريق الأحمر، وجمعوا كل الأغراض قبل لا يرجعون بيوتهم بهدوء.')
 assert.equal(plan.right.question,'شتسوي مكانه؟')
 assert.equal(plan.right.a,'١')
})
test('validation identifies the rule without including any story content',()=>{
 for(const [patch,code] of [
  [{left:{...book.left,ask:'رابط https://example.com'}},'unsafe_ask'],
  [{right:{...book.right,resultB:''}},'length_resultB'],
  [{right:{...book.right,endB:book.left.endB}},'first_choice'],
  [{own:{...book.own,endB:book.own.endA}},'last_choice'],
  [{start:'ولا أحد وصل'},'cast'],
  [{c:book.a},'choices'],
  [{right:{...book.right,lastB:book.right.lastA}},'final_choices'],
  [{left:{...book.left,last:book.left.after}},'repeated_scene']
 ]){
  const reasons=[]
  assert.equal(parseStory(complete({...book,...patch}),x=>reasons.push(x)),null)
  assert.deepEqual(reasons,[code])
 }
})
test('a rejected response does not retry, replace saved books or reuse a generation ID',async()=>{
 const a=setup(),saved=[{id:'already-saved'}]
 a.state.data.aiBooks=saved
 let sent=0
 const request=withCatalog(async()=>{sent++;return Response.json(complete({...book,own:null}))})
 assert.equal((await generateStory({...a,request})).reason,'storyFormat')
 assert.equal((await generateStory({...a,request,now:now+60000})).reason,'storyDuplicate')
 assert.equal(sent,1)
 assert.deepEqual(a.state.data.aiBooks,saved)
 assert.equal(a.state.data.storyQuota.rid,a.body.rid)
})

test('new requests ignore old daily caps and cooldowns, even after failures',async()=>{
 const a=setup()
 a.state.data.storyQuota={day:'2026-12-16',count:6,at:now,scene:0,rid:crypto.randomUUID()}
 const failed=withCatalog(async()=>Response.json(complete({...book,own:null})))
 assert.equal((await generateStory({...a,request:failed})).reason,'storyFormat')
 for(let i=0;i<8;i++){
  a.body.rid=crypto.randomUUID()
  const variant={...book,title:'حمود والمغامرة '+i}
  const request=withCatalog(async(url,init)=>{a.requests.push({url,data:JSON.parse(init.body)});return Response.json(complete(variant))})
  assert.equal((await generateStory({...a,request})).saved,true)
  assert.equal((await generateStory(a)).reason,'storyDuplicate')
 }
 assert.equal(a.requests.length,16)
 assert.equal(a.state.data.aiBooks.length,8)
 assert.deepEqual(Object.keys(a.state.data.storyQuota).sort(),['rid','scene'])
})

test('credit exhaustion stops further requests, unlike ordinary provider throttling',async()=>{
 for(const [status,error,paused] of [
  [429,{type:'credit_balance_exhausted'},true],
  [429,{code:'insufficient_quota'},true],
  [402,{},true],
  [429,{code:'rate_limit_exceeded'},false]
 ]){
  const a=setup()
  const request=withCatalog(async()=>Response.json({error},{status}))
  const first=await generateStory({...a,request})
  assert.equal(first.reason,paused?'storyPaused':'storyRate')
  a.body.rid=crypto.randomUUID()
  const next=await generateStory(a)
  assert.equal(paused?next.reason:next.saved,paused?'storyPaused':true)
  assert.equal(a.requests.length,paused?0:2)
 }
})


test('legacy saved books keep their original two choices, personal idea and shared final question',()=>{
 const legacy=structuredClone(book)
 delete legacy.c
 legacy.lastAsk='شنو الخطوة الأخيرة؟';legacy.lastA='نمرر';legacy.lastB='نصوب'
 for(const r of [legacy.left,legacy.right,legacy.own]){
  delete r.lastAsk;delete r.lastA;delete r.lastB
 }
 assert.deepEqual(sceneAt(legacy,1,[]).buttons,[legacy.a,legacy.b])
 assert.equal(sceneAt(legacy,2,['own'],'فكرة خاصة').idea,'فكرة خاصة')
 assert.deepEqual(sceneAt(legacy,5,['own','b']).buttons,[legacy.lastA,legacy.lastB])
})
test('the new generator rejects a missing third choice, repeated final outcomes across routes, and absent checkpoint',()=>{
 const noThird=structuredClone(book);delete noThird.c
 const noCheckpoint=structuredClone(book);delete noCheckpoint.left.checkpoint
 for(const plan of [noThird,noCheckpoint,{...book,right:{...book.right,endA:book.left.endB}}]){
  assert.equal(parseStory(complete(plan)),null)
 }
})

test('editorial quality gate rejects thin scenes, leaked instructions, closed questions and weak or incomplete reviews',()=>{
 const bad=[
  [{left:{...book.left,challenge:'العقدة تحتاج حل.'}},'thin_scene'],
  [{left:{...book.left,endA:'إذا اختاروا نرفع مرة ثانية قال حمود خل نرفع مع بعض وبعدين يلعبون بالساحة'}},'editorial_meta'],
  [{start:book.start+' الأسماء الخمسة حاضرة.'},'editorial_meta'],
  [{left:{...book.left,question:'هل شفت شلون لعبوا؟'}},'closed_reflection'],
  [{editor:{...editor,logic:7}},'editorial_quality'],
  [{editor:{...editor,engagement:8}},'editorial_quality'],
  [{editor:{...editor,verifiedPaths:11}},'editorial_quality'],
  [{editor:{...editor,logic:11}},'editorial_quality']
 ]
 for(const [patch,code] of bad){
  const reasons=[]
  assert.equal(parseStory(complete({...book,...patch}),r=>reasons.push(r)),null)
  assert.deepEqual(reasons,[code])
 }
 assert.equal(parseStory(complete({...book,editor:{...editor,logic:10,engagement:8}})),null)
 assert.equal(parseStory(complete({...book,editor:{...editor,logic:10}}))[2].plan.editor,undefined)
})
test('a coherent story need not list all five friends by name',()=>{
 const lean=structuredClone(book)
 lean.start='حمّود كان يلعب ويا سالم سعد في الحوش، وطيّر الهوا ورقة النتيجة قبل المباراة الأخيرة.'
 assert.ok(parseStory(complete(lean)))
})


test('older clients that did not consent to a second request are blocked before any calls',async()=>{
 const a=setup();delete a.body.editorial
 assert.equal((await generateStory(a)).reason,'storyUpdateRequired')
 assert.equal(a.requests.length,0)
 assert.equal(a.calls.length,0)
})
test('review failure never saves the draft or sends a third request',async()=>{
 for(const edit of [
  ()=>Response.json({error:{code:'insufficient_quota'}},{status:429}),
  ()=>Response.json(complete({...book,editor:{...editor,logic:7}})),
  ()=>Response.json(complete({...book,left:null})),
  ()=>{throw Error('timeout')}
 ]){
  const a=setup();let sent=0
  const saved=[{id:'prior'}];a.state.data.aiBooks=saved
  const request=withCatalog(async()=>++sent===1?Response.json(complete(book)):edit())
  const out=await generateStory({...a,request})
  assert.ok(out.reason)
  assert.equal(sent,2)
  assert.deepEqual(a.state.data.aiBooks,saved)
 }
})
test('editor gets clean draft and can replace a weak author result before saving',async()=>{
 const a=setup();let sent=0
 const weak={...book,start:'حمّود بدأ اللعبة.'}
 const improved={...book,title:'حمود والمباراة الثانية'}
 const request=withCatalog(async(url,init)=>{
  sent++;const payload=JSON.parse(init.body)
  if(sent===1)return Response.json(complete({...weak,editor:{...editor,logic:1}}))
  assert.equal(JSON.parse(payload.input).مسودة.start,weak.start)
  assert.equal(JSON.parse(payload.input).مسودة.editor,undefined)
  return Response.json(complete(improved))
 })
 const out=await generateStory({...a,request})
 assert.equal(out.saved,true)
 assert.equal(out.story[1],improved.title)
 assert.equal(sent,2)
})
test('weighted editorial threshold and local recent-story memory',async()=>{
 assert.equal(qualityScore(editor),90)
 assert.equal(qualityScore({...editor,logic:10}),92.5)
 const story=['📚',book.title,{kind:seriesId,plan:book}]
 assert.equal(repeatedStory(story,[{story}]),true)
 assert.equal(repeatedStory(story,[{story:['📚','حمود والسلحفاة']}]),false)
 const a=setup()
 a.state.data.aiBooks=[{id:'prior',story}]
 assert.equal((await generateStory(a)).reason,'storyRepeat')
 assert.equal(a.state.data.aiBooks.length,1)
 assert.equal(a.requests.length,2)
 assert.doesNotMatch(JSON.stringify(a.requests[0].data.input),/حمّود وربعه/)
})
test('if account scope changes or grant pauses after draft, skip the editor',async()=>{
 for(const patch of [{session:'other'},{paused:true}]){
  const a=setup();let sent=0
  const request=withCatalog(async()=>{
   sent++
   if(patch.session)a.state.session=patch.session
   if(patch.paused)a.state.data.storyQuota.paused=true
   return Response.json(complete(book))
  })
  assert.ok((await generateStory({...a,request})).reason)
  assert.equal(sent,1)
  assert.equal(a.state.data.aiBooks?.length||0,0)
 }
})

test('the two free edited books have eight complete six-scene reading paths each',async()=>{
 const {adventures}=await import('../public/salem.js')
 const {bedtimeBooks}=await import('../public/bedtime-books.js')
 for(const id of ['turtle-tota','grandpa-sail']){
  const book=adventures.find(b=>b.id===id)
  assert.ok(book?.textOnly)
  assert.ok(!bedtimeBooks({aiBooks:[]}).some(b=>b.id===id))
  const paths=[]
  function walk(key,history,choices){
   assert.ok(!history.includes(key),'cycle in a reading path')
   const scene=book.scenes[key]
   assert.ok(scene?.title&&scene.text?.trim(),'missing scene')
   const next=[...history,key]
   if(scene.choices){
    assert.ok(scene.ask)
    assert.equal(scene.choices.length,2)
    assert.notEqual(scene.choices[0][0],scene.choices[1][0])
    for(const [,target] of scene.choices)walk(target,next,choices+1)
   }else if(scene.next)walk(scene.next,next,choices)
   else{
    assert.ok(scene.ask)
    assert.equal(next.length,book.length)
    assert.equal(choices,3)
    paths.push(next)
   }
  }
  walk('start',[],0)
  assert.equal(paths.length,8)
 }
})

test('writer timeout stops before the editor; editor timeout never causes a third request',async()=>{
 for(const stage of [1,2]){
  const a=setup();let sent=0
  const saved=[{id:'prior'}];a.state.data.aiBooks=saved
  const request=withCatalog(async()=>{if(++sent===stage)throw new DOMException('deadline','TimeoutError');return Response.json(complete(book))})
  assert.equal((await generateStory({...a,request})).reason,'storyTimeout')
  assert.equal(sent,stage)
  assert.deepEqual(a.state.data.aiBooks,saved)
 }
})

test('genre and optional values are localized, diversified and preserve previous option IDs',async()=>{
 const {genres,lessons,lessonOptions,lessonGroups}=await import('../public/series.js')
 assert.equal(genres.length,17)
 assert.equal(lessons.length,48)
 assert.equal(new Set(genres.map(g=>g.id)).size,17)
 assert.equal(lessons[1],'انتظار الدور')
 assert.equal(lessons[11],'اللطف')
 assert.match(lessons[0],/للمتعة/)
 for(const genre of genres.slice(1)){
  assert.ok(genre.ar&&genre.en&&genre.seeds.length>=3)
 }
 assert.ok(lessonOptions.every(([ar,en,g])=>ar&&en&&lessonGroups.some(([id])=>id===g)))
 const {readFile}=await import('node:fs/promises')
 const markup=await readFile(new URL('../public/family-days.js',import.meta.url),'utf8')
 assert.match(markup,/name="genre"/)
 assert.match(markup,/name="customLesson"/)
 assert.match(markup,/<optgroup/)
 assert.match(markup,/lessonOptions\.map/)
})

test('genre without a lesson creates an appropriate premise and uses the same preferences in review',async()=>{
 const a=setup();Object.assign(a.body,{genre:'space',value:0,topic:''})
 assert.ok((await generateStory(a)).saved)
 assert.equal(a.requests.length,2)
 const writer=JSON.parse(a.requests[0].data.input)
 const reviewer=JSON.parse(a.requests[1].data.input)
 assert.match(writer.نوع,/الفضاء/)
 assert.match(writer.موضوع,/فضائي|كوكب/)
 assert.match(writer.سلوك,/للمتعة/)
 for(const key of ['نوع','موضوع','سلوك'])assert.equal(reviewer[key],writer[key])
 assert.match(a.requests[0].data.instructions,/لا تعِد صياغة كل موضوع كدرس/)
})

test('explicit topic and custom value override suggestions in both stages',async()=>{
 const a=setup();Object.assign(a.body,{genre:'comedy',value:7,topic:'عرض دمى مضحك',customLesson:'التعبير عن الرأي بثقة'})
 assert.ok((await generateStory(a)).saved)
 for(const {data} of a.requests){
  const prefs=JSON.parse(data.input)
  assert.match(prefs.نوع,/كوميديا/)
  assert.equal(prefs.موضوع,'عرض دمى مضحك')
  assert.equal(prefs.سلوك,'التعبير عن الرأي بثقة')
 }
})

test('invalid genre and custom value are rejected without a model request',async()=>{
 for(const patch of [{genre:'unknown'},{customLesson:'https://example.com'},{customLesson:'أ'.repeat(81)},{customLesson:{bad:true}}]){
  const a=setup();Object.assign(a.body,patch)
  assert.equal((await generateStory(a)).reason,'storyOptionsInvalid')
  assert.equal(a.requests.length,0)
  assert.equal(a.calls.length,0)
 }
})

const linearBook={
 title:'حمّود والكورة المستديرة',
 premise:'حمّود يلاحظ أن طرف الكورة الورقية بارز؛ يسويها مستديرة مرة ثانية ثم يجربها على خط مستقيم.',
 page1:'حمّود حط صندوقًا صغيرًا عند الجدار وقال حق سالم سعد «هذا المرمى اليوم». لف ورقة على شكل كورة وحطها عند خط رسمه بالطبشور على الأرض، وابتسم وهو ينتظر أول محاولة.',
 page2:'دحرج حمّود الكورة فمشت شوي وبعدين لفت صوب الكرسي. سالم سعد قال له «شكلها تبي تقعد». ضحك حمّود، ولاحظ إن طرف الورقة طالع من الكورة مثل لسان صغير.',
 page3:'جرّب حمّود يدحرجها على صوب ثاني، لكن الطرف نفسه لمس الأرض أول. مالت الكورة مرة ثانية، فقعد يم سالم سعد وحطها على كفه عشان يشوف شكلها من كل صوب.',
 page4:'قال سالم سعد «إذا لفيناها من هالطرف يمكن تصير عدلة». جرّب حمّود يضغط الورقة من غير ما يغير حجمها، لكن طرف صغير ثاني طلع، ففكر يرجع يفردها مرة ثانية.',
 page5:'فرد حمّود الورقة على الطاولة ورجع لفها بهدوء، وطوى الطرف جواها. لما دحرجها على الخط مشت مستقيمة ووقفت داخل الصندوق. سالم سعد صفق له وهو يضحك من الكرسي.',
 page6:'لعبوا ثلاث محاولات وبعدها حط حمّود الكورة داخل الصندوق وقال «الحين نامي، باجر عندنا بطولة». سالم سعد قال «بس لا تنامين على الكرسي!» وضحكوا وهم يجمعون الورق قبل العشا.',
 question:'ليش كانت الكورة تلف قبل ما يطوي حمّود الطرف؟'
}
test('linear story uses two dedicated requests, retains a parent-only numeric review, and preserves continuity pages',async()=>{
 const {linearSeriesId}=await import('../public/series.js')
 const a=setup();a.body.format='linear';let sent=0
 const report={...editor,verifiedPaths:1}
 a.request=withCatalog(async(url,init)=>{
  const payload=JSON.parse(init.body);sent++
  assert.equal(payload.text.format.name,sent===1?'bedtime_linear_draft':'bedtime_linear_story')
  if(sent===2)assert.deepEqual(JSON.parse(payload.input).مسودة,linearBook)
  return Response.json(complete({...linearBook,editor:report}))
 })
 const result=await generateStory(a)
 assert.ok(result.saved)
 assert.equal(sent,2)
 assert.equal(result.story[2].kind,linearSeriesId)
 assert.deepEqual(result.story[2].plan,linearBook)
 assert.equal(result.review.score,90)
 assert.equal(result.review.approved,true)
 assert.deepEqual(a.state.data.aiBooks[0].review,result.review)
 assert.equal(result.story[2].review,undefined)
})
test('linear quality rejection reports valid numeric scores without saving any manuscript or retrying',async()=>{
 const a=setup();a.body.format='linear';let sent=0
 a.request=withCatalog(async()=>{sent++;return Response.json(complete({...linearBook,editor:{...editor,verifiedPaths:1,logic:8}}))})
 const result=await generateStory(a)
 assert.equal(result.reason,'storyQuality')
 assert.equal(sent,2)
 assert.equal(result.review.approved,false)
 assert.equal(result.review.scores.logic,8)
 assert.equal(result.review.score,87.5)
 assert.equal(result.story,undefined)
 assert.equal(a.state.data.aiBooks?.length||0,0)
})
test('linear story blocks duplicate and thin pages and unverified full review even when model claims 10',async()=>{
 const {parseLinearStory}=await import('../lib/bedtime-story.js')
 const verified={...Object.fromEntries(Object.keys(editor).map(k=>[k,10])),verifiedPaths:1}
 for(const [patch,code] of [[{page3:linearBook.page2},'repeated_scene'],[{page3:'راح حمّود.'},'thin_scene'],[{editor:{...verified,verifiedPaths:0}},'editorial_quality']]){
  let reason
  assert.equal(parseLinearStory(complete({...linearBook,editor:verified,...patch}),r=>{reason=r}),null)
  assert.equal(reason,code)
 }
})

test('ten original reference books provide complete varied six-page offline manuscripts with stable IDs',async()=>{
 const {referenceStories,referenceBooks}=await import('../public/reference-stories.js')
 const {bedtimeBooks}=await import('../public/bedtime-books.js')
 const {genres}=await import('../public/series.js')
 assert.equal(referenceBooks.length,10)
 assert.equal(new Set(referenceBooks.map(r=>r.id)).size,10)
 assert.equal(new Set(referenceStories.map(r=>r.title)).size,10)
 const pages=new Set()
 for(const reference of referenceStories){
  assert.equal(reference.pages.length,6)
  assert.ok(reference.pages.every(page=>page.split(/\s+/).length>=30))
  for(const page of reference.pages){assert.ok(!pages.has(page));pages.add(page)}
  assert.ok(reference.craft.hook&&reference.craft.escalation&&reference.craft.turn&&reference.craft.payoff)
  assert.ok(bedtimeBooks({aiBooks:[]}).some(b=>b.id===reference.id&&b.story.length===8))
 }
 for(const genre of genres.slice(1))assert.ok(referenceStories.some(r=>r.genres.includes(genre.id)),'missing reference for '+genre.id)
})

test('hybrid reference selects a matching genre, avoids recent references and reaches writer and editor without library history',async()=>{
 const {chooseReference}=await import('../public/reference-stories.js')
 const first=chooseReference('adventure','لغز مفتاح ضايع',1,[])
 assert.equal(first.id,'reference-tapping-key')
 assert.notEqual(chooseReference('adventure','لغز مفتاح ضايع',1,[first.id]).id,first.id)
 const a=setup();Object.assign(a.body,{genre:'mystery',topic:'لغز مفتاح غريب'})
 a.state.data.aiBooks=[{id:'private prior',referenceId:first.id,story:['🌙','عنوان أسرة خاص جدًا','نص عائلي خاص جدًا']}]
 const result=await generateStory(a)
 assert.ok(result.saved)
 assert.equal(a.requests.length,2)
 assert.notEqual(result.referenceId,first.id)
 const firstInput=JSON.parse(a.requests[0].data.input)
 const secondInput=JSON.parse(a.requests[1].data.input)
 assert.deepEqual(firstInput.مرجع_أدبي,secondInput.مرجع_أدبي)
 assert.equal(firstInput.مرجع_أدبي.القصة_المرجعية.length,6)
 assert.doesNotMatch(JSON.stringify(firstInput),/عنوان أسرة خاص جدًا|نص عائلي خاص جدًا/)
 assert.match(a.requests[0].data.instructions,/لا تكتب نسخة مع تغيير الأسماء/)
 assert.match(a.requests[1].data.instructions,/مجرد قصة صحيحة ومترابطة ليست 9/)
 assert.equal(a.state.data.aiBooks[0].referenceId,result.referenceId)
 assert.equal(a.state.data.aiBooks[0].review.referenceTitle,firstInput.مرجع_أدبي.عنوان_مرجعي)
})

test('reference copying is blocked by title, copied plot or substantial exact prose',async()=>{
 const {referenceStories}=await import('../public/reference-stories.js')
 const {copiesReference}=await import('../lib/bedtime-story.js')
 const {linearSeriesId}=await import('../public/series.js')
 const ref=referenceStories[0]
 assert.equal(copiesReference(['📚',ref.title,{kind:linearSeriesId,plan:linearBook}]),true)
 assert.equal(copiesReference(['📚','حمّود وعنوان جديد',{kind:linearSeriesId,plan:{...linearBook,premise:ref.premise}}]),true)
 assert.equal(copiesReference(['📚','حمّود وعنوان جديد',{kind:linearSeriesId,plan:{...linearBook,page2:ref.pages[1]}}]),true)
 assert.equal(copiesReference(['📚',linearBook.title,{kind:linearSeriesId,plan:linearBook}]),false)
 const a=setup();a.body.format='linear';let sent=0
 const copied={...linearBook,title:ref.title,editor:{...editor,verifiedPaths:1}}
 a.request=withCatalog(async()=>{sent++;return Response.json(complete(copied))})
 assert.equal((await generateStory(a)).reason,'storyReferenceCopy')
 assert.equal(sent,2)
 assert.equal(a.state.data.aiBooks?.length||0,0)
})

test('unsupported or fabricated editorial evidence and mediocre craft are rejected despite high weighted grades',async()=>{
 const {parseLinearStory}=await import('../lib/bedtime-story.js')
 const verified={...editor,verifiedPaths:1,logic:10,age:10}
 const invented={...auditFor(linearBook),turn:'هذه عبارة مخترعة غير موجودة في النص النهائي'}
 let report
 assert.equal(parseLinearStory(complete({...linearBook,editor:verified,audit:invented}),()=>{},r=>{report=r}),null)
 assert.equal(report.evidenceInvalid,true)
 assert.equal(report.approved,false)
 for(const key of ['engagement','originality','language','choices','age']){
  assert.equal(parseLinearStory(complete({...linearBook,editor:{...verified,[key]:8}})),null)
 }
})

test('higher-cost model requires explicit opt-in and honors the available catalog, no extra generation requests',async()=>{
 const models=['gpt-6.2-sol','gpt-5.4','gpt-5.4-mini']
 for(const tier of ['standard','quality']){
  const a=setup();a.body.modelTier=tier
  a.request=withCatalog(a.request,models)
  const result=await generateStory(a)
  assert.ok(result.saved)
  assert.equal(a.requests.length,2)
  const expected=tier==='quality'?'gpt-6.2-sol':'gpt-5.4-mini'
  assert.equal(a.requests[0].data.model,expected)
  assert.equal(a.requests[1].data.model,expected)
  assert.equal(result.review.model,expected)
  if(tier==='quality')assert.equal(a.requests[0].data.reasoning.effort,'low')
 }
})

test('the active library includes only saved family books and the ten reference books',async()=>{
 const {bedtimeBooks}=await import('../public/bedtime-books.js')
 const {referenceBooks}=await import('../public/reference-stories.js')
 const saved={id:'new-book',story:['📚','حمّود والستارة اللي لبست قبعة']}
 assert.equal(referenceBooks.length,10)
 assert.deepEqual(bedtimeBooks({aiBooks:[saved]}),[saved,...referenceBooks])
 assert.deepEqual(bedtimeBooks({bedtimeBooks:[saved]}),[saved,...referenceBooks])
 assert.deepEqual(bedtimeBooks({}),referenceBooks)
})
