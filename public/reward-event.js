// Appointments follow the family clock independently of the normal reward window.
export const isFinal=r=>r?.icon==='ronaldo'||/رونالدو|رونلدو|ronaldo|النصر.*الأهلي|النصر.*الاهلي/i.test([r?.ar,r?.en].join(' '))
export const eventFor=r=>r?.event===false?null:r?.event||(isFinal(r)?{date:'2026-12-23',minute:1140,lead:180,match:true}:null)
export const validEvent=e=>e===undefined||e===false||!!e&&typeof e.date==='string'&&/^20\d\d-\d\d-\d\d$/.test(e.date)&&Number.isFinite(Date.parse(e.date))&&new Date(e.date).toISOString().slice(0,10)===e.date&&
 Number.isInteger(e.minute)&&e.minute>=0&&e.minute<1440&&Number.isInteger(e.lead)&&e.lead>=0&&e.lead<=1440&&typeof e.match==='boolean'
const clocks=new Map()
export function eventTime(event,zone){
 if(!event||event.minute==null)return null
 const key=zone+' '+event.date+' '+event.minute
 if(clocks.has(key))return clocks.get(key)
 const target=Date.parse(event.date)+event.minute*60000
 const formatter=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
 let at=target
 for(let i=0;i<4;i++){
  const p=Object.fromEntries(formatter.formatToParts(at).map(x=>[x.type,x.value]))
  const seen=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute)
  if(seen===target){
   if(clocks.size>128)clocks.clear()
   clocks.set(key,at)
   return at
  }
  at+=target-seen
 }
 return null
}
export function timeOrder(o,r,fallback){
 if(o.kit||!['requested','scheduled'].includes(o.state))return
 if(r.event===undefined)delete o.reward.event
 else o.reward.event=r.event
 const e=eventFor(o.reward)
 if(o.state==='scheduled')o.date=e?.date||fallback
}
export const pastEvent=(e,now,zone)=>e&&e.minute!=null&&eventTime(e,zone)<=now
