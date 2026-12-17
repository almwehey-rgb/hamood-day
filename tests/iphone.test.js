import test from 'node:test'
import assert from 'node:assert/strict'
import {family,apply,childView} from '../public/model.js'
import {phoneDecision} from '../public/phone-rule.js'
import {shortcutKey,checkPhone} from '../lib/iphone.js'
import {phonePanel} from '../public/iphone.js'
import handler from '../api/iphone.js'

const now=Date.parse('2026-12-16T13:30:00Z'),date='2026-12-16'
const key='test-key'
function fixture(){
 const f=family('Test','Child')
 f.published=true
 const set=(mode,minutes,when=now,previous=f.iphone?.version||'',role='adult')=>
  apply(f,{op:'phoneControl',mode,minutes,previous},role,'parent',when,crypto.randomUUID())
 set('connect')
 const token=shortcutKey(f.iphone.id,key)
 const read=async id=>id===f.iphone?.id?{...f,date,linked:true}:{linked:false}
 return {f,set,token,read}
}
test('only parents can issue a shortcut and control access, without sharing account credentials',async()=>{
 const {f,set,token,read}=fixture()
 assert.equal(childView(f,now).iphone,undefined)
 assert.throws(()=>set('connect',null,now,'','child'),/FORBIDDEN/)
 assert.throws(()=>set('temporary',60,now,f.iphone.version,'child'),/FORBIDDEN/)
 assert.throws(()=>set('schedule',null,now,'stale'),/STALE_VERSION/)
 assert.throws(()=>set('temporary',10000),/INVALID/)
 assert.equal(await checkPhone(token,key,read,now),'BLOCK')
 const html=phonePanel({data:f},now,{key:token})
 assert.ok(html.includes('phoneCopy')&&!html.includes(token))
 set('disconnect')
 assert.equal(await checkPhone(token,key,read,now),'UNLINKED')
 set('connect')
 assert.equal(await checkPhone(token,key,read,now),'UNLINKED')
})
test('allowance expires exactly on time, restores prior mode and never spends stars',async()=>{
 const {f,set,token,read}=fixture()
 for(const n of [15,30,60]){
  set('temporary',n)
  assert.equal(await checkPhone(token,key,read,now+n*60000-1),'ALLOW')
  assert.equal(await checkPhone(token,key,read,now+n*60000),'BLOCK')
 }
 set('schedule')
 set('temporary',15)
 assert.equal(await checkPhone(token,key,read,now+15*60000),'ALLOW')
 assert.equal(await checkPhone(token,key,read,now+30*60000),'BLOCK')
 set('block')
 assert.equal(await checkPhone(token,key,read,now),'BLOCK')
 assert.equal(f.balance,0)
})
test('read-only shortcut respects actual screen slot, holidays and moved activities, not general play',async()=>{
 const {f,set,token}=fixture()
 set('schedule')
 const periods={school:[{start:990,end:1020,screen:true}],holiday:[]}
 const read=async()=>({linked:true,config:f.config,iphone:f.iphone,date,published:true,calendarMode:f.calendarMode,periods})
 assert.equal(await checkPhone(token,key,read,now),'ALLOW')
 f.calendarMode='manual'
 assert.equal(await checkPhone(token,key,read,now),'BLOCK')
 periods.actual=[{start:980,end:1000,screen:false}]
 assert.equal(await checkPhone(token,key,read,now),'BLOCK')
 periods.actual[0].screen=true
 assert.equal(await checkPhone(token,key,read,now),'ALLOW')
 assert.equal(await checkPhone(token,key,read,now+600000),'BLOCK')
 f.days[date]=[{id:'screen',icon:'ps5',start:980,end:1000}]
 assert.equal(phoneDecision(f,date,990,now).allowed,true)
})
test('invalid shortcut keys cannot look up any family, and HTTP responses are not cached',async()=>{
 const {token}=fixture()
 const read=async()=>assert.fail('should not query')
 for(const k of [undefined,'',token.slice(0,-1),token+'.',token.slice(0,-1)+(token.endsWith('a')?'b':'a')]){
  assert.equal(await checkPhone(k,key,read,now),'UNLINKED')
 }
 assert.equal(await checkPhone(token,'different',read,now),'UNLINKED')
 const headers={},res={setHeader(k,v){headers[k]=v},end(v){this.body=v}}
 await handler({method:'GET',url:'/api/iphone?key=invalid'},res)
 assert.equal(res.body,'UNLINKED')
 assert.match(headers['Cache-Control'],/no-store/)
 await handler({method:'POST',url:'/api/iphone'},res)
 assert.equal(res.statusCode,405)
})
