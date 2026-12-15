import {clips} from './clips.js'
import {defaults,choices,morningSteps,moods} from './model.js'
import {kuwaitiTap,moodSpeech,spokenText} from './speech.js'
import {t} from './lang.js'

// Only public, pre-recorded prompts are shipped with the site.
const clean=text=>spokenText(text,'ar').normalize('NFKD').replace(/[\p{M}ـ\s.!؟،·]/gu,'')
const index=new Map()
function add(id,...labels){
 for(const text of labels)if(text)index.set(clean(text),id)
}
for(const id of moods)add(id,moodSpeech(id,t,'ar'))
for(const action of ['feel','page:day','page:rewards','page:extrasTitle','profile','help','break','done','choices','handoff','sendTask','closeModal','saveProfile','parent','voiceLogin','carInfo']){
 add(action.replace('page:',''),kuwaitiTap(action))
}
const config=defaults()
for(const r of [...config.school,...config.holiday,...morningSteps])add(r.ar==='فطور وتجهيز'?'breakfast':r.id,r.ar)
for(const [id,[label]]of Object.entries(choices))if(Object.hasOwn(clips,id))add(id,label)
add('art','رسم')
const names={
 ready:'أجهّز نفسي',next:'بعدين',now:'الحين',emptyVoice:'ما عندك مهام الحين',morning:'خطوات الصباح|اضغط على كل خطوة تخلّصها',review:'خل ماما أو بابا يشوفونها',waiting:'بانتظار الأهل|وصل، خلّ أحد من أهلك يشوف',earned:'كسبت نجمة',again:'أحاول مرة ثانية',nap:'قيلولة',ps5:'وقت السوني|سوني|وقت السوني نص ساعة|بلايستيشن|PS5',free:'لعب حر',rest:'وقت الراحة',endDay:'خلص جدول اليوم',empty:'ما فيه جدول للحين',start:'ابدأ',stop:'توقّف',resume:'نكمل',swap:'نبدّل الترتيب',football:'وقت الكورة',warmup:'أبني بالمكعبات',
 racers:'سباق السيارات',bricks:'تحدّي المكعبات',paintkit:'لوحة بالألوان',penalty:'تحدّي بلنتيات مع بابا',toys:'أختار لعبة نلعبها مع بعض',tent:'نسوي خيمة بالمخدات',treasure:'ندور على كنز بالبيت',cinema:'أختار فيلم العائلة',park:'نطلع الحديقة ونلعب',sony:'نلعب سوني|ألعب سوني',extraSony:'وقت زيادة على السوني|وقت سوني إضافي|سوني إضافي',choosePrize:'أبي هذي',request:'أطلبها',available:'تقدر تختارها الحين',left:'باقي لك',zero:'يلّا نجمع نجوم',myGoal:'مكافأتي|هدفي',
 avatar:'اختار شخصيتك',color:'لون القميص',number:'رقم القميص',language:'اللغة',voice:'الصوت',green:'أخضر',blue:'أزرق',red:'أحمر',purple:'بنفسجي',skip:'تخطّي',sound:'اسمع',arabic:'العربية',seven:'7',nine:'9',ten:'10',helped:'نجرب مع بعض',stars:'نجومي',tryAgain:'حاول مرة ثانية|نقدر نحاول مرة ثانية',practice:'نسخة تجريبية',setToys:'حط خمس ألعاب بالسلة',giveDevice:'سلّم الجهاز بعد التنبيه',scoreGoal:'العب بالكرة وسجّل هدف',morePS:'وقت البلايستيشن',story:'وقت القصة',search:'البحث عن الكنز',myDay:'يومي',myFeelings:'شعوري',second:'نفس الوقت لكل لعبة',congrats:'سجّلنا إنك خلصت',readyNext:'التالي',goBack:'رجوع|إغلاق',settings:'شخصيتي',saveProfile:'حفظ',choices:'اختار لعبتك',day:'جدول اليوم',rewards:'مكافآتي',extrasTitle:'مهام إضافية',feel:'شلونك اليوم',parent:'للأهل|دخول الأهل',voiceLogin:'دخول الأهل لإرسال مهمة',reload:'إعادة المحاولة'
}
for(const [id,labels] of Object.entries(names))add(id,...labels.split('|'))
export function clipFor(text){
 if(!text)return
 const key=clean(text)
 return index.get(key)||['consoleSoon','consoleEnd','ended','noRewards'].find(k=>key===clean(t(k)))
}
function count(n){return clips['n'+n]?'n'+n:null}
let custom=new Map(),voiceSession=''
export function useFamilyVoices(session,labels,listen){
 if(voiceSession!==session){stopNarration();custom.clear();voiceSession=session}
 const next=new Map()
 for(const label of labels){
  const text=label?.trim().normalize('NFC').replace(/\s+/g,' ')
  if(!text||clipFor(text)||!/[\u0621-\u064a]/.test(text))continue
  const entry=custom.get(text)||{load:()=>{
   if(!entry.pending)entry.pending=listen(text).then(({wav})=>{
    if(!wav)throw Error('pending')
    return Uint8Array.from(atob(wav),ch=>ch.charCodeAt(0)).buffer
   }).catch(error=>{entry.pending=null;throw error})
   return entry.pending
  }}
  next.set(text,entry)
 }
 custom=next
}
export function narration(text){
 if(!text)return []
 text=text.trim().normalize('NFC').replace(/\s+/g,' ')
 // Match an entire title first. Periods in a title do not split it into prompts.
 for(const name of [...custom.keys()].sort((a,b)=>b.length-a.length)){
  for(const prefix of ['','الحين. ','بعدين. ']){
   if(text===prefix+name||text.startsWith(prefix+name+'.')){
    const tail=text.slice((prefix+name).length+1).trim()
    return [...(prefix?[prefix==='الحين. '?'now':'next']:[]),custom.get(name),...narration(tail)]
   }
  }
 }
 const exact=clipFor(text)
 if(exact)return [exact]
 if(text.includes('ما عندك مهام الحين'))return ['emptyVoice']
 const balance=text.match(/^عِنْدَك (.+)$/)
 if(balance)return ['balance',starClip(balance[1])]
 return text.split(/\.\s+| · /).filter(Boolean).flatMap(part=>{
  if(part.startsWith('باقي لك '))return ['left',starClip(part.slice(8))]
  if(/^\d+:\d+/.test(part))return []
  return [clipFor(part)||starClip(part)]
 })
}
function starClip(text){
 if(text==='نجمة')return 'n1'
 if(text==='نجمتان')return 'n2'
 const n=text.match(/^(\d+) (نجمة|نجوم)$/)
 return n&&count(n[1])
}

let ctx,turn=0
const packs=new Map(),active=new Set()
function pack(file){
 if(!packs.has(file))packs.set(file,fetch('/'+file).then(r=>{
  if(!r.ok)throw Error('Audio unavailable')
  return r.arrayBuffer()
 }).catch(e=>{packs.delete(file);throw e}))
 return packs.get(file)
}
// Reuse the audio context unlocked by a tap on the child's screen.
export function enableAudio(){
 ctx??=new (window.AudioContext||window.webkitAudioContext)()
 if(ctx.state!=='running')ctx.resume().catch(()=>{})
 return ctx
}
export function bedtimeChime(){
 const context=enableAudio()
 if(context.state!=='running')return false
 const at=context.currentTime
 for(const [i,hz] of [523.25,659.25,783.99,659.25].entries()){
  const tone=context.createOscillator(),gain=context.createGain(),start=at+i*.30
  tone.frequency.value=hz
  gain.gain.setValueAtTime(0,start)
  gain.gain.linearRampToValueAtTime(.16,start+.035)
  gain.gain.exponentialRampToValueAtTime(.0001,start+.92)
  tone.connect(gain);gain.connect(context.destination)
  active.add(tone)
  tone.onended=()=>{active.delete(tone);tone.disconnect();gain.disconnect()}
  tone.start(start);tone.stop(start+.95)
 }
 return true
}
export function stopNarration(){
 turn++
 for(const src of active)src.stop()
 active.clear()
}
export function playNarration(ids,fallback){
 const id=turn
 if(!ids.length||ids.some(k=>!k||(!k.load&&!Object.hasOwn(clips,k))))return fallback()
 try{
  ctx??=new (window.AudioContext||window.webkitAudioContext)()
  const resume=ctx.resume()
  const parts=ids.map(async k=>{
   if(k.load){
    const bytes=await k.load()
    if(id===turn)return ctx.decodeAudioData(bytes.slice(0))
    return
   }
   const [file,start,end]=clips[k]
   const bytes=await pack(file)
   if(id===turn)return ctx.decodeAudioData(bytes.slice(start,end))
  })
  Promise.all([resume,...parts]).then(([, ...buffers])=>{
   if(id!==turn)return
   let at=ctx.currentTime
   for(const buffer of buffers){
    const src=ctx.createBufferSource()
    src.buffer=buffer;src.connect(ctx.destination);active.add(src)
    src.onended=()=>active.delete(src)
    src.start(at);at+=buffer.duration+.04
   }
  }).catch(()=>{if(id===turn)fallback()})
 }catch{fallback()}
}
