import {art,txt} from './ui.js'
import {rewardIcon} from './badges.js'
import {icon,star} from './icons.js'
import {t} from './lang.js'

// Only a transition to a paid order can trigger this display. Never write a balance here.
export function approvedRewards(previous,current){
 if(!previous||current.role!=='child'||previous.role!=='child'||previous.session!==current.session)return []
 const old=new Map((previous.data?.orders||[]).map(o=>[o.id,o.state]))
 return current.data.orders.filter(o=>{
  if(o.state!=='scheduled'&&o.state!=='delivered')return false
  if(!Number.isInteger(o.paidBalance)||o.paidBalance<0)return false
  return old.get(o.id)==='requested'||(!old.has(o.id)&&o.approved>previous.now)
 }).sort((a,b)=>a.approved-b.approved)
}

export function countdown({reward,paidBalance}){
 return Array.from({length:reward.cost+1},(_,i)=>paidBalance+reward.cost-i)
}

let cancel
export function stopReceipt(){cancel?.()}
export function showReceipts(app,orders,balance,announce){
 stopReceipt()
 if(!orders.length)return
 const setTotal=value=>{
  const total=app.querySelector('.child .balance strong')
  if(total)total.textContent=String(value)
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const card=document.createElement('section')
 card.className='spend-receipt'
 card.setAttribute('role','status')
 document.body.append(card)
 let timer
 cancel=()=>{
  clearTimeout(timer)
  card.remove()
  setTotal(balance)
  cancel=null
 }
 const show=index=>{
  const order=orders[index]
  if(!order){stopReceipt();return}
  const {reward,paidBalance}=order,values=countdown(order)
  const draw=Math.min(reward.cost,8)
  card.innerHTML=`<div class="receipt-art">${art(rewardIcon(reward))}</div>
   <div class="receipt-copy">
   <strong>${icon('check',19)}${t(order.kit?'kitReady':'rewardApproved')}</strong>
   <b>${txt(reward)}</b>
   <div class="receipt-cost" aria-hidden="true"><bdi dir="ltr">−${reward.cost}</bdi>
    ${Array.from({length:draw},()=>star()).join('')}</div>
   <div class="receipt-total">${t('myStars')} <bdi dir="ltr">${values[0]} → <b>${values[0]}</b></bdi> ${star()}</div></div>`
  const count=card.querySelector('.receipt-total b')
  const stars=card.querySelectorAll('.receipt-cost .star')
  const step=i=>{
   count.textContent=String(values[i])
   if(paidBalance===balance)setTotal(values[i])
   for(let n=0;n<Math.floor(draw*i/reward.cost);n++)stars[n].classList.remove('lit')
   if(i===reward.cost){
    timer=setTimeout(()=>show(index+1),reduced?3500:2200)
   }else{
    timer=setTimeout(()=>step(i+1),i?Math.min(420,3200/reward.cost):550)
   }
  }
  step(reduced?reward.cost:0)
  announce(reward)
 }
 show(0)
}
