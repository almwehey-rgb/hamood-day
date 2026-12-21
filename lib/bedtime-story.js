import {randomInt} from 'node:crypto'
import {assert} from '../public/model.js'
import {genres,lessons,seriesId} from '../public/series.js'
import {instructions,editorInstructions,draftSchema,schema,roles} from './friends-prompt.js'

// Reviewed on Personal on 16 Dec 2026. A single Pro grant, no paid balance or
// API billing plan. OpenAI has no per-request grant selector. Fail closed on
// expiry, missing acknowledgement, or a balance error. Never retry a model call.
const start=Date.parse('2026-12-16T00:00:00+03:00')
export const grantEnd=Date.parse('2027-01-11T20:07:25Z')
const clean=s=>typeof s==='string'?s.normalize('NFC').replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g,'').trim():''
const plain=s=>s.normalize('NFKD').replace(/[\p{M}ـ\s\p{P}]/gu,'')
const choiceFields=new Set(['a','b','c','lastA','lastB'])
function readPlan(input,type,fail){
 if(!input||typeof input!=='object'||Array.isArray(input))return fail('object')
 const data={}
 for(const [field,spec] of Object.entries(type.properties)){
  if(spec.type==='object'){
   data[field]=readPlan(input[field],spec,fail)
   if(!data[field])return null
   continue
  }
  if(spec.type==='integer'){
   if(!Number.isInteger(input[field]))return fail('number_'+field)
   data[field]=input[field]
   continue
  }
  const text=clean(input[field])
  const choice=choiceFields.has(field)
  if(!text||text.length>(choice||field==='title'?110:600))return fail('length_'+field)
  if(/[<>]|https?:|www\./i.test(text))return fail('unsafe_'+field)
  // A button may be a single Arabic letter or a number (e.g. a jersey).
  if(!/[ء-ي]/u.test(text)&&!(choice&&/^[0-9٠-٩]{1,3}$/u.test(text)))return fail('language_'+field)
  if(!choice&&text.length<2)return fail('short_'+field)
  data[field]=text
 }
 return data
}

// The reader asks one reflection question. Keep dialogue in the story, even
// when a character asks a question. Remove a repeated standalone prompt.
function reflection(text){
 const first=text.replace(/^[«“"‘\s]+/u,'').split(/[؟?]/u,1)[0]
 const question=first.replace(/[\s.!…»”"’]+$/u,'')
 return /[ء-ي]/u.test(question)?question+'؟':'شنو اللي ساعد حمّود وربعه؟'
}
function finish(text,question){
 const stem=question.slice(0,-1)
 const index=text.lastIndexOf(stem)
 if(index>0&&/^[؟?\s!."»”]*$/u.test(text.slice(index+stem.length))&&/[\n.!…]\s*$/u.test(text.slice(0,index))){
  return text.slice(0,index).trim()
 }
 return text
}

function responsePlan(body,type,fail){
 if(body?.status!=='completed'||!Array.isArray(body.output))return fail('response')
 const content=body.output.filter(m=>m?.type==='message').flatMap(m=>m.content||[])
 if(!content.length||content.some(part=>part?.type!=='output_text'||typeof part.text!=='string'))return fail('refusal')
 let book
 try{book=JSON.parse(content.map(part=>part.text).join(''))}catch{return fail('json')}
 return readPlan(book,type,fail)
}

export const editorialWeights={logic:25,engagement:20,age:15,choices:15,language:10,originality:10,value:5}
export function qualityScore(editor){
 return Object.entries(editorialWeights).reduce((total,[key,weight])=>total+editor[key]*weight,0)/10
}

export function parseStory(body,onInvalid=()=>{}){
 // Only static diagnostic codes leave this function, never model text.
 const fail=code=>{onInvalid(code);return null}
 const plan=responsePlan(body,schema,fail)
 if(!plan)return null
 if(new Set([plan.a,plan.b,plan.c].map(plain)).size!==3)return fail('choices')
 // One protagonist and at least one established friend, introduced naturally.
 // Never force the writer to list the whole cast in the opening.
 const paths=[plan.left,plan.right,plan.own]
 if(new Set(paths.map(r=>plain(r.after))).size!==3)return fail('first_action')
 plan.start=finish(plan.start,reflection(plan.ask))
 for(const r of paths){
  r.challenge=finish(r.challenge,reflection(r.ask))
  r.last=finish(r.last,reflection(r.lastAsk))
 }
 const narrative=plain([plan.title,plan.start,...paths.flatMap(r=>[r.after,r.challenge,r.resultA,r.resultB,r.last,r.endA,r.endB])].join(' '))
 if(!plain(plan.start).includes('حمود')||!(/سالمسعد|سالمسلطان|عمور|حص[ةه]/u.test(narrative)))return fail('cast')
 if(!plain(plan.title).includes('حمود'))plan.title='حمّود في '+plan.title
 for(const r of paths){
  if(plain(r.a)===plain(r.b)||plain(r.resultA)===plain(r.resultB))return fail('middle')
  if(plain(r.lastA)===plain(r.lastB))return fail('final_choices')
  // Exact duplicated passages within a possible reading are never a coherent continuation.
  for(const result of [r.resultA,r.resultB])for(const ending of [r.endA,r.endB]){
   const scenes=[plan.start,r.after,r.challenge,result,r.last,ending].map(plain)
   if(new Set(scenes).size!==scenes.length)return fail('repeated_scene')
  }
  r.question=reflection(r.question)
  for(const key of ['endA','endB']){
   r[key]=finish(r[key],r.question)
   if(!/[ء-ي]/u.test(r[key])||plain(r[key])===plain(r.question))return fail('ending')
  }
  if(plain(r.endA)===plain(r.endB))return fail('last_choice')
 }
 if(new Set(paths.flatMap(r=>[r.endA,r.endB]).map(plain)).size!==6)return fail('first_choice')
 // Structural gates catch the specific defects seen in previously generated books.
 // They are not an independent literary assessment; the editor scores are
 // the separate editor's assessment, not a claim of objectively certified quality.
 const passages=[plan.start,...paths.flatMap(r=>[r.after,r.challenge,r.resultA,r.resultB,r.last,r.endA,r.endB])]
 const meta=/(?:الاسماء الخمسة (?:حاضرة|موجودة)|في هذا المسار|المشهد التالي|نهاية بديلة|القيمة التربوية|تعلمنا ان|العبرة من|لان التعاون كان (?:هو )?الحل|^\s*(?:اذا|لو) اختاروا)/u
 for(const passage of passages){
  const normalized=passage.normalize('NFD').replace(/\p{M}/gu,'')
  if(meta.test(normalized))return fail('editorial_meta')
  if((passage.match(/[ء-ي]+(?:[\p{M}]+[ء-ي]*)*/gu)||[]).length<12)return fail('thin_scene')
 }
 if(paths.some(r=>/^هل(?:\s|$)/u.test(r.question)))return fail('closed_reflection')
 const {verifiedPaths,...scores}=plan.editor
 const values=Object.values(scores)
 if(verifiedPaths!==12||values.some(n=>n<8||n>10)||scores.logic<9||scores.choices<9||qualityScore(scores)<90)return fail('editorial_quality')
 delete plan.editor // private editorial metadata is not retained in a child's book.
 return ['📚',plan.title,{kind:seriesId,plan}]
}

// Use the same project for discovery and generation. Only text models with
// structured output support are eligible. Never retry a generation on a second model.
const storyModels=['gpt-5.4-mini','gpt-4.1-mini','gpt-5-mini','gpt-4o-mini','gpt-5.4-nano']
async function availableModel(key,request){
 const res=await request('https://api.openai.com/v1/models',{
  headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(9000),redirect:'error'
 })
 if(!res.ok){
  console.warn('bedtime-story catalog',res.status)
  return null
 }
 const list=await res.json()
 const ids=new Set(list.data?.map(m=>m.id))
 const model=storyModels.find(id=>ids.has(id))
 if(!model)console.warn('bedtime-story no matching model',ids.size)
 return model
}

// Compare only on the server; the child's previous library never leaves the family.
const titleKey=s=>{const key=typeof s==='string'?plain(s):'';return key.replace(/^حمود(?:وربعه|في)?/u,'')||key}
const terms=s=>new Set(typeof s==='string'?(s.normalize('NFD').replace(/\p{M}/gu,'').match(/[ء-ي]{3,}/gu)||[]):[])
export function repeatedStory(story,books=[]){
 const plan=story?.[2]?.plan
 const title=titleKey(story?.[1])
 const current=terms(plan?.premise)
 return books.some(({story:old}={})=>{
  if(title&&title===titleKey(old?.[1]))return true
  const prior=terms(old?.[2]?.plan?.premise)
  if(current.size<6||prior.size<6)return false
  const same=[...current].filter(x=>prior.has(x)).length
  return same/Math.max(current.size,prior.size)>=0.85
 })
}

async function requestStage(key,model,request,{prompt,input,format,name,timeout}){
 try{
  const res=await request('https://api.openai.com/v1/responses',{
   method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
   signal:AbortSignal.timeout(timeout),redirect:'error',
   body:JSON.stringify({model,store:false,...(model==='gpt-5-mini'?{reasoning:{effort:'minimal'}}:{}),max_output_tokens:8200,
    instructions:prompt,input:JSON.stringify(input),text:{format:{type:'json_schema',name,strict:true,schema:format}}})
  })
  const body=await res.json().catch(()=>null)
  const billingErrors=['credit_balance_exhausted','insufficient_quota','billing_hard_limit_reached']
  if(res.status===402||[body?.error?.code,body?.error?.type].some(code=>billingErrors.includes(code)))return {paused:true}
  if(!res.ok){
   const code=body?.error?.code
   console.warn('bedtime-story',name,'provider',res.status,model,/^[a-z_]{2,50}$/.test(code||'')?code:'unknown')
   return {reason:res.status===429?'storyRate':[401,403].includes(res.status)?'storyAccess':'storyFailed'}
  }
  if(body?.status!=='completed')return {reason:'storyFailed'}
  return {body}
 }catch(e){
  const timedOut=e?.name==='TimeoutError'||e?.name==='AbortError'
  console.warn('bedtime-story',name,timedOut?'timeout':'connection',model)
  return {reason:timedOut?'storyTimeout':'storyFailed'}
 }
}

export async function generateStory({state,body,key,rpc,now=Date.now(),production=process.env.VERCEL_ENV==='production',request=fetch}){
 const began=performance.now()
 const {data,role,session,owner,rev}=state
 assert(session&&session===body.session&&role==='adult'&&owner===true&&!state.demo,'FORBIDDEN')
 assert(Number.isInteger(body.value)&&lessons[body.value]&&typeof body.rid==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(body.rid))
 const topic=clean(body.topic)
 const requestedGenre=genres.find(g=>g.id===(body.genre??'surprise'))
 const customLesson=clean(body.customLesson)
 if(!requestedGenre||body.customLesson!=null&&(typeof body.customLesson!=='string'||body.customLesson.length>80||/[<>@]|https?:|www\.|[0-9٠-٩]{6}/iu.test(customLesson)))return {reason:'storyOptionsInvalid'}
 if(body.topic!=null&&(typeof body.topic!=='string'||body.topic.length>140||/[<>@]|https?:|www\.|[0-9٠-٩]{6}/iu.test(topic)))return {reason:'storyTopicInvalid'}
 if(!production||!key)return {reason:'storyAccess'}
 if(body.grantOnly!==true||now<start||now+240000>=grantEnd||data.storyQuota?.paused)return {reason:'storyPaused'}
 // Old installed clients only disclosed one request; require the new opt-in.
 if(body.editorial!==true)return {reason:'storyUpdateRequired'}
 // Ignore legacy day/count/at values. Only block replay of the same submission.
 const quota=data.storyQuota||{}
 if(quota.rid===body.rid)return {reason:'storyDuplicate'}
 const model=await availableModel(key,request).catch(()=>null)
 if(!model)return {reason:'storyAccess'}
 const scene=(Number.isSafeInteger(quota.scene)&&quota.scene>=0?quota.scene+1:randomInt(1000))%10000
 const usage={rid:body.rid,scene}
 // Optimistic locking and the existing idempotency table reserve one generation.
 const booked=await rpc('commit',{data:{...data,storyQuota:usage},rev,rid:body.rid,hash:'story-'+body.value}).catch(e=>{
  if(e.message==='RETRY')return {ok:false}
  throw e
 })
 if(!booked.ok)return {reason:'storyChanged'}
 if(booked.duplicate)return {reason:'storyDuplicate'}
 let story,paused=false
 const surprise=requestedGenre.id==='surprise'
 const genre=surprise&&!topic?genres[1+(scene%(genres.length-1))]:requestedGenre
 const seed=genre.seeds[Math.floor(scene/(surprise?genres.length-1:1))%genre.seeds.length]
 const topicInput={نوع:genre.id==='surprise'?'نوع مناسب للموضوع دون فرض نمط آخر':genre.ar,موضوع:topic||seed,سلوك:customLesson||lessons[body.value],أدوار:roles[scene%roles.length]}
 const first=await requestStage(key,model,request,{prompt:instructions,input:topicInput,format:draftSchema,name:'bedtime_draft',timeout:100000})
 paused=!!first.paused
 if(first.reason)return {reason:first.reason}
 if(!paused){
  let validation
  const draft=responsePlan(first.body,draftSchema,code=>{validation=code;return null})
  if(!draft){
   console.warn('bedtime-story','draft format',model,validation)
   return {reason:validation==='refusal'?'storyRefused':'storyFormat'}
  }
  // A failed/uncertain author request never triggers the review. Confirm scope
  // and grant status again before the separately authorized second request.
  let latest
  try{latest=await rpc('read')}catch{return {reason:'storyFailed'}}
  if(latest.session!==session||!latest.owner||latest.role!=='adult')return {reason:'storyAccess'}
  if(latest.data.storyQuota?.paused||now+(performance.now()-began)+120000>=grantEnd)return {reason:'storyPaused'}
  if(latest.data.storyQuota?.rid!==body.rid)return {reason:'storyChanged'}
  // Keep both model requests and database work within the 240s function budget.
  const remaining=Math.floor(215000-(performance.now()-began))
  if(remaining<15000)return {reason:'storyFailed'}
  const edited=await requestStage(key,model,request,{prompt:editorInstructions,input:{...topicInput,مسودة:draft},format:schema,name:'bedtime_story',timeout:Math.min(110000,remaining)})
  paused=!!edited.paused
  if(edited.reason)return {reason:edited.reason}
  if(!paused){
   story=parseStory(edited.body,code=>{validation=code})
   if(!story){
    console.warn('bedtime-story','editor format',model,validation)
    return {reason:validation==='refusal'?'storyRefused':validation==='editorial_quality'?'storyQuality':'storyFormat'}
   }
   if(repeatedStory(story,latest.data.aiBooks))return {reason:'storyRepeat'}
  }
 }
 // Retry only the database write if the child updated their day during generation.
 for(let n=0;n<3;n++){
  try{
   const latest=await rpc('read')
   if(latest.session!==session||!latest.owner||latest.role!=='adult')return {reason:'storyAccess'}
   const copy={...latest.data}
   if(paused)copy.storyQuota={...copy.storyQuota,paused:true}
   else{
    if(repeatedStory(story,(copy.aiBooks||[]).filter(x=>x.id!==body.rid)))return {reason:'storyRepeat'}
    copy.aiBooks=[{id:body.rid,story},...(copy.aiBooks||[]).filter(x=>x.id!==body.rid)].slice(0,12)
   }
   await rpc('prepare',{rev:latest.rev,data:copy})
   return paused?{reason:'storyPaused'}:{story,saved:true}
  }catch(e){if(e.message!=='RETRY')break}
 }
 return paused?{reason:'storyPaused'}:{story,saved:false}
}


