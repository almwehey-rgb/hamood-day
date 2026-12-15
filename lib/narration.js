import {createHash} from 'node:crypto'
import {gameNames,movieCues,guestTask,assert,childView,local} from '../public/model.js'
import {clipFor} from '../public/narrator.js'
import {openPicture,sealPicture} from './art.js'
import {recordTitle,voice} from './kuwaiti.js'

// A voice change queues a fresh recording while keeping previous clips intact.
const digest=text=>createHash('sha256').update(voice+':'+text).digest('hex')
const usage=phrase=>'narration-v1-'+phrase
export function titles(f,now){
 const c=f.config,{date}=local(now,c.zone)
 const exceptions=Object.entries(f.exceptions||{}).filter(([d])=>d>=date).flatMap(([,v])=>v)
 const current=f.days?.[date]||[]
 const rows=[...current,...current.map(x=>x.goal),...exceptions,...c.school||[],...c.holiday||[],
  ...(c.rewards||[]).filter(x=>x.active),...(c.goals||[]).filter(x=>x.active),...(f.orders||[]).map(x=>x.reward)]
 // Ad hoc entries in the daily schedule stay out of speech generation.
 const names=rows.filter(x=>!x?.id?.startsWith('once-')).map(x=>x?.ar?.trim().normalize('NFC').replace(/\s+/g,' '))
 return [...new Set(names.filter(x=>x&&x.length<=80&&/[\u0621-\u064a]/.test(x)&&!clipFor(x)))]
}

export function speechKey(data,gateway,box){
 if(!box||!data?.artKey)return null
 try{
  const master=typeof data.artKey==='string'?data.artKey:openPicture(data.artKey,gateway,'portraits').toString('hex')
  return openPicture({id:'hamood-day',box},master,'speech-provider-v1').toString()
 }catch{return null}
}

// Only the server chooses the text. Clients cannot freely submit prompts.
export async function handleNarration({state,body,gateway,rpc,key,now,generate=recordTitle}){
 const {session,role,data}=state
 assert(['child','adult'].includes(role)&&session&&session===body.session,'FORBIDDEN')
 const adult=role==='adult',call=(op,extra)=>rpc({op,session,...extra})
 const view=adult?data:childView(data,now)
 const names=titles(view,now)
 if(!state.demo){
  for(const label of gameNames(view,now))if(!clipFor(label)&&/[\u0621-\u064a]/.test(label)&&!names.includes(label))names.push(label)
  for(const text of [guestTask.ar,...(data.movie?movieCues:[])])if(!names.includes(text))names.push(text)
 }
 if(body.action==='pending'){
  assert(adult,'FORBIDDEN')
  if(!key)return {paused:true}
  const {ready}=await call('list')
  return {pending:names.filter(x=>!ready.includes(digest(x)))}
 }
 const name=names.find(x=>x===body.title)
 assert(name,'FORBIDDEN')
 const phrase=digest(name)
 if(body.action==='listen'){
  const {clip}=await call('listen',{phrase})
  return clip?{wav:openPicture(clip,gateway,usage(phrase)).toString('base64')}:{waiting:true}
 }
 assert(adult&&body.action==='create','FORBIDDEN')
 if(!key)return {paused:true}
 const slot=await call('reserve',{phrase})
 if(!slot.ticket)return slot
 const ref={phrase,ticket:slot.ticket}
 try{
  const audio=await generate(name,key)
  const clip=sealPicture(audio,gateway,slot.fid,usage(phrase))
  return await call('finish',{...ref,clip})
 }catch{
  await call('failed',ref).catch(()=>{})
  return {paused:true}
 }
}
