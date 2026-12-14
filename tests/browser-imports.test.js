import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {validate,defaults,childView,moods} from '../public/model.js'
import {applyNap,startEdit,trainForm,rowForm,adultPage} from '../public/adult.js'
import {demo} from '../public/demo.js'
import {childPage,emotion} from '../public/ui.js'
import {language} from '../public/lang.js'

test('Browser entry module parses and reaches DOM initialization', async()=>{
 await assert.rejects(import('../public/app.js'),/document is not defined/)
})
test('All offline shell files are present',()=>{
 const files=readFileSync('public/sw.js','utf8').split('const files=')[1].split('\n')[0]
 for(const url of JSON.parse(files.replaceAll("'",'"'))) assert.ok(existsSync('public'+url),url)
})
test('Both directions and the child screens render without an invalid label',()=>{
 global.document={documentElement:{}}
 try{
 const s=demo()
 for(const l of ['ar','en']){
  language(l)
  assert.equal(document.documentElement.dir,l==='ar'?'rtl':'ltr')
  for(const page of ['home','day','rewards']){
   const html=childPage(s,page,s.now)
   assert.doesNotMatch(html,/undefined|Check the fields|راجع الحقول/)
  }
 }
 }finally{language('ar');delete global.document}
})
test('PS5 is available in the editor and validated for existing rewards',()=>{
 const s=demo();s.data.config.rewards[0].icon='ps5'
 validate(s.data.config)
 startEdit(s.data,'2026-12-14')
 assert.match(trainForm(false,0),/value="ps5" selected/)
 assert.match(rowForm(0),/data-do="ps5"/)
 assert.match(childPage(s,'home',s.now),/ps5.png/)
 assert.match(adultPage(s,'dashboard',s.now),/data-do="picture"/)
})
test('Lunch shows chicken machboos across views without changing the snack or dinner',()=>{
 const s=demo(),config=s.data.config
 validate(config)
 for(const k of ['school','holiday']){
  const iconFor=id=>config[k].find(x=>x.id===id).icon
  assert.equal(iconFor('lunch'),'machboos')
  assert.equal(iconFor('snack'),'food')
  assert.equal(iconFor('dinner'),'food')
 }
 startEdit(s.data,'2026-12-14')
 assert.match(rowForm(2),/value="machboos" selected/)
 const lunch=Date.parse('2026-12-14T10:45:00Z')
 assert.match(childPage(s,'home',lunch),/class="picture"><img class="tile machboos"/)
 assert.match(childPage(s,'home',lunch-3600000),/class="smallpic"><img class="tile machboos"/)
 assert.match(childPage(s,'day',lunch),/machboos.png/)
 assert.match(adultPage(s,'dashboard',lunch),/machboos.png/)
})
test('Reward cards separate the goal, progress and request, including pending requests',()=>{
 const s=demo(),f=s.data
 f.config.rewards.push(...[3,4,8].map((cost,i)=>({...f.config.rewards[i],id:'extra'+i,cost})))
 f.profile.target='extra1'
 f.balance=4
 let html=childPage(s,'rewards',s.now)
 assert.equal(html.match(/<article class="reward/g).length,6)
 assert.equal(html.match(/class="reward-actions"/g).length,6)
 assert.equal(html.match(/class="reward selected"/g).length,1)
 assert.match(html,/data-do="carInfo"/)
 assert.doesNotMatch(html,/data-do="target:extra1"|data-do="request:extra2"/)
 assert.match(html,/data-do="request:extra1"/)
 f.orders.push({reward:f.config.rewards[4],state:'requested'})
 html=childPage(s,'rewards',s.now)
 assert.match(html,/class="reward-wait"/)
 assert.doesNotMatch(html,/data-do="request:extra1"/)
})
test('Extra tasks remain discoverable when empty and only parents can create recordings',()=>{
 const s={...demo(),demo:false,voices:[]}
 const nav=/data-do="page:extrasTitle"/
 const add=/data-do="addTask"/
 assert.match(childPage(s,'home',s.now),nav)
 const inbox=childPage(s,'extrasTitle',s.now)
 assert.match(inbox,/data-do="voiceLogin"/)
 assert.doesNotMatch(inbox,add)
 assert.match(adultPage(s,'dashboard',s.now),nav)
 assert.match(adultPage(s,'extrasTitle',s.now),add)
 s.demo=true
 for(const draw of [adultPage,childPage]){
  const page=draw(s,'extrasTitle',s.now)
  assert.match(page,/data-do="voiceLogin"/)
  assert.doesNotMatch(page,add)
 }
})
test('Nine distinct mood tiles and the latest feeling on the family home screen',()=>{
 const positions=moods.map(k=>emotion(k).match(/background-position:([^"]+)/)[1])
 assert.equal(new Set(positions).size,9)
 const s=demo()
 s.data.feeling={value:'sleepy',until:s.now+10000}
 const view=childView(s.data,s.now)
 assert.equal(view.feeling.value,'sleepy')
 const home=childPage({...s,data:view,demo:false,hasArt:true},'home',s.now)
 assert.ok(home.includes(emotion('sleepy')))
 assert.ok(!childPage({...s,hasArt:true},'home',s.now).includes(emotion('sleepy')))
 assert.equal(childView(s.data,s.now+10000).feeling,undefined)
})
test('Optional nap appears in both schedules without duplicating a slot',()=>{
 const c=defaults();Object.assign(c,{nap:true,napStart:840,napEnd:870})
 applyNap(c);applyNap(c);validate(c)
 for(const k of ['school','holiday'])assert.equal(c[k].filter(r=>r.id==='auto-nap').length,1)
})
