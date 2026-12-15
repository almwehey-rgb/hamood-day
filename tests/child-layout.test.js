import test from 'node:test'
import assert from 'node:assert/strict'
import {demo} from '../public/demo.js'
import {prepare} from '../public/model.js'
import {childPage} from '../public/ui.js'
import {fitChild,turnPage} from '../public/pages.js'

test('home keeps the selected game, all games shortcut and child actions within a compact dashboard',()=>{
 const s=demo()
 s.data.days={};s.data.exceptions={}
 s.now=Date.parse('2026-12-15T12:00:00Z')
 const {current}=prepare(s.data,s.now)
 current.choice='mom'
 const html=childPage(s,'home',s.now)
 assert.equal((html.match(/data-do="choice:/g)||[]).length,3)
 assert.match(html,/data-do="choice:mom"/)
 for(const action of ['choices','done','help','break','feel','profile','surprise','page:extrasTitle','page:rewards']){
  assert.ok(html.includes('data-do="'+action+'"'),action)
 }
 assert.doesNotMatch(html,/data-pages|class="panel voice-tasks"/)
 for(const page of ['day','rewards','extrasTitle']){
  const list=childPage(s,page,s.now)
  assert.match(list,/data-pages/)
  assert.match(list,/data-do="turn:-1"/)
  assert.match(list,/data-do="turn:1"/)
 }
})
test('page turns keep full grid rows together and adapt to available height',()=>{
 const savedStyle=global.getComputedStyle,savedObserver=global.ResizeObserver
 let resize
 global.getComputedStyle=()=>({paddingTop:'0',paddingBottom:'0'})
 global.ResizeObserver=class{constructor(fn){resize=fn} observe(){} disconnect(){}}
 try{
  const items=[0,0,80,80,160,160].map((offsetTop,i)=>({offsetTop,offsetHeight:70,
   matches:()=>false,classList:{contains:()=>i===4}}))
  const list={clientHeight:155,children:items}
  const controls={prev:{},next:{},counter:{},querySelector(k){return k==='bdi'?this.counter:this[k.slice(1)]}}
  const child={dataset:{view:'day',unread:'0'},querySelector:key=>key==='[data-pages]'?list:controls}
  const visible=()=>items.flatMap((node,i)=>node.hidden?[]:[i])
  fitChild({querySelector:()=>child})
  assert.deepEqual(visible(),[4,5])
  assert.equal(controls.next.disabled,true)
  turnPage(-1)
  assert.deepEqual(visible(),[0,1,2,3])
  assert.equal(controls.prev.disabled,true)
  list.clientHeight=79;resize()
  turnPage(1)
  assert.deepEqual(visible(),[2,3])
  list.clientHeight=300;resize()
  assert.equal(controls.prev.hidden,true)
  assert.deepEqual(visible(),[0,1,2,3,4,5])
 }finally{
  fitChild({querySelector:()=>null})
  global.getComputedStyle=savedStyle;global.ResizeObserver=savedObserver
 }
})
