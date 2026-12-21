import {spendable} from './model.js'
import {movieRequest} from './model.js'
import {t} from './lang.js'
import {btn,esc,art} from './ui.js'
import {star,icon} from './icons.js'

// Set only after the site has been designated for child-directed treatment.
export const movieEnabled=true
const youtube='https://www.youtube-nocookie.com'
export const validMovieId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{11}$/.test(id)
export function movieId(text){
 try{
  const u=new URL(text.trim().replace(/^(?!(?:https?:)?\/\/)/i,'https://'))
  if(!['https:','http:'].includes(u.protocol)||u.username||u.password||u.port)return null
  let id
  if(['youtu.be','www.youtu.be'].includes(u.hostname))id=u.pathname.slice(1).replace(/\/$/,'')
  else if(['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com','music.youtube.com'].includes(u.hostname)){
   id=u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})\/?$/)?.[1]
  }
  return validMovieId(id)?id:null
 }catch{return null}
}
export function moviePanel(f,adult=false){
 const m=f.movie
 const request=movieRequest(f),status=request?.state||m?.requestState
 const pending=status==='pending',declined=status==='declined'
 const review=adult&&m?.views===1&&(request||m.replayApproved)?`<div class="pad soft">
 <b>${t(m.replayApproved?'movieAllowed':pending?'movieReview':'movieDeclined')}</b>
 ${request?`<div class="row">${btn('movieApprove:'+request.request+':'+status,t('movieApprove'),'primary')}${pending?btn('movieDecline:'+request.request+':'+status,t('movieDeclined'),'outline'):''}</div>`:''}</div>`:''
 if(adult)return `<section class="panel movie-card"><h2>${t('movieSet')}</h2>
  ${m?`<div class="row">${art('cinema')}<b>${esc(m.name)}</b><span>${t('movieUsed')} · ${m.views}/2</span></div>`:''}
  ${review}<p>${t('movieHint')}</p>${!movieEnabled?`<p>${t('moviePending')}</p>`:''}
  <div class="row">${btn('movieEdit',t(m?'movieChange':'movieAdd'),'primary')}${m?btn('movieRemove',t('movieRemove'),'danger'):''}</div></section>`
 if(!m||!movieEnabled)return ''
 const done=m.views>=2,again=m.views===1,short=again&&spendable(f)<2
 const ask=again&&!m.replayApproved
 const message=done?'movieClosed':!again?'movieFirst':pending?'movieWaiting':declined?'movieDeclined':short?'movieNeed':ask?'movieAgain':'movieReady'
 const control=done?icon('check'):pending?icon('clock'):declined?icon('lock'):
  btn(ask?'movieAsk':'movieOpen',icon(ask?'heart':'play')+t(ask?'movieAsk':'movieWatch')+(again?star()+star():''),'primary',short?'disabled':'')
 return `<section class="panel movie-card child-movie">${art('cinema')}<div><h3>${esc(m.name)}</h3><b>${t(message)}</b></div>
 ${control}</section>`
}
export function movieEditor(){
 return `<form data-form="movieEdit">
 <label>${t('movieURL')}<input name="url" type="text" dir="ltr" inputmode="url" placeholder="https://youtu.be/…" maxlength="2048" required></label>
 <label>${t('movieName')}<input name="name" maxlength="80" required></label>
 <small>${t('moviePrivacy')}</small>
 <button type="submit" class="primary">${t('save')}</button></form>`
}

// Only the cross-origin player runs YouTube code. Never load third-party scripts
// into the document containing family data. Subscribe to the iframe player events.
export function attachMovie(el,id,onStart,onFinish){
 if(!validMovieId(id))throw Error('movieInvalid')
 const frame=document.createElement('iframe')
 const params=new URLSearchParams({enablejsapi:'1',origin:location.origin,playsinline:'1',rel:'0',autoplay:'0',loop:'0'})
 frame.title=t('movieSet')
 frame.referrerPolicy='origin'
 frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation')
 frame.allow='fullscreen; encrypted-media'
 frame.allowFullscreen=true
 frame.src=youtube+'/embed/'+id+'?'+params
 let stopped=false,started=false,ready=false,watchdog,handshake
 function post(event,func,args){
  frame.contentWindow?.postMessage(JSON.stringify({event,func,args,id:1,channel:'widget'}),youtube)
 }
 const stop=()=>{
  stopped=true
  clearInterval(handshake);clearTimeout(watchdog)
  window.removeEventListener('message',receive)
  frame.remove()
 }
 const finish=reason=>{if(!stopped){stop();onFinish(reason)}}
 function receive(e){
  if(stopped||e.source!==frame.contentWindow||e.origin!==youtube)return
  let msg
  try{msg=typeof e.data==='string'?JSON.parse(e.data):e.data}catch{return}
  if(!msg?.event)return
  if(msg.event==='onError')return finish('movieError')
  if(!ready&&['onReady','initialDelivery','infoDelivery','onStateChange'].includes(msg.event)){
   ready=true
   clearTimeout(watchdog);clearInterval(handshake)
   for(const name of ['onStateChange','onError'])post('command','addEventListener',[name])
  }
  const other=msg.info?.videoData?.video_id
  if(other&&other!==id)return finish('movieError')
  const code=msg.event==='onStateChange'?msg.info:msg.info?.playerState
  if(code===1&&!started){
   started=true
   Promise.resolve().then(onStart).catch(e=>finish(e.message))
  }
  if(started&&code===0)finish()
 }
 window.addEventListener('message',receive)
 frame.onload=()=>post('listening')
 el.replaceChildren(frame)
 handshake=setInterval(()=>post('listening'),350)
 watchdog=setTimeout(()=>{if(!ready&&!started)finish('movieError')},22000)
 return stop
}
