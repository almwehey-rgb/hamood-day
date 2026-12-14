import {art,esc} from './ui.js'
import {rewardChoices,isPicture} from './badges.js'
import {t,stars} from './lang.js'

const action=(id,label)=>`<button type="button" class="soft" data-design="${id}">${t(label)}</button>`
export function designerPanel(){
 return `<section class="designer">
 <div class="design-head"><b>${t('rewardArt')}</b>${action('more','moreIcons')}</div>
 <div id="designChoices"></div>
 <div class="design-preview"><div id="previewArt"></div><small role="status" id="designStatus"></small></div>
 <div class="design-head">
 <label class="soft upload-picture">${t('fromDevice')}<input type="file" accept="image/*"></label>
 ${action('suggest','useStars')}</div>
 <details><summary>${t('generateIcon')} · OpenAI</summary>
 <small>${t('artNotice')}</small>
 <label class="checkline"><input type="checkbox">${t('artConsent')}</label>
 ${action('draw','generateIcon')}</details>
 <small class="access-note"></small></section>`
}

async function thumbnail(src){
 const img=new Image()
 img.src=src
 await img.decode()
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 canvas.width=canvas.height=384
 ctx.fillStyle='#fff'
 ctx.fillRect(0,0,384,384)
 const fit=384/Math.max(img.naturalWidth,img.naturalHeight)
 const w=img.naturalWidth*fit,h=img.naturalHeight*fit
 ctx.drawImage(img,(384-w)/2,(384-h)/2,w,h)
 for(const q of [.9,.75,.55,.4]){
  const jpeg=canvas.toDataURL('image/jpeg',q).split(',')[1]
  if(jpeg.length<106660)return jpeg
 }
 throw Error('PHOTO')
}

export function setupDesigner(form,state,api){
 const {ar,en,icon,cost}=form.elements
 const panel=form.querySelector('.designer')
 const query=selector=>panel.querySelector(selector)
 const button=id=>query('[data-design="'+id+'"]')
 const status=query('#designStatus'),choices=query('#designChoices'),preview=query('#previewArt')
 const file=query('input[type=file]'),confirm=query('input[type=checkbox]'),draw=button('draw')
 const title=()=>ar.value.trim()||en.value.trim()
 const suggest=()=>rewardChoices(title(),state.data.rewardMemory)
 const images=new Map()
 let round=0,shown=[],selected=icon.value,loading=false
 const tile=k=>images.has(k)?`<img class="tile reward-picture" alt="" src="data:image/jpeg;base64,${images.get(k)}">`:art(k)
 function render(){
  choices.innerHTML=shown.map((k,i)=>`<button type="button" data-pick="${i}" aria-label="${esc(t('rewardArt'))} ${i+1}" aria-pressed="${k===selected}">${tile(k)}</button>`).join('')
  preview.innerHTML=tile(selected)
  button('suggest').textContent=t('useStars')+' · '+stars(suggest().cost)
  form.querySelector('.ps5-shortcut')?.setAttribute('aria-pressed',String(selected==='ps5'))
 }
 function select(k){
  if(![...icon.options].some(o=>o.value===k))icon.add(new Option(t(images.has(k)||isPicture(k)?'rewardCustom':'generated'),k))
  icon.value=k
  icon.dataset.manual='yes'
  selected=k
  status.textContent=t('artPicked')
  render()
 }
 function local(reset=false){
  const {options,prior,matched}=suggest()
  round=0
  shown=options
  if(reset){
   icon.value='auto'
   icon.dataset.manual='no'
   confirm.checked=false
   draw.disabled=true
   draw.textContent=t('generateIcon')
  }
  selected=icon.value==='auto'?shown[0]:icon.value
  if(!shown.includes(selected))shown=[selected,...shown.slice(0,2)]
  status.textContent=t(prior&&shown[0]===prior.icon?'rewardRemembered':matched?'designMatch':'iconNotice')
  render()
 }
 function lock(value){
  loading=value
  for(const node of [ar,en,icon,file,confirm,button('more'),form.querySelector('.ps5-shortcut'),form.querySelector('[type=submit]')])node.disabled=value
  choices.inert=value
  draw.disabled=value||!confirm.checked
 }
 function add(jpeg){
  const key='pending-'+images.size
  images.set(key,jpeg)
  return key
 }
 local()
 ar.oninput=()=>local(true)
 en.oninput=()=>{if(!ar.value.trim())local(true)}
 icon.onchange=()=>icon.value==='auto'?local(true):select(icon.value)
 choices.onclick=e=>{
  const pick=e.target.closest('[data-pick]')
  if(pick&&!loading)select(shown[+pick.dataset.pick])
 }
 button('suggest').onclick=()=>{cost.value=suggest().cost}
 button('more').onclick=()=>{
  round=(round+1)%3
  shown=rewardChoices(title(),state.data.rewardMemory,round).options
  status.textContent=t('artChoose')
  render()
 }
 if(state.demo||!state.owner){
  query('details').hidden=true
  query('.access-note').textContent=t(state.demo?'artLogin':'artOwner')
  if(state.demo)file.parentElement.hidden=true
 }
 file.onchange=async()=>{
  const image=file.files[0]
  if(!image||loading)return
  file.value=''
  if(!image.type.startsWith('image/')||image.size>=12*1024*1024){status.textContent=t('artUpload');return}
  lock(true)
  const url=URL.createObjectURL(image)
  try{
   const k=add(await thumbnail(url))
   shown=[k,...shown.slice(0,2)]
   select(k)
  }catch{status.textContent=t('artUpload')}
  finally{URL.revokeObjectURL(url);lock(false)}
 }
 draw.disabled=true
 confirm.onchange=()=>{draw.disabled=!confirm.checked}
 draw.onclick=async()=>{
  const name=title()
  if(!name){status.textContent=t('artTitle');ar.focus();return}
  if(loading||state.demo||!state.owner||!confirm.checked)return
  confirm.checked=false
  lock(true)
  status.textContent=t('artWait')
  try{
   const result=await api({op:'rewardDesign',name,session:state.session,grantOnly:true})
   if(!form.isConnected)return
   if(!result.images){
    status.textContent=t(({paused:'artPaused',access:'artAccess',limit:'artLimit',busy:'artBusy'})[result.reason]||'artFail')
    return
   }
   const files=await Promise.all(result.images.map(x=>thumbnail('data:image/jpeg;base64,'+x)))
   shown=files.map(add)
   select(shown[0])
   status.textContent=t('artChoose')
   button('more').textContent=t('localIcons')
   draw.textContent=t('moreArt')
  }catch{status.textContent=t('artFail')}
  finally{lock(false);choices.scrollIntoView({block:'nearest'})}
 }
 form.savePicture=async()=>{
  if(loading)return
  if(!images.has(selected))return selected
  lock(true)
  try{
   const result=await api({op:'rewardPicture',session:state.session,jpeg:images.get(selected)})
   if(!isPicture(result.icon))throw Error('PHOTO')
   return result.icon
  }finally{lock(false)}
 }
}
