import {wardrobe,outfit,dressed,owns,patch} from './outfits.js'
import {lang,t,stars} from './lang.js'
import {colors,spendable} from './model.js'
import {btn,txt,player} from './ui.js'
const say=(a,b)=>lang==='ar'?a:b
export function boutique(f,id){
 const item=outfit(id)||wardrobe[0]
 const owned=owns(f,item.id),on=f.profile.outfit?.[item.slot]===item.id
 const p=dressed(f.profile,item.id),funds=spendable(f)
 const pending=r=>f.orders.some(o=>o.kit&&o.reward.id===r.id&&o.state==='requested')
 const action=owned?btn('wear:'+item.id,on?say('أشيلها','Take off'):say('ألبسها','Wear it'),'primary'):
  pending(item)?`<b>⌛ ${t('requested')}</b>`:funds>=item.cost?btn('buyKit:'+item.id,t('requestPrize')+' · '+stars(item.cost),'primary'):
  `<b>${stars(item.cost-funds,true)}</b>`
 const kit=p.outfit
 const slots=[['shirt',say('ملابس','Clothes')],['hat',say('قبعات','Hats')],['pin',say('شارات','Badges')]]
 return `<div class="boutique" data-preview="${item.id}">
 <div class="look-stage">
 <button type="button" class="doll" data-do="cheer" style="--jersey:${outfit(kit.shirt)?.base||colors[p.color]}" aria-label="${say('كفّك يا بطل','High five')}">
 <span class="stand"></span><span class="figure ${kit.shirt==='kit-hero'?'cape':''}">
 <i class="legs"></i><i class="arm"></i><i class="arm waving"></i>
 <span class="body-shirt">${kit.shirt?patch(kit.shirt,p.number):`<span>${p.number||'★'}</span>`}${patch(kit.pin)}</span>
 ${player({...p,color:0,number:0,outfit:{hat:kit.hat}})}</span></button>
 <div class="try-copy"><small>${on?say('لابسها الحين','Wearing now'):say('جرّبها بلاش','Free preview')}</small><h3>${txt(item)}</h3>${action}</div></div>
 <div class="kit-info"><b>⭐ ${funds} · ${say('متاح','Available')}</b>${btn('editLook',say('تغيير شخصيتي','Edit profile'),'soft')}</div>
 <div class="kit-tabs">${slots.map(([slot,label])=>btn('tryKit:'+wardrobe.find(x=>x.slot===slot).id,label,slot===item.slot?'primary':'outline','aria-pressed="'+(slot===item.slot)+'"')).join('')}</div>
 <div class="kit-rack">${wardrobe.filter(r=>r.slot===item.slot).map(r=>btn('tryKit:'+r.id,`${patch(r.id,p.number)}<b>${txt(r)}</b><small>${owns(f,r.id)?(p.outfit[r.slot]===r.id?'✓ '+say('لابسها','On'):say('عندي','Owned')):pending(r)?'⌛':r.cost+' ⭐'}</small>`,'kit-piece','aria-pressed="'+(r.id===item.id)+'" aria-label="'+txt(r)+'"')).join('')}</div>
 ${btn('testMarin','🔊 '+t(f.profile.sound?'testMarin':'enableMarin'),'soft sound-check')}
 <small>${say('تقدر تجرّب كل شي. إذا وافقوا أهلك، تنخصم النجوم وتصير القطعة لك.','Try anything. A parent approves before stars are spent. You keep the item.')}</small></div>`
}
