import {shortcutKey} from '../lib/iphone.js'
import {pushKeys,subscription,notify,pinDigest,alertFor,startsActivity,changedRewardTime} from '../lib/push.js'
import {isPicture} from '../public/badges.js'
import {drawSheet,artUsage} from '../lib/story-art.js'
import {bookId,sheets} from '../public/story-art.js'
import {generateStory} from '../lib/bedtime-story.js'
import {designReward} from '../lib/reward-design.js'
import {handleNarration,speechKey} from '../lib/narration.js'
import {decryptArt,sealPicture,openPicture} from '../lib/art.js'
import {createHash,randomBytes} from 'node:crypto'
import {apply,assert,prepare,family,childView,local,rewardTimes} from '../public/model.js'

const hash=(v,encoding='hex')=>createHash('sha256').update(v).digest(encoding)
const secret=()=>randomBytes(32).toString('hex')
const url=process.env.SUPABASE_URL, apiKey=process.env.SUPABASE_PUBLISHABLE_KEY, gateway=process.env.HAMOOD_SERVER_KEY
const codes='JAR_RESERVED BALANCE_CHANGED sequenceFull sideDuplicate nowWait nowFull timeTooShort flexShort flexLocked flexTime flexOverlap flexFit INVALID AUTH_REQUIRED FORBIDDEN INVITE_EXPIRED STALE_VERSION ALREADY_REVIEWED INSUFFICIENT_STARS EXPIRED WINDOW REASON OVERLAP PENDING CONFLICT RETRY FULL ZONE CHOOSE OFFLINE ACCOUNT VERIFY RATE KEY PHOTO VOICE_FULL VOICE'.split(' ')
async function post(path,body,headers={},method='POST'){
 const r=await fetch(url+path,{method,headers:{apikey:apiKey,'Content-Type':'application/json',...headers},body:JSON.stringify(body),signal:AbortSignal.timeout(10000)})
 const data=await r.json().catch(()=>null)
 if(!r.ok){
  if(r.status===429)throw Error('RATE')
  if(path.startsWith('/auth/'))throw Error(data?.error_code==='email_not_confirmed'?'VERIFY':'ACCOUNT')
  throw Error(codes.includes(data?.message)?data.message:data?.code==='23505'?'CONFLICT':'OFFLINE')
 }
 return data
}
const auth=(path,body)=>post('/auth/v1/'+path,body)
const login=(email,password)=>auth('token?grant_type=password',{email,password})
const cookieName=process.env.VERCEL?'__Host-hamood':'hamood'
const validName=x=>typeof x==='string'&&x.trim().length&&x.length<=40
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Content-Type','application/json; charset=utf-8')
 const send=(data,status=200)=>{res.statusCode=status;res.end(JSON.stringify(data))}
 try{
  const host=req.headers.host,origin=(process.env.VERCEL?'https://':'http://')+host
  // The scheduler has no browser session. A short-lived, single-use ticket
  // is exchanged for just the still-due child subscriptions.
  if(req.method==='POST'&&req.body?.op==='bedtimeTick'){
   const ticket=req.body.ticket
   assert(typeof ticket==='string'&&/^[0-9a-f]{64}$/.test(ticket),'FORBIDDEN')
   const result=await post('/rest/v1/rpc/hamood_bedtime_claim',{ticket_hash:hash(ticket)},{'x-hamood-key':gateway})
   assert(result?.ok,'FORBIDDEN')
   await notify(async args=>args.op==='targets'?result:{},gateway,'bedtime',90)
   return send({ok:true})
  }
  const image=new URL(req.url||'/',origin).searchParams.get('image')
  const imageRequest=req.method==='GET'&&['kick','faces','feelings','photo','reward','story'].includes(image)
  assert(imageRequest||req.method==='POST'&&req.headers.origin===origin&&req.headers['x-day']==='1'&&req.headers['content-type']?.startsWith('application/json'),'FORBIDDEN')
  const b=imageRequest?{op:'image'}:req.body
  assert(b&&typeof b==='object'&&JSON.stringify(b).length<((b.op==='voice'&&b.action==='create'||b.op==='greet')?860000:b.op==='rewardPicture'?110000:64000))
  const {op}=b
  if(!url||!apiKey||!gateway)return send({error:'OFFLINE',configured:false},503)
  const getCookie=n=>(req.headers.cookie||'').split(/; */).find(x=>x.startsWith(n+'='))?.slice(n.length+1)||''
  const setCookie=(v,age,name=cookieName)=>res.setHeader('Set-Cookie',name+'='+v+'; Path=/; Max-Age='+age+'; HttpOnly; SameSite=Lax'+(process.env.VERCEL?'; Secure':''))
  const token=hash(getCookie(cookieName))
  const rpc=(op,args={})=>post('/rest/v1/rpc/hamood_api',{p:{...args,token,op}},{'x-hamood-key':gateway})
  const voiceRpc=args=>post('/rest/v1/rpc/hamood_voice',{p:{...args,token}},{'x-hamood-key':gateway})
  const companion=args=>post('/rest/v1/rpc/hamood_companion',{p:{...args,token}},{'x-hamood-key':gateway})
  const alert=(session,kind,ttl,notice)=>notify(args=>companion({...args,session}),gateway,kind,ttl,notice)
  if(op==='health')return send(await rpc('ping'))
  if(op==='read'&&Number.isSafeInteger(b.knownRev)&&typeof b.session==='string'){
   const same=await post('/rest/v1/rpc/hamood_child_current',
    {p:{token,session:b.session,rev:b.knownRev}},{'x-hamood-key':gateway})
   if(same===true)return send({unchanged:true})
  }
  if(op==='signup'||op==='recover'){
   assert(typeof b.email==='string'&&b.email.length<=254)
   const verifier=secret()
   const body={email:b.email.trim(),code_challenge:hash(verifier,'base64url'),code_challenge_method:'s256'}
   if(op==='signup'){assert(b.password?.length>=8);body.password=b.password}
   await auth(op+'?redirect_to='+encodeURIComponent(origin+'/'),body)
   setCookie(verifier,3600,cookieName+'-verify')
   return send({ok:true})
  }
  if(op==='reset'){
   assert(b.password?.length>=8)
   const result=await auth('token?grant_type=pkce',{auth_code:b.code,code_verifier:getCookie(cookieName+'-verify')})
   await post('/auth/v1/user',{password:b.password},{Authorization:'Bearer '+result.access_token},'PUT')
   setCookie('',0,cookieName+'-verify');return send({ok:true})
  }
  const fresh=secret(),newToken=hash(fresh)
  if(op==='login'){
   const r=await login(b.email,b.password)
   assert(r.user?.email_confirmed_at,'VERIFY')
   const provider=JSON.parse(Buffer.from(r.access_token.split('.')[1],'base64url')).session_id
   await rpc('login',{uid:r.user.id,provider,newToken})
   setCookie(fresh,43200);return send({ok:true})
  }
  if(op==='logout'){
   if(getCookie(cookieName))await rpc('logout')
   setCookie('',0);return send({ok:true})
  }
  assert(getCookie(cookieName),'AUTH_REQUIRED')
  if(['setPin','unlock','subscribe','greet','drop','hear','testAlert'].includes(op)){
   const s=await rpc('read')
   assert(['adult','child'].includes(s.role)&&s.session===b.session,'FORBIDDEN')
   const args={op,session:s.session}
   if(op==='testAlert'){
    const delivered=await alert(s.session,'test')
    return send({delivered:!!delivered})
   }
   if(op==='setPin'||op==='unlock'){
    assert(typeof b.pin==='string'&&(/^[0-9]{4,6}$/.test(b.pin)||op==='setPin'&&b.pin===''))
    args.pin=b.pin?pinDigest(gateway,b.pin):null
   }else if(op==='subscribe'){
    if(b.subscription!==null){
     const sub=subscription(b.subscription)
     args.box=sealPicture(Buffer.from(JSON.stringify(sub)),gateway,s.session,'webpush')
     args.endpoint=hash(sub.endpoint)
    }
   }else{
    assert(typeof b.id==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(b.id))
    args.id=b.id
    if(op==='greet'){
     assert(s.role==='adult','FORBIDDEN')
     assert(typeof b.pcm==='string'&&b.pcm.length<=853336,'VOICE')
     const pcm=Buffer.from(b.pcm,'base64')
     assert(pcm.length>=8000&&pcm.length<=640000&&pcm.length%2===0,'VOICE')
     args.clip=sealPicture(pcm,gateway,s.me.fid,'greeting-'+b.id)
     args.due=b.due??Date.now()
     assert(Number.isSafeInteger(args.due)&&args.due>=Date.now()-60000&&args.due<=Date.now()+31*86400000)
    }
   }
   const result=await companion(args)
   if(op==='hear')return send({pcm:openPicture(result.clip,gateway,'greeting-'+b.id).toString('base64')})
   if(op==='greet'&&!result.duplicate&&args.due<=Date.now())await alert(s.session,'greeting')
   return send(result)
  }
  const illustration=(session,args)=>post('/rest/v1/rpc/hamood_story_picture',{p:{...args,token,session}},{'x-hamood-key':gateway})
  const picture=(session,args)=>post('/rest/v1/rpc/hamood_reward_picture',{p:{...args,token,session}},{'x-hamood-key':gateway})
  if(op==='movieStatus'){
   const s=await rpc('read')
   assert(s.role==='child'&&b.session===s.session,'FORBIDDEN')
   return send({revision:s.data.movie?.revision||null})
  }
  if(op==='movieStart'){
   const {id,session,revision,playback,views,confirmed}=b
   assert(typeof id==='string'&&/^[a-zA-Z0-9_-]{11}$/.test(id))
   assert(typeof session==='string'&&typeof revision==='string'&&[0,1].includes(views))
   assert(typeof playback==='string'&&/^[0-9a-f-]{36}$/.test(playback))
   return send(await post('/rest/v1/rpc/hamood_movie_start',{p:{token,id,session,revision,playback,views,confirmed:confirmed===true}},{'x-hamood-key':gateway}))
  }
  if(op==='rewardPicture'){
   const s=await rpc('read')
   assert(s.role==='adult'&&b.session===s.session,'FORBIDDEN')
   assert(typeof b.jpeg==='string'&&b.jpeg.length<=106668,'PHOTO')
   const jpeg=Buffer.from(b.jpeg,'base64')
   assert(jpeg.length>=128&&jpeg.length<=80000&&jpeg.readUInt16BE(0)===0xffd8&&jpeg.readUInt16BE(jpeg.length-2)===0xffd9,'PHOTO')
   const id='pic-'+randomBytes(16).toString('hex')
   return send(await picture(s.session,{op:'save',id,sealed:sealPicture(jpeg,gateway,s.me.fid,'reward-'+id)}))
  }
  if(op==='storyArt'){
   const state=await rpc('read')
   return send(await drawSheet({state,body:b,gateway,key:speechKey(state.data,gateway,process.env.HAMOOD_SPEECH_BOX),
    picture:args=>illustration(state.session,args)}))
  }
  if(op==='createStory'){
   const state=await rpc('read')
   assert(state.role==='adult'&&state.owner===true&&state.session===b.session,'FORBIDDEN')
   return send(await generateStory({state,body:b,rpc,key:speechKey(state.data,gateway,process.env.HAMOOD_SPEECH_BOX)}))
  }
  if(op==='rewardDesign'){
   const s=await rpc('read')
   assert(s.role==='adult'&&s.session===b.session,'FORBIDDEN')
   assert(typeof b.name==='string'&&b.name.trim()&&b.name.length<=80)
   assert(s.owner===true,'FORBIDDEN')
   return send(await designReward({name:b.name.trim(),confirmed:b.grantOnly===true,
    key:speechKey(s.data,gateway,process.env.HAMOOD_SPEECH_BOX),rpc:args=>picture(s.session,args)}))
  }
  if(op==='voice'){
   const {id,session,action,revision}=b
   assert(typeof id==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id))
   assert(['listen','create','submit','remove','retry','approve'].includes(action)&&typeof session==='string')
   const args={op:action,session,id,revision}
   if(action==='create'){
    const s=await rpc('read')
    assert(s.role==='adult'&&session===s.session,'FORBIDDEN')
    assert(typeof b.label==='string'&&b.label.trim()&&b.label.length<=60&&Number.isInteger(b.points)&&b.points>=1&&b.points<=5)
    assert(typeof b.pcm==='string'&&b.pcm.length<=853336,'VOICE')
    const pcm=Buffer.from(b.pcm,'base64')
    assert(pcm.length>=8000&&pcm.length<=640000&&pcm.length%2===0,'VOICE')
    args.clip=sealPicture(pcm,gateway,s.me.fid,'voice-'+id)
    args.label=b.label.trim();args.points=b.points
   }
   const result=await voiceRpc(args)
   if(action==='create'||action==='submit')await alert(session,action==='submit'?'done':'task')
   if(action==='listen')return send({pcm:openPicture(result.clip,gateway,'voice-'+id).toString('base64')})
   return send(result)
  }
  for(let round=0;round<5;round++)try{
   const state=op==='read'?await companion({op:'read',active:b.active===true}):await rpc('read')
   const {data,role,rev,actor}=state,now=Date.now()
   if(op==='speechSetting'){
    assert(role==='adult'&&state.owner&&state.session===b.session&&typeof b.enabled==='boolean','FORBIDDEN')
    data.pauseSpeech=!b.enabled
    await rpc('prepare',{rev,data})
    return send({ok:true})
   }
   if(op==='narration'){
    const narrate=args=>post('/rest/v1/rpc/hamood_narrate',{p:{...args,token}},{'x-hamood-key':gateway})
    return send(await handleNarration({state,body:b,gateway,rpc:narrate,now,
     key:role==='adult'&&!data?.pauseSpeech?speechKey(data,gateway,process.env.HAMOOD_SPEECH_BOX):null}))
   }
   if(op==='image'){
    assert(imageRequest&&['adult','child'].includes(role),'FORBIDDEN')
    if(image==='story'){
     const query=new URL(req.url,origin).searchParams
     const book=query.get('id'),sheet=Number(query.get('sheet'))
     assert(bookId(book)&&Number.isInteger(sheet)&&sheets[sheet])
     const books=role==='child'?childView(data,now).bedtimeBooks:data.aiBooks
     assert(books?.some(b=>b.id===book&&b.story?.[2]?.art?.[sheet]),'FORBIDDEN')
     const sealed=await illustration(state.session,{op:'load',book,sheet})
     assert(sealed?.box,'FORBIDDEN')
     const jpeg=openPicture(sealed,gateway,artUsage(book,sheet))
     res.setHeader('Content-Type','image/jpeg')
     res.setHeader('X-Content-Type-Options','nosniff')
     res.setHeader('Cross-Origin-Resource-Policy','same-origin')
     res.end(jpeg);return
    }
    if(image==='reward'){
     const id=new URL(req.url,origin).searchParams.get('id')
     assert(isPicture(id))
     if(role==='child'){
      const view=childView(data,now)
      assert(view.config.rewards.some(r=>r.icon===id)||view.orders.some(o=>o.reward.icon===id),'FORBIDDEN')
     }
     const sealed=await picture(state.session,{op:'load',id})
     assert(sealed?.box,'FORBIDDEN')
     const jpeg=openPicture(sealed,gateway,'reward-'+id)
     res.setHeader('Content-Type','image/jpeg')
     res.setHeader('X-Content-Type-Options','nosniff')
     res.setHeader('Cross-Origin-Resource-Policy','same-origin')
     res.end(jpeg);return
    }
    const photo=image==='photo'
    assert(photo?data?.photo:data?.artKey,'FORBIDDEN')
    const png=photo?openPicture(data.photo,gateway,'photo'):decryptArt(image,typeof data.artKey==='string'?data.artKey:openPicture(data.artKey,gateway,'portraits').toString('hex'))
    res.setHeader('Content-Type',photo?'image/jpeg':'image/png')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    res.end(png);return
   }
   if(op==='photo'){
    assert(role==='adult'&&b.session===state.session,'FORBIDDEN')
    assert(data.version===b.version,'STALE_VERSION')
    if(b.remove===true){
     delete data.photo
     if(data.profile.avatar===4)data.profile.avatar=0
    }else{
     assert(typeof b.jpeg==='string'&&b.jpeg.length<=49000,'PHOTO')
     const jpeg=Buffer.from(b.jpeg,'base64')
     assert(jpeg.length>=128&&jpeg.readUInt16BE(0)===0xffd8&&jpeg.readUInt16BE(jpeg.length-2)===0xffd9,'PHOTO')
     data.photo=sealPicture(jpeg,gateway,state.me.fid,'photo')
     data.profile.avatar=4
    }
    data.version++
    data.audit=[{actor,at:now,op:'profileImage'},...data.audit].slice(0,250)
    await rpc('prepare',{rev,data})
    return send({ok:true})
   }
   if(op==='enableArt'){
    assert(state.owner&&role==='adult'&&b.session===state.session,'FORBIDDEN')
    assert(typeof b.key==='string'&&/^[a-f0-9]{64}$/.test(b.key),'KEY')
    try{decryptArt('faces',b.key)}catch{throw Error('KEY')}
    data.artKey=sealPicture(Buffer.from(b.key,'hex'),gateway,state.me.fid,'portraits')
    await rpc('prepare',{rev,data})
    return send({ok:true})
   }
   if(role==='setup'){
    if(op==='read')return send({role})
    assert(['create','accept'].includes(op)&&validName(b.name)&&['ar','en'].includes(b.locale),'FORBIDDEN')
    const args={name:b.name,locale:b.locale,newToken}
    if(op==='create'){
     assert(validName(b.family)&&validName(b.child))
     local(now,b.zone);args.data=family(b.family,b.child,b.zone)
    }else args.invite=hash(b.invite.trim())
    await rpc(op,args);setCookie(fresh,43200);return send({ok:true})
   }
   if(op==='read'){
    const features={hasPin:state.hasPin,subscribed:state.subscribed,pushKey:pushKeys(gateway).publicKey,greetings:state.greetings}
    const before=JSON.stringify(data)
    prepare(data,now)
    if(JSON.stringify(data)!==before){await rpc('prepare',{rev,data});state.rev++}
    const hasArt=!!data.artKey,hasPhoto=!!data.photo;delete data.artKey;delete data.photo;delete data.lastMovieStart;delete data.movieHistory
    if(role==='child'){
     // Only send the publishable browser key. The opaque topic rotates with the child session.
     const live=apiKey.startsWith('sb_publishable_')?{key:apiKey,channel:'hd-'+hash('hamood-live-v1:'+token+':'+state.session)}:undefined
     return send({...features,role,now,hasArt,hasPhoto,voices:state.voices,session:state.session,rev:state.rev,data:childView(data,now),live})
    }
    delete state.email
    return send({...state,...features,hasArt,hasPhoto,now})
   }
   if(op==='act'){
    const {action,rid}=b
    assert(typeof rid==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(rid))
    assert(b.session===state.session,'AUTH_REQUIRED')
    const key={rid,hash:hash(JSON.stringify(action))}
    if((await rpc('check',key)).duplicate)return send({ok:true,duplicate:true})
    if(action.op==='correction')assert(state.ledger.some(x=>x.source===action.id&&x.kind!=='correction'),'INVALID')
    const watch=role==='adult'&&(['orderTime','rewardTime','publish'].includes(action.op)||action.op==='order'&&action.value==='delay')
    const beforeTimes=watch?rewardTimes(data):null
    const entry=apply(data,{...action,queued:b.deferred===true},role,actor,now,rid,action.op==='surprise'?randomBytes(4).readUInt32BE():undefined)
    const result=await rpc('commit',{...key,entry,data,rev})
    if(!result.duplicate&&beforeTimes){
     const notice=changedRewardTime(beforeTimes,data,now)
     if(notice){
      const sent=await alert(state.session,'rewardTime',notice.ttl,notice)
      return send({...result,rewardPush:sent?'accepted':sent===null?'unsubscribed':'failed'})
     }
    }
    if(!result.duplicate&&role==='adult'&&startsActivity(action)){
     const {current,minute}=prepare(data,now)
     // Don't queue a reminder past the end of a short task.
     const ttl=Math.max(0,Math.min(300,(current.end-minute)*60-Math.floor(now%60000/1000)))
     const sent=await alert(state.session,'activity',ttl)
     return send({...result,activityPush:sent?'accepted':sent===null?'unsubscribed':'failed'})
    }
    if(!result.duplicate&&role==='child')await alert(state.session,alertFor(action,rid,data))
    return send(result)
   }
   assert(role==='adult','FORBIDDEN')
   if(op==='phoneLink'){
    assert(state.session===b.session&&data.iphone?.id&&data.iphone.id===b.id,'FORBIDDEN')
    const result=await post('/rest/v1/rpc/hamood_iphone_check',{link_id:data.iphone.id,touch:false},{'x-hamood-key':gateway})
    assert(result?.linked,'EXPIRED')
    return send({key:shortcutKey(data.iphone.id,gateway),seen:result.seen})
   }
   if(op==='link'){
    assert(b.confirm===true);await rpc(op,{newToken});setCookie(fresh,2592000);return send({ok:true})
   }
   if(op==='member'){
    assert(validName(b.name)&&['ar','en'].includes(b.locale))
    return send(await rpc(op,{name:b.name,locale:b.locale,clock24:!!b.clock24}))
   }
   if(op==='device')return send(await rpc(op,{id:b.id}))
   assert(state.owner&&['invite','remove','transfer','revoke','delete','export'].includes(op),'FORBIDDEN')
   const check=await login(state.email,b.password)
   assert(check.user.id===actor,'FORBIDDEN')
   await fetch(url+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:apiKey,Authorization:'Bearer '+check.access_token}})
   if(op==='export')return send({data:{...data,artKey:undefined,photo:undefined,lastMovieStart:undefined},ledger:state.ledger,members:state.members,history:state.history})
   if(op==='invite')assert(typeof b.email==='string'&&/^\S+@\S+\.\S+$/.test(b.email)&&b.email.length<=254)
   await rpc(op,{id:b.id,confirm:b.confirm,reauth:actor,invite:newToken,emailHash:op==='invite'?hash(b.email.trim().toLowerCase()):null})
   if(['delete','transfer'].includes(op))setCookie('',0)
   return send(op==='invite'?{invite:fresh}:{ok:true})
  }catch(e){if(e.message!=='RETRY')throw e}
  throw Error('STALE_VERSION')
 }catch(e){
  const error=codes.includes(e.message)?e.message:e instanceof TypeError||e.name==='TimeoutError'?'OFFLINE':'INVALID'
  send({error},error==='AUTH_REQUIRED'?401:error==='FORBIDDEN'?403:error==='OFFLINE'?503:400)
 }
}
