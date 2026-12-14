import test from 'node:test'
import assert from 'node:assert/strict'
import {family,defaults,apply,prepare,childView,asSchedule,validate} from '../public/model.js'
import {childPage} from '../public/ui.js'
import {adultPage,ideas,startEdit,trainForm} from '../public/adult.js'
import {demo} from '../public/demo.js'

const now=Date.parse('2026-12-14T03:40:00Z')
function routine(){
 const f=family('family','child'),config=defaults()
 for(const k of ['school','holiday'])config[k][0].morning=true
 const adult=(a,by='parent')=>apply(f,a,'adult',by,now,crypto.randomUUID())
 const child=(key,rid)=>apply(f,{op:'done',key},'child','kid',now,rid)
 adult({op:'publish',config,version:0,confirm:true})
 return {f,child,adult,...prepare(f,now)}
}
test('Each of four steps needs its own review and earns once across parents',()=>{
 const {f,current,child,adult,date}=routine(),sources=new Set()
 assert.equal(current.steps.length,4)
 assert.throws(()=>child(current.key,'parent-row'),/EXPIRED/)
 for(const x of current.steps){
  const request=crypto.randomUUID()
  child(x.key,request);child(x.key,'repeat')
  assert.equal(x.state,'pending')
  assert.equal(f.balance,sources.size)
  const action={op:'review',key:x.key,value:'approved',request}
  assert.throws(()=>apply(f,action,'child','kid',now,'bad'),/FORBIDDEN/)
  const entry=adult(action)
  assert.equal(entry.amount,1)
  sources.add(entry.source)
  assert.throws(()=>adult(action,'other'),/ALREADY_REVIEWED/)
 }
 assert.equal(sources.size,4)
 assert.equal(f.balance,4)
 const row=childView(f,now).days[date][0]
 assert.equal(row.state,'done')
 for(const x of row.steps)for(const field of ['request','by','reviewed','assisted'])assert.ok(!(field in x))
 assert.equal(asSchedule([row])[0].morning,true)
 const next=prepare(f,now+86400000).current
 assert.ok(next.steps.every(x=>x.state==='open'&&!sources.has(x.key)))
 const holiday=prepare(f,Date.parse('2026-12-18T05:05Z')).current
 assert.equal(holiday.steps.length,4)
})
test('Morning reattempts stay separate and the schedule keeps finished steps',()=>{
 const {f,child,adult,current,date,rows}=routine()
 const [first,second]=current.steps
 child(first.key,'original')
 adult({op:'review',value:'needs_help',key:first.key,request:'original'})
 child(first.key,'retry')
 assert.throws(()=>adult({op:'review',value:'approved',key:first.key,request:'original'}),/ALREADY_REVIEWED/)
 adult({op:'review',value:'approved',key:first.key,request:'retry'})
 adult({op:'exception',date,rows:asSchedule(rows),version:1})
 assert.equal(prepare(f,now).current.steps[0].state,'approved')
 assert.equal(second.state,'open')
 assert.throws(()=>apply(f,{op:'done',key:second.key},'child','kid',now+3600000,'late'),/EXPIRED/)
 assert.equal(f.balance,1)
 const c=defaults();c.school[0].morning=true;c.school[0].goal='tidy'
 assert.throws(()=>validate(c),/INVALID/)
})
test('Child, adult and weekly views share step status. Suggestions stay optional',()=>{
 const {f,current,child}=routine(),s={...demo(),data:f,now}
 startEdit(f,'2026-12-14')
 assert.equal(childPage(s,'home',now).match(/data-do="step:/g).length,4)
 child(current.steps[1].key,'wash')
 assert.match(childPage(s,'day',now),/step waiting/)
 assert.match(adultPage(s,'dashboard',now),/review:2026-12-14_ready.wash:approved/)
 assert.match(adultPage(s,'week',now),/أغسل ويهي/)
 const training=adultPage(s,'training',now)
 assert.match(training,/بسيارات الألعاب/)
 assert.equal(training.match(/data-do="idea:/g).length,ideas.length)
 const original=f.config.rewards.length
 for(const [i,r] of ideas.entries()){
  assert.ok(trainForm(false,original,i).includes(r.ar))
  const config=structuredClone(f.config)
  config.rewards.push({...r,id:'suggestion',active:true});validate(config)
 }
 assert.equal(f.config.rewards.length,original)
})
