import {createHmac,timingSafeEqual} from 'node:crypto'
import {local} from '../public/model.js'
import {phoneDecision} from '../public/phone-rule.js'

const validId=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/
const signature=(id,key)=>createHmac('sha256',key).update('iphone-read-only-v1:'+id).digest('base64url')
export function shortcutKey(id,key){
 if(!key||!validId.test(id))throw Error('INVALID')
 return id+'.'+signature(id,key)
}

export async function checkPhone(token,key,read,now=Date.now()){
 if(!key||typeof token!=='string'||token.length!==80)return 'UNLINKED'
 const [id,mac]=token.split('.')
 if(!validId.test(id)||!/^[a-zA-Z0-9_-]{43}$/.test(mac)||
    !timingSafeEqual(Buffer.from(mac),Buffer.from(signature(id,key))))return 'UNLINKED'
 const context=await read(id)
 if(!context?.linked||context.iphone?.id!==id)return 'UNLINKED'
 const {date,minute}=local(now,context.config.zone)
 if(date!==context.date)return 'BLOCK'
 return phoneDecision(context,date,minute,now).allowed?'ALLOW':'BLOCK'
}
