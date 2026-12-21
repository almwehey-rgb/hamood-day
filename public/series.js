import {panelMarkup,sceneKey} from './story-art.js'
// The book contains all routes. Only the current scene is mounted.
// A child's own idea lives only in this open reader.
export const lessons=['اختَر لي سلوك واحد','انتظار الدور','تهدئة الاندفاع','اللعب النظيف','احترام كلمة «بس»','الاعتذار بعد المزح','التعاون','الصدق','الاستئذان','الصبر','المشاركة','اللطف']
export const seriesId='hamood-friends-v1'
export function sceneAt(book,step,path,idea=''){
 const route=book[{a:'left',b:'right',own:'own'}[path[0]]]
 const own=!book.c&&path[0]==='own'&&idea
 switch(step){
  case 1:return {text:book.start,ask:book.ask,buttons:[book.a,book.b,...(book.c?[book.c]:[])]}
  case 2:return {text:route.after,idea:own}
  case 3:return {text:route.challenge,ask:route.ask,buttons:[route.a,route.b]}
  case 4:return {text:path[1]==='a'?route.resultA:route.resultB}
  case 5:return {text:route.last,ask:route.lastAsk??book.lastAsk,buttons:[route.lastA??book.lastA,route.lastB??book.lastB]}
  case 6:return {text:path[2]==='a'?route.endA:route.endB,ask:route.question,idea:own}
 }
}
export function mountSeries(host,book,finish,id,art){
 let step=1,idea='',path=[]
 const el=(tag,text,cls='')=>{
  const node=document.createElement(tag)
  if(text)node.textContent=text
  node.className=cls
  return node
 }
 const button=(label,action,cls='soft')=>{
  const b=el('button',label,cls)
  b.type='button'
  b.onclick=action
  return b
 }
 function forward(choice){
  if(choice)path[(step-1)/2]=choice
  step++
  draw()
 }
 function draw(){
  const scene=sceneAt(book,step,path,idea)
  const bar=el('div','','series-progress')
  bar.append(el('strong','حمّود وربعه'),el('bdi',step+' / 6'))
  host.replaceChildren(bar,el('h3',book.title))
  const frame=el('div','','scene-frame')
  host.append(frame)
  host.refreshArt=()=>{
   const key=sceneKey(step,path)
   const html=panelMarkup(id,art,key)
   if(html&&!frame.firstChild){
    frame.innerHTML=html
    frame.querySelector('img').onerror=()=>frame.replaceChildren()
   }
  }
  host.refreshArt()
  if(scene.idea)host.append(el('div','فكرة حمّود «'+scene.idea+'»','series-idea'))
  host.append(el('div',scene.text,'passage'))
  if(scene.ask)host.append(el('strong',scene.ask,'series-ask'))
  if(scene.buttons){
   const box=el('div','','series-choices')
   scene.buttons.forEach((label,i)=>box.append(button(label,()=>forward(['a','b','own'][i]),'primary')))
   host.append(box)
  }
  if(step===1&&!book.c){
   const details=el('details')
   const input=el('input')
   input.maxLength=100
   input.autocomplete='off'
   input.dir='auto'
   input.placeholder='اكتبوا شنو اقترح حمّود'
   input.setAttribute('aria-label','اقتراح حمّود')
   input.value=idea
   const go=button('نجرب فكرتي',()=>{idea=input.value.trim();if(idea)forward('own')},'primary')
   input.oninput=()=>{go.disabled=!input.value.trim()}
   input.oninput()
   input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();go.click()}}
   details.append(el('summary','💡 عندي فكرة ثانية'),input,el('small','تظل فكرتك على هالجهاز بس، بهالقراءة.'),go)
   host.append(details)
  }
  const nav=el('div','','series-nav')
  if(step>1)nav.append(button('السابق',()=>{step--;path.length=Math.floor(step/2);draw()}))
  if(step===6){
   nav.append(button('نلعب مرّة ثانية',()=>{step=1;idea='';path=[];draw()}),finish)
  }else if(!scene.buttons)nav.append(button('نكمّل',()=>forward(),'primary'))
  host.append(nav)
  host.closest('dialog').scrollTop=0
 }
 draw()
}

