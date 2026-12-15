// Split lists on whole grid rows using the space left below the child header.
let observer,view,anchor,turn=()=>{}
export const turnPage=delta=>turn(delta)
export function fitChild(root){
 observer?.disconnect()
 turn=()=>{}
 const child=root.querySelector('.child')
 if(view!==child?.dataset.view){view=child?.dataset.view;anchor=null}
 if(!child)return
 if(+child.dataset.unread){
  const badge=document.createElement('bdi')
  badge.className='inbox-count'
  badge.textContent=child.dataset.unread
  root.querySelector('[data-do="page:extrasTitle"]')?.append(badge)
 }
 const list=child.querySelector('[data-pages]')
 if(!list)return
 const controls=child.querySelector('.page-controls')
 const prev=controls.querySelector('.prev'),next=controls.querySelector('.next'),counter=controls.querySelector('bdi')
 const items=[...list.children].flatMap(node=>node.matches('.voice-tasks,.inbox')?[...node.children]:[node])
 if(!items.length)return
 if(anchor==null)anchor=Math.max(0,items.findIndex(node=>node.classList.contains('current')))
 const fit=()=>{
  for(const node of items)node.hidden=false
  list.scrollTop=0
  const style=getComputedStyle(list)
  const space=list.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom)
  const starts=[0]
  let top=items[0].offsetTop
  for(const [i,node] of items.entries()){
   if(node.offsetTop>top&&node.offsetTop+node.offsetHeight-top>space+1){
    starts.push(i)
    top=node.offsetTop
   }
  }
  let index=starts.findLastIndex(i=>i<=anchor)
  turn=delta=>{
   index=Math.max(0,Math.min(starts.length-1,index+delta))
   if(delta)anchor=starts[index]
   items.forEach((node,i)=>{node.hidden=i<starts[index]||i>=(starts[index+1]??items.length)})
   list.scrollTop=0
   prev.disabled=index===0
   next.disabled=index===starts.length-1
   prev.hidden=next.hidden=counter.hidden=starts.length===1
   counter.textContent=(index+1)+' / '+starts.length
  }
  turn(0)
 }
 fit()
 observer=new ResizeObserver(fit)
 observer.observe(list)
}
