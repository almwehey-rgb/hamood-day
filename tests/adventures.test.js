import test from 'node:test'
import assert from 'node:assert/strict'
import {adventures} from '../public/salem.js'
import {demo} from '../public/demo.js'
import {apply,prepare,childView} from '../public/model.js'
import {tonight} from '../public/bedtime-books.js'
import {showLibrary,storyPicker} from '../public/family-days.js'

for(const book of adventures){
 test(book.id+' has complete paths and no unreachable scenes',()=>{
  const visited=new Set()
  function explore(key,path=[]){
   assert.ok(!path.includes(key),key)
   const scene=book.scenes[key]
   visited.add(key)
   assert.ok(scene.title&&scene.text&&[0,1,2,3].includes(scene.art))
   const trail=[...path,key]
   if(scene.choices){
    assert.ok(scene.ask)
    assert.equal(new Set(scene.choices.map(c=>c[1])).size,2)
    return scene.choices.reduce((n,[,to])=>n+explore(to,trail),0)
   }
   if(scene.next)return explore(scene.next,trail)
   assert.ok(scene.ask)
   assert.equal(trail.length,book.length)
   return 1
  }
  assert.equal(explore('start'),8)
  assert.equal(visited.size,Object.keys(book.scenes).length)
 })
}
test('the opening football decision changes the score for either last play',()=>{
 const {scenes}=adventures.find(book=>book.id==='school-whistle')
 const [stop,shoot]=scenes.whistle.choices.map(([,key])=>scenes[key])
 for(const [,repair] of stop.choices)assert.equal(scenes[repair].next,'lastReady')
 for(const [,repair] of shoot.choices)assert.equal(scenes[repair].next,'lastRush')
 for(const [index,[label,win]] of scenes.lastReady.choices.entries()){
  const [sameLabel,draw]=scenes.lastRush.choices[index]
  assert.equal(label,sameLabel)
  assert.match(scenes[win].text,/اثنين واحد/)
  assert.match(scenes[draw].text,/واحد واحد/)
 }
})
test('the starting pace determines the race winner and each replay keeps that result',()=>{
 const {scenes}=adventures.find(book=>book.id==='school-race')
 for(const [index,[,pace]] of scenes.noise.choices.entries()){
  const expectedWinner=index===0?'حمّود':'عمّور'
  const sandal=scenes[scenes[pace].next]
  for(const [,reply] of sandal.choices){
   const finish=scenes[scenes[reply].next]
   assert.equal(finish.title,expectedWinner+' يفوز بنصّ خطوة')
   for(const [,ending] of finish.choices){
    assert.ok(ending.startsWith(index===0?'hamood':'amour'))
    assert.ok(scenes[ending].ask)
   }
  }
 }
})
test('the first moon choice changes both the evidence and the ending for every later choice',()=>{
 const {scenes}=adventures.find(book=>book.id==='salem-three')
 const [sound,card]=scenes.message.choices.map(([,target])=>scenes[scenes[target].next])
 assert.match(sound.text,/صوت سالم من مقطع قديم/)
 assert.match(card.text,/اسم المستخدم غير/)
 for(const [index,[label,help]] of scenes[sound.next].choices.entries()){
  const [cardLabel,cardHelp]=scenes[card.next].choices[index]
  assert.equal(label,cardLabel)
  const soundLaunch=scenes[scenes[scenes[help].next].next]
  const cardLaunch=scenes[scenes[scenes[cardHelp].next].next]
  for(const [commandIndex,[command,soundEnding]] of soundLaunch.choices.entries()){
   const [cardCommand,cardEnding]=cardLaunch.choices[commandIndex]
   assert.equal(command,cardCommand)
   assert.match(scenes[soundEnding].text,/إذاع/)
   assert.match(scenes[cardEnding].text,/جواز/)
  }
 }
})
test('interactive titles appear in both libraries and sync only their IDs',()=>{
 const now=Date.parse('2026-12-14T15:35:00Z'),{data:f}=demo()
 const {date,current}=prepare(f,now)
 let library
 showLibrary((_,html)=>{library=html},[])
 for(const {id,story} of adventures){
  assert.ok(library.includes('book:'+id))
  assert.ok(storyPicker(f).includes('pickStory:'+id))
  assert.ok(storyPicker(f,null,0,true).includes('previewPick:'+id))
  apply(f,{op:'pickStory',id,key:current.key},'child','test',now,'test')
  assert.equal(tonight(childView(f,now),date).story,story)
  assert.equal(tonight(f,date).story,story)
 }
})
