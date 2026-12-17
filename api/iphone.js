import {checkPhone} from '../lib/iphone.js'

// No account cookie or write access. A valid link reveals just one decision.
export default async function handler(req,res){
 res.setHeader('Content-Type','text/plain; charset=utf-8')
 res.setHeader('Cache-Control','private, no-store, max-age=0')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('X-Robots-Tag','noindex, nofollow')
 if(req.method!=='GET'){res.statusCode=405;return res.end('UNLINKED')}
 const {SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,HAMOOD_SERVER_KEY}=process.env
 const key=new URL(req.url,'https://localhost').searchParams.get('key')
 try{
  const answer=await checkPhone(key,HAMOOD_SERVER_KEY,async link_id=>{
   const rpc=await fetch(SUPABASE_URL+'/rest/v1/rpc/hamood_iphone_check',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(5000),
    headers:{apikey:SUPABASE_PUBLISHABLE_KEY,'x-hamood-key':HAMOOD_SERVER_KEY,'Content-Type':'application/json'},
    body:JSON.stringify({link_id,touch:true})
   })
   if(!rpc.ok)throw Error('UNAVAILABLE')
   return rpc.json()
  })
  return res.end(answer)
 }catch{
  // When the site is reachable but cannot confirm permission, return to the site.
  return res.end('BLOCK')
 }
}
