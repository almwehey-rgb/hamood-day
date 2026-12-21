import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const read=path=>readFileSync('public/'+path,'utf8')
const worker=read('sw.js')
test('Closed-app push uses a generic message and opens the voice task screen',async()=>{
 const handlers={},alerts=[],opens=[]
 const self={addEventListener:(k,fn)=>handlers[k]=fn,registration:{
  showNotification:async(title,options)=>alerts.push({title,...options})
 },clients:{matchAll:async()=>[],openWindow:async path=>opens.push(path)}}
 runInNewContext(worker,{self})
 let task
 const waitUntil=p=>{task=p}
 handlers.push({waitUntil,data:{json:()=>({kind:'task',privateText:'sensitive'})}})
 await task
 assert.equal(alerts.length,1)
 assert.equal(alerts[0].title,'يوم حمود')
 assert.ok(!JSON.stringify(alerts).includes('sensitive'))
 handlers.notificationclick({waitUntil,notification:{...alerts[0],close(){}}})
 await task
 assert.deepEqual(opens,['/?tasks=voice'])
})
const png=(path,size)=>{
 const bytes=readFileSync('public'+path)
 assert.equal(bytes.toString('ascii',1,4),'PNG')
 assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[size,size])
}

test('Standalone launch uses a clean URL and correctly sized, offline-ready icons',()=>{
 const html=read('index.html')
 assert.match(html,/rel="manifest" href="\/manifest.webmanifest"/)
 assert.match(html,/rel="apple-touch-icon".*href="\/apple-touch-icon.png"/)
 const m=JSON.parse(read('manifest.webmanifest'))
 assert.deepEqual([m.display,m.start_url,m.scope,m.dir],['standalone','/','/','rtl'])
 png('/apple-touch-icon.png',180)
 for(const [size,purpose] of [[192,'any'],[512,'any'],[512,'maskable']]){
  const icon=m.icons.find(i=>i.sizes===size+'x'+size&&i.purpose===purpose)
  png(icon.src,size)
  assert.ok(worker.includes("'"+icon.src+"'"))
 }
})

test('The service worker skips API, private media and cross-origin requests',async()=>{
 const handlers={},origin='https://example.test'
 runInNewContext(worker,{URL,location:{origin},self:{addEventListener:(k,fn)=>handlers[k]=fn},
  caches:{open:async()=>({match:async key=>key==='/'?'shell':null})},
  fetch:async()=>{throw Error('offline')}})
 function request(path,method='GET',mode='navigate'){
  let response
  handlers.fetch({request:{url:new URL(path,origin).href,method,mode},respondWith:p=>{response=p}})
  return response
 }
 assert.equal(request('/api/day','POST','cors'),undefined)
 assert.equal(request('/api/day?image=photo'),undefined)
 assert.equal(request('https://elsewhere.test/'),undefined)
 assert.equal(await request('/?tasks=voice'),'shell')
 assert.equal(await request('/'),'shell')
})

test('an activity push has no private title and opens Now with or without a running window',async()=>{
 const handlers={},alerts=[],opens=[],sent=[]
 let windows=[],pending
 const self={addEventListener:(k,fn)=>handlers[k]=fn,registration:{
  showNotification:async(title,options)=>alerts.push({title,...options})
 },clients:{matchAll:async()=>windows,openWindow:async path=>opens.push(path)}}
 runInNewContext(worker,{self})
 const waitUntil=p=>{pending=p}
 handlers.push({waitUntil,data:{json:()=>({kind:'activity',label:'private title'})}})
 await pending
 assert.equal(alerts.length,1)
 assert.match(alerts[0].body,/شغلة جديدة/)
 assert.equal(alerts[0].tag,'current-activity')
 assert.ok(!JSON.stringify(alerts).includes('private title'))
 const click=()=>handlers.notificationclick({waitUntil,notification:{...alerts[0],close(){}}})
 click();await pending
 assert.deepEqual(opens,['/'])
 windows=[{focus:async()=>sent.push('focus'),postMessage:k=>sent.push(k)}]
 click();await pending
 assert.deepEqual(sent,['focus','openActivity'])
})

test('installed player serves exact byte ranges for Marin even when disconnected',async()=>{
 const handlers={},origin='https://example.test',path='/marin-day.mp3'
 const bytes=readFileSync('public'+path)
 const cache={match:async key=>key===path?new Response(bytes,{headers:{'Content-Type':'audio/mpeg'}}):null}
 runInNewContext(worker,{URL,Response,location:{origin},self:{addEventListener:(k,fn)=>handlers[k]=fn},
  caches:{open:async()=>cache},fetch:async()=>assert.fail('unexpected network access')})
 function get(range){
  let response
  const request=new Request(origin+path,{headers:range?{Range:range}:{}})
  handlers.fetch({request,respondWith:p=>{response=p}})
  return response
 }
 for(const [range,first,last] of [['bytes=0-1',0,1],['bytes=200-300',200,300],['bytes=-10',bytes.length-10,bytes.length-1],['bytes=112-',112,bytes.length-1]]){
  const r=await get(range)
  assert.equal(r.status,206)
  assert.equal(r.headers.get('Content-Range'),'bytes '+first+'-'+last+'/'+bytes.length)
  assert.equal(r.headers.get('Content-Type'),'audio/mpeg')
  assert.deepEqual(Buffer.from(await r.arrayBuffer()),bytes.subarray(first,last+1))
 }
 assert.equal((await get()).status,200)
 assert.equal((await get('bytes='+bytes.length+'-')).status,416)
})
