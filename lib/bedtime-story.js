import {randomInt} from 'node:crypto'
import {assert} from '../public/model.js'
import {values} from '../public/story-library.js'

// Reviewed on Personal on 16 Dec 2026. A single Pro grant, no paid balance or
// API billing plan. OpenAI has no per-request grant selector. Fail closed on
// expiry, missing acknowledgement, or a balance error. Never retry a model call.
const start=Date.parse('2026-12-16T00:00:00+03:00')
export const grantEnd=Date.parse('2027-01-11T20:07:25Z')
const settings=['مكتبة تفتح عند ظهور القمر','جزيرة المظلات الطايرة','بريد الغيوم','حديقة تعزف بالليل','مغسلة الجوارب الضايعة','منارة على البحر','معرض الاختراعات الصغيرة','مخبز النجوم','سوق الفقاعات','سفينة المخدات','سباق السلاحف','مسرح الظلال']
const characters=['فلفول الأرنب المشاغب ولوزة السلحفاة الذكية ودبدوب المؤدب','مشمش القرد ونونو البومة وأبو خليل الفيل المهذّب','بطبوط البطريق ولولو القطوة ووردة الزرافة','شبل طيّب وسنجاب مستعجل وقنفذة ذكية']
const instructions=`اكتب قصة عربية أصلية قبل النوم يقرأها الأب أو الأم لطفل عمره خمس أو ست سنوات. البطل الخيالي حمّود. لغة خليجية قريبة للكويت، خفيفة عند القراءة بصوت عال، بجمل قصيرة وحوار مباشر بين «». ابدأ بموقف عادي يتحول إلى مغامرة طريفة. حيوان مشاغب يفهم شيئًا غلط، وصديق ذكي يلاحظ تفصيلًا، وصديق مؤدب يتصرف بلطف. أعطِ حمّود دورًا حاسمًا في الحل. اجعل القيمة تظهر بتصرف ونتيجته من غير محاضرة أو تذكير بالدروس.
مثل نمط مغامرة صدى الجبل، ومطعم القرد الذي لا يملك غير الموز، والبطريق الذي خبأ نجمة القطار في قبعته. ابتكر لغزًا وحلًا مختلفين كليًا. استخدم صوتًا مضحكًا متكررًا، وضحكة أخيرة تعيد نكتة من البداية. خصص آخر صفحتين للسكينة مع البطانية والمخدة وتلاشي الصوت بهدوء. اختم بعبارة «وتوتة توتة، خلصت الحدوتة، وأحلى حمّود في الدنيا صار وقت نومته.»
اكتب عشر صفحات، بكل صفحة نحو ٢٥ كلمة. اجعل title عنوانًا قصيرًا يبدأ باسم حمّود. اجعل pages مصفوفة من عشر فقرات عربية كاملة مختلفة، لا تفصل الصوت المتكرر في صفحة مستقلة. لا تضع حركات على الكلمات إلا عند الحاجة. اكتب القصة فقط، دون ترقيم أو تنسيق أو روابط أو معلومات شخصية أو طلبات من الطفل. لا مشاهد مخيفة أو مؤذية أو أفعال خطرة أو أسرار عن الأهل أو سخرية من الصفات الجسدية.`
const schema={type:'object',additionalProperties:false,required:['title','pages'],properties:{
 title:{type:'string'},pages:{type:'array',items:{type:'string'}}
}}
const clean=s=>typeof s==='string'?s.normalize('NFC').replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g,'').trim():''
const validText=(s,max)=>s.length>=2&&s.length<=max&&/[ء-ي]/u.test(s)&&!/[<>]|https?:|www\./i.test(s)
export function parseStory(body){
 if(body?.status!=='completed')return null
 if(!Array.isArray(body.output))return null
 const content=body.output.filter(m=>m?.type==='message').flatMap(m=>m.content||[])
 if(!content.length||content.some(part=>part?.type!=='output_text'))return null
 let book
 try{book=JSON.parse(content.map(part=>part.text).join(''))}catch{return null}
 const title=clean(book?.title)
 if(!validText(title,90)||!Array.isArray(book.pages)||book.pages.length<8||book.pages.length>12)return null
 const pages=book.pages.map(clean)
 if(!pages.every(p=>validText(p,480))||new Set(pages).size!==pages.length)return null
 const hasName=s=>s.normalize('NFD').replace(/[\p{M}ـ]/gu,'').includes('حمود')
 if(!hasName(title)&&!pages.some(hasName))return null
 return ['🌙',hasName(title)?title:'حمّود في '+title,...pages]
}

// Use the same project for discovery and generation. Only text models with
// structured output support are eligible. Never retry a generation on a second model.
const storyModels=['gpt-5.4-mini','gpt-5.4-nano','gpt-4.1-mini','gpt-4o-mini','gpt-5-mini']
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
 assert(Number.isInteger(body.value)&&values[body.value]&&typeof body.rid==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(body.rid))
 if(!production||!key)return {reason:'storyAccess'}
 if(body.grantOnly!==true||now<start||now+120000>=grantEnd||data.storyQuota?.paused)return {reason:'storyPaused'}
 const day=new Date(now+10800000).toISOString().slice(0,10)
 const quota=data.storyQuota||{}
 const count=quota.day===day?quota.count||0:0
 if(count>=6||now-(quota.at||0)<45000||quota.rid===body.rid)return {reason:'storyLimit'}
 const model=await availableModel(key,request).catch(()=>null)
 if(!model)return {reason:'storyAccess'}
 const scene=((quota.scene??randomInt(settings.length))+1)%settings.length
 const usage={day,count:count+1,at:now,rid:body.rid,scene}
 // Optimistic locking and the existing idempotency table reserve one generation.
 const booked=await rpc('commit',{data:{...data,storyQuota:usage},rev,rid:body.rid,hash:'story-'+body.value}).catch(e=>{
  if(e.message==='RETRY')return {ok:false}
  throw e
 })
 if(!booked.ok)return {reason:'storyChanged'}
 if(booked.duplicate)return {reason:'storyLimit'}
 let story,paused=false
 try{
  const res=await request('https://api.openai.com/v1/responses',{
   method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
   signal:AbortSignal.timeout(70000),redirect:'error',
   body:JSON.stringify({model,store:false,...(model==='gpt-5-mini'?{reasoning:{effort:'minimal'}}:{}),max_output_tokens:4000,
    instructions,input:[values[body.value],settings[scene],characters[randomInt(characters.length)]].join('، '),
    text:{format:{type:'json_schema',name:'bedtime_story',strict:true,schema}}})
  })
  const result=await res.json().catch(()=>null)
  paused=res.status===402||['credit_balance_exhausted','insufficient_quota','billing_hard_limit_reached'].includes(result?.error?.code)
  // Keep diagnostics limited to status, never the prompt, story, account or provider message.
  if(res.ok)story=parseStory(result)
  if(!story&&!paused){
   const kind=!res.ok?'provider':result?.status==='incomplete'?'incomplete':result?.status==='completed'?'format':'response'
   const code=result?.error?.code
   console.warn('bedtime-story',kind,res.status,model,/^[a-z_]{2,50}$/.test(code||'')?code:'unknown')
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
