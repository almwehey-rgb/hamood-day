import {randomInt} from 'node:crypto'
import {assert} from '../public/model.js'
import {lessons,seriesId} from '../public/series.js'
import {instructions,schema,settings,roles} from './friends-prompt.js'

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

export function parseStory(body,onInvalid=()=>{}){
 // Only static diagnostic codes leave this function, never model text.
 const fail=code=>{onInvalid(code);return null}
 if(body?.status!=='completed'||!Array.isArray(body.output))return fail('response')
 const content=body.output.filter(m=>m?.type==='message').flatMap(m=>m.content||[])
 if(!content.length||content.some(part=>part?.type!=='output_text'||typeof part.text!=='string'))return fail('refusal')
 let book
 try{book=JSON.parse(content.map(part=>part.text).join(''))}catch{return fail('json')}
 const plan=readPlan(book,schema,fail)
 if(!plan)return null
 if(new Set([plan.a,plan.b,plan.c].map(plain)).size!==3)return fail('choices')
 // One protagonist and at least one established friend, introduced naturally.
 // Never force the writer to list the whole cast in the opening.
 const paths=[plan.left,plan.right,plan.own]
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
 // the same model's self-review, not a claim of objectively certified quality.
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
 if(verifiedPaths!==12||values.some(n=>n<8||n>10)||values.reduce((sum,n)=>sum+n,0)<45)return fail('editorial_quality')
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

export async function generateStory({state,body,key,rpc,now=Date.now(),production=process.env.VERCEL_ENV==='production',request=fetch}){
 const {data,role,session,owner,rev}=state
 assert(session&&session===body.session&&role==='adult'&&owner===true&&!state.demo,'FORBIDDEN')
 assert(Number.isInteger(body.value)&&lessons[body.value]&&typeof body.rid==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(body.rid))
 const topic=clean(body.topic)
 if(body.topic!=null&&(typeof body.topic!=='string'||body.topic.length>140||/[<>@]|https?:|www\.|[0-9٠-٩]{6}/iu.test(topic)))return {reason:'storyTopicInvalid'}
 if(!production||!key)return {reason:'storyAccess'}
 if(body.grantOnly!==true||now<start||now+120000>=grantEnd||data.storyQuota?.paused)return {reason:'storyPaused'}
 // Ignore legacy day/count/at values. Only block replay of the same submission.
 const quota=data.storyQuota||{}
 if(quota.rid===body.rid)return {reason:'storyDuplicate'}
 const model=await availableModel(key,request).catch(()=>null)
 if(!model)return {reason:'storyAccess'}
 const scene=((quota.scene??randomInt(settings.length))+1)%settings.length
 const usage={rid:body.rid,scene}
 // Optimistic locking and the existing idempotency table reserve one generation.
 const booked=await rpc('commit',{data:{...data,storyQuota:usage},rev,rid:body.rid,hash:'story-'+body.value}).catch(e=>{
  if(e.message==='RETRY')return {ok:false}
  throw e
 })
 if(!booked.ok)return {reason:'storyChanged'}
 if(booked.duplicate)return {reason:'storyDuplicate'}
 let story,paused=false
 try{
  const res=await request('https://api.openai.com/v1/responses',{
   method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
   signal:AbortSignal.timeout(84000),redirect:'error',
   body:JSON.stringify({model,store:false,...(model==='gpt-5-mini'?{reasoning:{effort:'minimal'}}:{}),max_output_tokens:8200,
    instructions,input:JSON.stringify({موضوع:topic||settings[scene],سلوك:lessons[body.value],أدوار:roles[scene%roles.length]}),
    text:{format:{type:'json_schema',name:'bedtime_story',strict:true,schema}}})
  })
  const result=await res.json().catch(()=>null)
  const billingErrors=['credit_balance_exhausted','insufficient_quota','billing_hard_limit_reached']
  paused=res.status===402||[result?.error?.code,result?.error?.type].some(code=>billingErrors.includes(code))
  // Keep diagnostics limited to status, never the prompt, story, account or provider message.
  let validation
  if(res.ok)story=parseStory(result,code=>{validation=code})
  if(!story&&!paused){
   const kind=!res.ok?'provider':result?.status==='incomplete'?'incomplete':result?.status==='completed'?'format':'response'
   const code=result?.error?.code
   console.warn('bedtime-story',kind,res.status,model,kind==='format'?validation:/^[a-z_]{2,50}$/.test(code||'')?code:'unknown')
   if(res.status===429)return {reason:'storyRate'}
   if(kind==='format')return {reason:validation==='refusal'?'storyRefused':'storyFormat'}
   return {reason:[401,403].includes(res.status)?'storyAccess':'storyFailed'}
  }
 }catch(e){
  console.warn('bedtime-story',e?.name==='TimeoutError'?'timeout':'connection')
  return {reason:'storyFailed'}
 }
 // Retry only the database write if the child updated their day during generation.
 for(let n=0;n<3;n++){
  try{
   const latest=await rpc('read')
   if(latest.session!==session||!latest.owner||latest.role!=='adult')return {reason:'storyAccess'}
   const copy={...latest.data}
   if(paused)copy.storyQuota={...copy.storyQuota,paused:true}
   else copy.aiBooks=[{id:body.rid,story},...(copy.aiBooks||[]).filter(x=>x.id!==body.rid)].slice(0,12)
   await rpc('prepare',{rev:latest.rev,data:copy})
   return paused?{reason:'storyPaused'}:{story,saved:true}
  }catch(e){if(e.message!=='RETRY')break}
 }
 return paused?{reason:'storyPaused'}:{story,saved:false}
}

