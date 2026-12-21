import {createECDH,createHmac,createPrivateKey,createCipheriv,hkdfSync,randomBytes,sign} from 'node:crypto'
import {assert,changedAppointment} from '../public/model.js'
import {rewardIcon} from '../public/badges.js'
import {openPicture} from './art.js'

const b64=b=>Buffer.from(b).toString('base64url')
const json=v=>b64(JSON.stringify(v))
const derive=(key,salt,label,n)=>Buffer.from(hkdfSync('sha256',key,salt,label,n))
const mac=(key,context)=>createHmac('sha256',key).update(context).digest()
export const pinDigest=(secret,pin)=>mac(secret,'hamood-day/pin/'+pin).toString('hex')
export function pushKeys(secret){
 const curve=createECDH('prime256v1')
 curve.setPrivateKey(mac(secret,'hamood-day/vapid/v1'))
 const pub=curve.getPublicKey()
 const jwk={kty:'EC',crv:'P-256',d:b64(curve.getPrivateKey()),x:b64(pub.subarray(1,33)),y:b64(pub.subarray(33))}
 return {publicKey:b64(pub),privateKey:createPrivateKey({key:jwk,format:'jwk'})}
}
export function subscription(input){
 const {endpoint,keys}=input||{}
 assert(typeof endpoint==='string'&&endpoint.length<=2048)
 const url=new URL(endpoint)
 const hosts=['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com']
 assert(url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&!url.hash&&
  (hosts.includes(url.hostname)||/^[a-z0-9.-]+\.notify\.windows\.com$/.test(url.hostname)),'FORBIDDEN')
 assert(typeof keys?.auth==='string'&&typeof keys.p256dh==='string')
 const auth=Buffer.from(keys.auth,'base64url'),pub=Buffer.from(keys.p256dh,'base64url')
 assert(auth.length===16&&pub.length===65&&pub[0]===4)
 const point=createECDH('prime256v1')
 point.generateKeys();point.computeSecret(pub)
 return {endpoint:url.href,keys:{auth:b64(auth),p256dh:b64(pub)}}
}
// Single-record aes128gcm Web Push, RFC 8291. Never send family names or voice content.
export function packet(sub,kind,secret,ttl=1800,notice){
 const {endpoint,keys}=subscription(sub)
 const signing=pushKeys(secret)
 const header=json({typ:'JWT',alg:'ES256'})+'.'+json({aud:new URL(endpoint).origin,exp:Math.floor(Date.now()/1000)+3600,sub:'https://hamood-day.vercel.app/'})
 const jwt=header+'.'+b64(sign('sha256',Buffer.from(header),{key:signing.privateKey,dsaEncoding:'ieee-p1363'}))
 const sender=createECDH('prime256v1'),pub=sender.generateKeys(),peer=Buffer.from(keys.p256dh,'base64url')
 const info=Buffer.concat([Buffer.from('WebPush: info\0'),peer,pub])
 const ikm=derive(sender.computeSecret(peer),Buffer.from(keys.auth,'base64url'),info,32)
 const salt=randomBytes(16)
 const cipher=createCipheriv('aes-128-gcm',derive(ikm,salt,'Content-Encoding: aes128gcm\0',16),derive(ikm,salt,'Content-Encoding: nonce\0',12))
 const body=Buffer.concat([salt,Buffer.from([0,0,16,0,65]),pub,cipher.update(JSON.stringify(kind==='rewardTime'&&notice?{kind,when:notice.when,treasure:notice.treasure}:{kind})+'\x02'),cipher.final(),cipher.getAuthTag()])
 return {method:'POST',redirect:'error',body,headers:{Authorization:'vapid t='+jwt+', k='+signing.publicKey,'Content-Type':'application/octet-stream','Content-Encoding':'aes128gcm',TTL:String(ttl),Urgency:'high'}}
}
export async function notify(call,secret,kind,ttl,notice){
 if(!kind)return
 try{
  const {targets}=await call({op:'targets',kind})
  if(!targets.length)return null
  const results=await Promise.allSettled(targets.map(async({sid,box})=>{
   if(box.id!==sid)return
   const sub=subscription(JSON.parse(openPicture(box,secret,'webpush')))
   const r=await fetch(sub.endpoint,{...packet(sub,kind,secret,ttl,notice),signal:AbortSignal.timeout(3500)})
   if(r.status===404||r.status===410)await call({op:'prune',sid,box})
   return r.ok
  }))
  return results.some(x=>x.value)
 }catch{return false} // A notification failure must not undo a saved activity.
}
// Only a committed start is actionable on the child's device. Do not send a
// saved card, family identifiers or the activity name to a lock screen.
export function startsActivity(action){
 return ['sequence','nextNow','startNow'].includes(action.op)||(action.op==='saveSide'&&action.startNow===true)
}
export function alertFor(action,rid,f){
 if(['help','break'].includes(action.op)&&f.help.some(h=>h.id===rid))return 'help'
 if(action.op==='feel'&&['sad','angry','worried'].includes(action.value))return 'checkin'
 if(['done','handoff'].includes(action.op)&&Object.values(f.days).flat().some(r=>r.request===rid||r.steps?.some(s=>s.request===rid)))return 'done'
 if(action.op==='guestDone'&&f.help.some(h=>h.type==='guest'&&h.request===rid))return 'done'
 if(['request','movieRequest'].includes(action.op))return 'reward'
}

// Keep family names, titles and internal identifiers out of the lock-screen payload.
export function changedRewardTime(before,f,now){
 const changed=changedAppointment(before,f,now)
 if(!changed)return
 const when=new Intl.DateTimeFormat('ar-KW-u-nu-latn',{timeZone:f.config.zone,weekday:'long',day:'numeric',month:'long',hour:'numeric',minute:'2-digit',hour12:true}).format(changed.at)
 return {when,treasure:rewardIcon(changed.reward)==='treasure',ttl:Math.min(3600,Math.floor((changed.at-now)/1000))}
}
