import {t} from './lang.js'
import {btn,art} from './ui.js'
import {star,icon} from './icons.js'
import {badgeIcons,boxTreats,medalBook,boxStatus,opportunities,plus,waitingTreats} from './model.js'

function chest(id){
 const fill=n=>'url(#'+id+n+')'
 return `<svg class="chest" aria-hidden="true" viewBox="0 0 180 150">
 <defs>
 <linearGradient id="${id}g" x2="0" y2="1"><stop stop-color="#fff5a8"/><stop offset=".32" stop-color="#ffcc41"/><stop offset=".78" stop-color="#f69a17"/><stop offset="1" stop-color="#db6711"/></linearGradient>
 <linearGradient id="${id}w" x2="0" y2="1"><stop stop-color="#45ded4"/><stop offset=".35" stop-color="#0aa69c"/><stop offset="1" stop-color="#02616a"/></linearGradient>
 </defs>
 <ellipse cx="90" cy="135" rx="70" ry="9" fill="#7f401f" opacity=".14"/>
 <g stroke="#71351e" stroke-width="3" stroke-linejoin="round">
 <rect x="25" y="65" width="130" height="68" rx="12" fill="${fill('g')}"/>
 <rect x="31" y="73" width="118" height="50" rx="5" fill="${fill('w')}" stroke="#06484c"/>
 <path d="M32 98h116" stroke="#025d60"/><path d="M32 101h116" stroke="#188887"/>
 <path d="M42 70h14v55H42zM124 70h14v55h-14z" fill="${fill('g')}" stroke-width="2"/>
 <g fill="#924713" stroke="none">${[49,131].map(x=>`<circle cx="${x}" cy="113" r="3"/>`).join('')}</g>
 <g class="lid">
 <path d="M21 73V58Q21 26 51 26h78q30 0 30 32v15Z" fill="${fill('g')}"/>
 <path d="M29 65v-7q0-24 23-24h76q23 0 23 24v7Z" fill="${fill('w')}" stroke="#06585e"/>
 <path d="M40 65V51q0-15 10-23h14q-10 10-10 23v14Zm100 0V51q0-15-10-23h-14q10 10 10 23v14Z" fill="${fill('g')}" stroke-width="2"/>
 <path d="M59 42h62" stroke="#96fff1" stroke-linecap="round" opacity=".7"/>
 <rect x="18" y="62" width="144" height="15" rx="5" fill="${fill('g')}"/>
 <path d="M23 66h133" stroke="#fff4ac" stroke-linecap="round"/>
 <path d="m90 49 11 14 18 4-9 16 1 18-21-6-21 6 1-18-9-16 18-4Z" fill="${fill('g')}"/>
 <path d="m90 54 9 12 14 3" fill="none" stroke="#fff6b6"/>
 <path d="M87 80a7 7 0 1 1 6 0l3 10H84Z" fill="#4e2b1d" stroke="none"/>
 </g></g>
 <path d="m24 11 4 12 11 4-11 4-4 13-4-13-11-4 11-4Zm127-5 3 8 8 3-8 3-3 8-3-8-8-3 8-3Zm15 73 3 9 8 3-8 3-3 10-3-10-8-3 8-3Z" fill="#ffc52b" stroke="#fffdeb" stroke-width="2"/>
 </svg>`
}
const medal=i=>`<span class="medal">${art(badgeIcons[i])}</span>`
const meter=b=>`<span class="box-meter">${Array.from({length:b.goal},(_,i)=>star(b.opened||i<b.count)).join('')}<bdi>${b.opened?b.goal:Math.min(b.count,b.goal)} / ${b.goal}</bdi></span>`
const albumButton=counts=>btn('album',icon('gift',20)+t('boxBook')+' <bdi>'+counts.filter(Boolean).length+' / '+counts.length+'</bdi>','album-btn')
const giftCard=activity=>btn('hearGift:'+activity,art(activity==='park'?'slide':activity)+`<span><small>${t('boxGift')}</small>${t('gift_'+activity)}</span>`+icon('sound'),'treat-card')
export function dailyBox(f,rows){
 const b=boxStatus(f,rows),{counts}=medalBook(f)
 const gifts=f.waitingTreats||waitingTreats(f)
 if(!f.published||!rows.length)return gifts.map(x=>giftCard(x.activity)).join('')+(counts.some(Boolean)?albumButton(counts):'')
 const action=b.opened?t('boxAgain'):b.ready?t('openBox'):b.pending>=b.left?t('boxWait'):t('boxEarn')
 return `<section class="box-strip ${b.ready?'unlocked':''}">
 ${btn('surprise',(b.opened?medal(b.pick):chest('homeChest'))+
 `<span class="box-copy"><strong>${t('boxTitle')}</strong>${meter(b)}<small>${action}</small></span>`+icon(b.ready?'arrow':'lock'),'day-box')}
 ${albumButton(counts)}</section>${gifts.map(x=>giftCard(x.activity)).join('')}`
}
export function lockedBox(b,counts){
 return `<div class="box-stage">${chest('waitChest')}${meter(b)}
 <p>${t(b.pending>=b.left?'boxWait':'boxRule')}</p></div>${albumButton(counts)}`
}
export function reveal(pick,counts,activity,fresh=false){
 return `<div class="box-stage reveal${fresh?' opening':''}">
 <div class="medal-stage">${fresh?chest('winChest'):''}${medal(pick)}</div>
 <h3>${t('box'+pick)}</h3>
 ${btn('hearMedal:'+pick,icon('sound',19)+t('listenAgain'),'medal-sound')}
 ${counts.every(Boolean)?'<strong>'+t('boxFull')+'</strong>':''}</div>
 ${activity?giftCard(activity):''}${albumButton(counts)}`
}
export function album(counts){
 return `<div class="medal-head"><strong>${t(counts.every(Boolean)?'boxFull':'boxCollected')}</strong><bdi>${counts.filter(Boolean).length} / ${counts.length}</bdi></div>
 <div class="medal-grid">${counts.map((n,i)=>btn('medal:'+i,
 (n?medal(i):'<span class="mystery">?</span>')+`<span>${n?t('box'+i):t('boxHidden')}</span>`+(n>1?'<bdi>× '+n+'</bdi>':''),n?'collected':'missing')).join('')}</div>`
}
export function familyBox(f,date,rows){
 const b=boxStatus(f,rows),pending=waitingTreats(f)
 return `<section class="panel family-box"><div class="row spaced"><h2>${t('boxTitle')}</h2>${meter(b)}</div>
 <p>${b.opened?t('boxOpened')+' · '+t('box'+b.pick):t('boxInfo')}</p>
 ${btn('planBox',icon('gift')+t('boxSecret'),'soft')}
 ${pending.length?'<h3>'+t('boxWaiting')+'</h3>':''}
 ${pending.map(x=>`<div class="row gift-row"><b>${t('gift_'+x.activity)}</b><bdi>${x.day}</bdi>${btn('deliverTreat:'+x.day+':'+x.activity,t('boxDelivered'),'primary')}</div>`).join('')}</section>`
}
export function boxSettings(f,date,rows){
 const b=boxStatus(f,rows)
 const option=(v,label,selected)=>`<option value="${v}" ${v===selected?'selected':''}>${label}</option>`
 const plan=(day,name,key)=>{
  const pick=f.boxPlans?.[day]??-1,gift=f.treatPlans?.[day]||''
  return `<fieldset><legend>${t(name)}</legend>
  <label>${t('boxMedal')}<select name="${name}">${option(-1,t('boxAuto'),pick)}${badgeIcons.map((_,i)=>option(i,t('box'+i),pick)).join('')}</select></label>
  <label>${t('boxGift')}<select name="${key}">${option('',t('boxOnly'),gift)}${boxTreats.map(a=>option(a,t('gift_'+a),gift)).join('')}</select></label></fieldset>`
 }
 const possible=opportunities(rows).filter(x=>x.goal).length
 return `<div class="box-settings"><input type="hidden" name="todayDate" value="${date}"><input type="hidden" name="revision" value="${f.boxRevision||0}">
 <label>${t('boxDaily')}<select name="goal">${[1,2,3,4,5].map(n=>option(n,n,b.goal)).join('')}</select></label>
 ${b.opened?'<p>'+t('boxOpened')+'</p>':`<p class="box-warning" data-limit="${possible}" ${b.goal<=possible?'hidden':''}>${t('boxWarning')}</p>${plan(date,'today','giftToday')}`}
 ${plan(plus(date,1),'tomorrow','giftTomorrow')}<p>${t('boxSecretHint')}</p></div>`
}
