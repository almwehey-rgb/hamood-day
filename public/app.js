import {approvedRewards,showReceipts,stopReceipt} from './reward-spend.js'
import {fitChild,turnPage} from './pages.js'
import {childSignal} from './live.js'
import {checkBedtime,showBedtime,stopBedtime} from './bedtime.js'
import {enableAudio,testMarin} from './narrator.js'
import {estimatePanel,setupEstimate} from './estimator.js'
import {setupDesigner} from './designer.js'
import {rewardIcon} from './badges.js'
import {phonePanel} from './iphone.js'
import {devicePanel,subscribe,screenLock,celebrate} from './companion.js'
import {giftCards,boxSettings,album,lockedBox,reveal} from './box.js'
import {moviePanel,attachMovie,movieEditor,movieId,movieEnabled} from './movie.js'
import {makeStory,values,variations} from './story-library.js'
import {bedtimeRow} from './stories.js'
import {missingSheets,sheets} from './story-art.js'
import {bedtimeBooks,tonight} from './bedtime-books.js'
import {forecast,storyPicker,openBook,openModes,showLibrary,storyMaker} from './family-days.js'
import {parentTime,openAdjust,timeChangeNotice} from './today.js'
import {openSequence,sequenceStart} from './sequence.js'
import {openFlex,openNow} from './flex.js'
import {calendarFile,eventForm,orderTimeForm,parseEvent,prepList,tickEvents} from './match.js'
import {eventFor,isFinal} from './reward-event.js'
import {trialPanel} from './coach.js'
import {boutique} from './boutique.js'
import {outfit} from './outfits.js'
import {jarEditor,journeyPanel} from './journey.js'
import {spendable,rewardTimes,changedAppointment} from './model.js'
import {movieCues,guestReport,guestTask,dayTiming,boxStatus,medalBook} from './model.js'
import {deviceVoice,kuwaitiTap,moodSpeech,spokenText} from './speech.js'
import {narration,playNarration,stopNarration,useFamilyVoices} from './narrator.js'
import {clearVoice,record,samples,playVoice} from './voice.js'
import {gameNames,gameList,canChooseGame,moods,isConsole,consoleCue,apply,opportunities,todayTimes,prepare,local,hm,minutes,validate,checkRows,profile,colors,remaining} from './model.js'
import {demo,runDemo} from './demo.js'
import {lang,t,language,stars} from './lang.js'
import {icon,star} from './icons.js'
import {gameButtons,childPage,btn,esc,txt,art,emotion,player,timer,symbol,title,installButton} from './ui.js'
import {gameForm,adultPage,authView,activation,form,field,edit,startEdit,applyNap,readTimings,editing,rowList,rowForm,saveRow,loadDay,trainForm} from './adult.js'
const app=document.querySelector('#app'),modal=document.querySelector('dialog'),message=document.querySelector('#message')
// WebKit may ignore viewport scaling limits. Leave taps and ordinary scrolling alone.
const stopZoom=event=>{if(event.cancelable)event.preventDefault()}
for(const type of ['gesturestart','gesturechange'])document.addEventListener(type,stopZoom,{passive:false})
document.addEventListener('wheel',event=>{if(event.ctrlKey)stopZoom(event)},{passive:false})
const query=new URLSearchParams(location.search),code=query.get('code')
let phoneRequested=!code&&query.get('setup')==='iphone'
let previewRequested=!code&&query.get('preview')==='bedtime'
let installPrompt
if(navigator.standalone)document.documentElement.classList.add('installed')
window.addEventListener('beforeinstallprompt',e=>{
 e.preventDefault()
 installPrompt=e
})
window.addEventListener('appinstalled',()=>{
 installPrompt=null
 document.documentElement.classList.add('installed')
 flash(t('installedApp'))
})
async function installApp(){
 if(installPrompt){
  const prompt=installPrompt
  installPrompt=null
  try{await prompt.prompt();return}catch{/* Show manual steps if this prompt expired. */}
 }
 const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
 const steps=apple?['installApple','installHome','installAdd']:/Android/.test(navigator.userAgent)?['installAndroid','installMobile']:['installDesktop','installConfirm']
 pop('installApp',`<ol class="install-steps">${steps.map(k=>`<li>${t(k)}</li>`).join('')}</ol>`)
}
if(code)history.replaceState(null,'','/')
const get=k=>{try{return JSON.parse(localStorage.getItem('day.'+k))}catch{return null}}
const put=(k,v)=>{if(v==null)localStorage.removeItem('day.'+k);else localStorage.setItem('day.'+k,JSON.stringify(v))}
let state,page='home',mode='',offline=false,busy=false,updating=false,notice,profileDraft,step=0,base=0,oldMinute,reminder='',lastCue='',dirty=false
const now=()=>Math.floor(base+performance.now())
const f=()=>state.data
const today=()=>prepare(f(),now())
const queued=()=>get('queue')||[]
let touched=true,night=get('night')||'Auto',awake=!!get('awake'),lastSlot,updateReady=false
const myDevice=()=>pop('devicePanel',devicePanel(state,night,awake,now())+installButton())
function appearance(){
 const {minute,date}=today(),bed=dayTiming(f(),date).bed??1170
 const dark=night==='On'||night==='Auto'&&(minute>=bed-30||minute<360)
 document.documentElement.classList.toggle('night',dark)
 document.querySelector('meta[name="theme-color"]').content=dark?'#122723':'#f9f9f3'
}
function askPin(){
 pop('childLock',form('unlock',pinField('pin','childLock')+'<p>'+t('pinReset')+'</p>','confirm'))
}
const pinField=(name,label)=>`<label>${t(label)}<input type="password" name="${name}" pattern="[0-9]{4,6}" inputmode="numeric" maxlength="6" autocomplete="off" required></label>`
async function showGreeting(id){
 hush()
 const item=state.greetings?.find(g=>g.id===id)
 if(!item)return
 pop('messageForYou',`<h3>${esc(item.sender)}</h3><audio hidden controls></audio>${btn('hear:'+id,icon('sound')+t('listenAgain'),'primary')}`)
 const player=modal.querySelector('audio')
 const result=await api({op:'hear',session:state.session,id})
 if(!player.isConnected)return
 playVoice(player,result.pcm)
 const seen='heard.'+state.session
 player.onplaying=()=>put(seen,[...new Set([id,...(get(seen)||[])])].slice(0,24))
}
function incoming(s){
 if(s.role!=='child'||s.demo||offline||document.hidden||modal.open||!s.data.profile.sound)return
 const greeting=s.greetings?.find(g=>!(get('heard.'+s.session)||[]).includes(g.id)&&!sessionStorage.getItem('shown.'+g.id))
 if(greeting){
  sessionStorage.setItem('shown.'+greeting.id,'1')
  showGreeting(greeting.id).catch(()=>{close();flash(t('OFFLINE'))})
 }
}
function activityCue(){
 const x=today().current,key=x?.key
 if(key&&!x.instant&&key!==lastSlot&&!modal.open&&!document.hidden&&f().profile.sound){
  speak(t('home')+'. '+title(x))
 }
 lastSlot=key||''
}
function flash(msg,rewardAlert=false){
 message.classList.toggle('reward-alert',rewardAlert===true)
 clearTimeout(notice);message.textContent=msg
 if(modal.open)modal.append(message);else document.body.append(message)
 notice=setTimeout(()=>message.textContent='',4400)
}
let activeMovie
function stopMovie(){
 if(!activeMovie)return
 activeMovie.dispose()
 clearInterval(activeMovie.poll)
 activeMovie=null
}
function close(){modal.querySelector('[data-sample]')?.pause();delete modal.dataset.previewPick;stopMovie();clearVoice();document.body.append(message);modal.close();modal.innerHTML=''}
function pop(label,body){
 stopMovie()
 clearVoice()
 message.textContent=''
 if(modal.contains(message))document.body.append(message)
 modal.innerHTML=`<div class="row spaced"><h2 id="modalTitle">${t(label)}</h2>${symbol('closeModal','close','closeModal')}</div>${body}`
 const designer=modal.querySelector('.designer')
 if(designer)setupDesigner(designer.closest('form'),state,api)
 const estimator=modal.querySelector('.star-estimate')
 if(estimator)setupEstimate(estimator.closest('form'),state)
 modal.setAttribute('aria-labelledby','modalTitle')
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function confirmBox(key,info,action){pop(key,`<p>${info}</p>${btn(action,t('confirm'),'primary')}`)}
function hush(){stopNarration();window.speechSynthesis?.cancel()}
function soundOptions(){
 const route=get('soundRoute')
 const ar=lang==='ar'
 pop('testMarin',`<div class="sound-options">
 <p>${ar?'جرّب طريقتين بنفس التسجيل. إذا سمعت مارين اختار الطريقة اللي اشتغلت.':'Try the same recording twice. Choose the method you can hear.'}</p>
 <audio controls playsinline preload="auto" data-sample src="/marin-welcome.mp3" style="width:100%"></audio>
 ${['media','web'].map((id,i)=>`<div class="row spaced" style="margin-block:14px">
 ${btn('sampleRoute:'+id,'▶ '+(ar?'جرّب ':'Try ')+(i+1),'soft')}
 ${btn('saveRoute:'+id,(route===id?'✓ ':'')+(ar?'استخدم ':'Use ')+(i+1),route===id?'primary':'outline')}</div>`).join('')}
 <small role="status" data-sample-status></small>
 <p>${ar?'هالاختيار لهالجهاز بس. إذا تحرّك المؤقّت بدون صوت، تأكّد إن مخرج الصوت iPhone وارفع الصوت أثناء التشغيل.':'On this device only. If the timer moves silently, check the output and media volume.'}</p>
 ${btn('saveRoute:auto',ar?'رجّع التشغيل التلقائي':'Restore automatic selection','outline')}
 </div>`)
}
function trySoundRoute(route){
 const audio=modal.querySelector('[data-sample]'),status=modal.querySelector('[data-sample-status]')
 if(!audio||!status)return
 audio.pause();hush()
 status.textContent=''
 const fail=()=>{status.textContent=t('marinRetry')}
 if(route==='media'){
  audio.currentTime=0
  audio.play().catch(e=>{if(e.name!=='AbortError')fail()})
 }else playNarration(['welcome'],fail,true)
}
function speak(text,locale=lang,ids){
 if(!text||modal.querySelector('audio'))return
 hush()
 if(locale==='ar')return playNarration(ids||narration(text),()=>deviceSpeech(text,locale),get('soundRoute')==='web',get('soundRoute')==='media')
 deviceSpeech(text,locale)
}
function deviceSpeech(text,locale){
 try{
  const synth=window.speechSynthesis
  if(!synth||!window.SpeechSynthesisUtterance)return
  const u=new SpeechSynthesisUtterance(spokenText(text,locale))
  u.lang=locale==='ar'?'ar-KW':'en-US';u.rate=locale==='ar'?.84:.9
  const v=deviceVoice(synth.getVoices(),locale)
  if(v){u.voice=v;u.lang=v.lang}
  synth.speak(u)
 }catch{/* A missing speech engine must not block a tap. */}
}
// Speak during the tap itself, before the view changes or a network request starts.
function describeTap(el){
 if(mode||state?.role!=='child'||!el)return
 const [op,v,w]=(el.dataset.do||'').split(':')
 if(['story','pickStory','storyPage','hearTitle','previewPick','previewPage','previewTitle','storyShelf','newStory','book','makeStory','createdBook'].includes(op)||modal.querySelector('.night-book,.salem-book,.book-shelf,.story-values,.story-picker'))return
 if(['listenTask','hear','surprise','album','medal','hearMedal','hearGift'].includes(op)||op==='pick'&&v==='sound'&&w==='false'){hush();return}
 if(op==='read'||op==='voice'||op==='testMarin'||op==='sampleRoute'||op==='saveRoute'||op==='pick'&&v==='sound')return
 const inWizard=modal.open&&modal.querySelector('[data-do^="pick:"]')
 if(!(inWizard?profileDraft?.sound:f().profile.sound))return
 if(el.dataset.rewardName)return speak(el.dataset.rewardName)
 const label=el.dataset.say||el.getAttribute('aria-label')||el.innerText
 if(op==='boutique')return speak(t('boutique'))
 if(op==='cheer')return speak(lang==='ar'?'كفّك يا بطل!':'High five!')
 if(op==='tryKit')return speak(txt(outfit(v)))
 if(op==='emotion')return speak(moodSpeech(v,t,lang))
 if(op==='movieAsk')return speak(t('movieAsk'))
 if(op==='movieOpen'&&f().movie?.views===1)return speak(t('movieConfirm'))
 if(op==='guestListen'||op==='page'&&v==='extrasTitle'&&!state.voices?.length)return speak(txt(guestTask))
 if(lang==='ar'){
  const say=(...ids)=>speak(label||t('sound'),lang,ids)
  if(el.matches('.child h1,.logo'))return say('welcome')
  if(el.matches('.step-count'))return say('stars')
  if(el.matches('.voice-item'))return say('voiceTask')
  if(el.matches('.voice-tasks p'))return say(state.demo?'practice':'emptyVoice')
  if(op==='pick'&&v==='avatar')return say(['one','two','three','four','five'][avatarList().indexOf(+w)])
  if(op==='pick'&&v==='color')return say(['green','blue','red','purple'][+w])
  if(op==='wizard')return say(['avatar','color','number','language','voice','goal'][+v])
  if(op==='choice')return speak(label)
  if(op==='target'||op==='request')return say(op==='target'?'choosePrize':'request',...narration(f().config.rewards.find(r=>r.id===v)?.ar||''))
  if(op==='done'&&today().current?.options.length&&!today().current.choice)return say('choices')
  if(op==='voiceLogin'||op==='auth'||op==='demoParent')return say('voiceLogin')
  if(op==='page'&&v==='home')return speak(app.querySelector('.scene')?.dataset.say||[t('home'),today().current?.ar].filter(Boolean).join('. '))
  if(el.classList.contains('balance'))return speak(f().balance?'عِنْدَك '+stars(f().balance):'يَلّا نِجْمَع نُجوم!')
  if(op==='step')return speak(label.split('.')[0]+'. خَلّ ماما أو بابا يشوفونها.')
  if(op==='done'&&isConsole(today().current))return speak(kuwaitiTap('handoff'))
  const phrase=kuwaitiTap(el.dataset.do||'')
  if(phrase)return speak(phrase)
 }
 if(op==='feel')return speak(t('mood'))
 if(op==='carInfo')return speak(label+'. '+t('carGame'))
 if(op==='profile')return speak(t('avatar'))
 if(op==='wizard')return speak(t(['avatar','color','number','language','voice','goal'][+v]))
 if(op==='language')return speak(label,lang==='ar'?'en':'ar')
 if(op==='pick'&&v==='locale')return speak(label,w)
 if(op==='page'&&v==='home')return speak(t(v)+'. '+(today().current?.[lang]||''))
 if(op==='step'||op==='sendTask')return speak(label+'. '+t('waitingStep'))
 speak(label)
}
function render(values){
 if(mode||state?.role!=='child')stopReceipt()
 updateSignal()
 document.documentElement.style.removeProperty('--profile-photo')
 if(mode){document.documentElement.classList.remove('personal');app.innerHTML=authView(mode,values);fitChild(app);return}
 appearance()
 const child=state.role==='child'
 document.documentElement.classList.toggle('personal',!!state.hasArt&&!state.demo&&!offline)
 if(state.hasPhoto&&!state.demo&&!offline)document.documentElement.style.setProperty('--profile-photo','url("/api/day?image=photo&rev='+state.rev+'")')
 const openFolds=[...app.querySelectorAll('details[data-fold][open]')].map(d=>d.dataset.fold)
 app.innerHTML=(offline?`<div class="offline">${t('offline')} ${btn('reload',t('reload'))}</div>`:'')+
 (child?childPage(state,page,now()):adultPage(state,page,now()))+
 (state.demo?`<footer>${t('demo')}<span>·</span>${btn(child?'demoParent':'demo',t(child?'demoParent':'preview'))}<span>·</span>${btn('auth:login',t('login'))}</footer>`:'')
 if(child){
  const sound=app.querySelector('[data-do="voice"]')
  if(!f().profile.sound)sound.innerHTML=icon('mute')
  if(offline&&state.hasArt){const img=app.querySelector('.picture img:not(.tile)');if(img)img.src='/football.png'}
  if(!state.demo&&queued().length){
   const status=app.querySelector('.offline')
   if(status)status.firstChild.textContent=t('queued')+' '
   else app.insertAdjacentHTML('beforeend',`<div class="offline">${t('queued')}</div>`)
  }
 }
 for(const el of app.querySelectorAll('details[data-fold]'))if(openFolds.includes(el.dataset.fold))el.open=true
 fitChild(app)
 oldMinute=today().minute
 voiceStatus()
}
let jobKey='',pendingUntil=0,voiceState=''
function voiceStatus(){
 const el=document.querySelector('#autoVoice')
 if(el)el.textContent=t(voiceState||'autoSpeech')
}
function syncVoices(s){
 const enabled=!s.demo&&s.hasArt
 const rows=Object.values(s.data.days||{}).flat().filter(r=>!r.id.startsWith('once-'))
 const labels=enabled&&s.role==='child'?[guestTask,...rows,...rows.map(r=>r.goal),...s.data.config.rewards,...s.data.orders.map(o=>o.reward)].map(r=>r?.ar):[]
 if(enabled&&s.role==='child')labels.push(...gameNames(s.data,s.now),...(s.data.movie?movieCues:[]))
 useFamilyVoices(enabled?s.session:'',labels,title=>api({op:'narration',action:'listen',title,session:s.session}))
 if(!enabled||s.role!=='adult'){jobKey='';voiceState='';return}
 if(s.data.pauseSpeech){jobKey='';voiceState='speechOff';return}
 const current=s.session+'-'+s.data.version+'-'+(s.data.movieRevision||0)
 if(offline||(current===jobKey&&Date.now()<pendingUntil))return
 jobKey=current;pendingUntil=Infinity
 const request=(action,title)=>api({op:'narration',action,title,session:s.session})
 const update=(key,delay=Infinity)=>{
  if(current!==jobKey)return
  voiceState=key;pendingUntil=Date.now()+delay;voiceStatus()
 }
 async function prepareAudio(){
  const result=await request('pending')
  if(result.paused)return update('speechPaused',3600000)
  let waiting=false
  for(const title of result.pending){
   if(jobKey!==current||mode||offline)return update('speechLater',60000)
   update('speechWorking')
   const answer=await request('create',title)
   if(answer.limited||answer.paused)return update('speechPaused',3600000)
   if(!answer.ready)waiting=true
  }
  if(waiting)return update('speechLater',120000)
  update('autoSpeech')
 }
 prepareAudio().catch(()=>update('speechLater',120000))
}
function load(s,refresh=false){
 const before=state
 const previous=s.role!=='child'?null:before?.role==='child'?before:get(s.demo?'demoChildOrders':'cache')
 const paid=approvedRewards(previous,s)
 if(s.demo&&s.role==='child')put('demoChildOrders',{role:s.role,session:s.session,now:s.now,data:{orders:s.data.orders.map(({id,state})=>({id,state}))}})
 const changed=!before||s.session!==before.session||s.role!==before.role
 if(changed||s.data?.balance!==before?.data?.balance)stopReceipt()
 if(changed){stopBedtime();profileDraft=null;window.scrollTo(0,0);close();edit.config=null;page=new URLSearchParams(location.search).get('tasks')==='voice'?'extrasTitle':s.role==='adult'?'dashboard':'home';dirty=false}
 if(changed&&s.role==='child'&&new URLSearchParams(location.search).get('show')==='rewards'){
  page='rewards';history.replaceState(null,'','/')
 }
 const preview=modal.querySelector('.boutique')?.dataset.preview
 if(preview&&paid.length)close()
 const incomingActivity=!changed&&s.role==='child'&&!s.demo&&s.rev!==before.rev&&!modal.open
  &&prepare(s.data,s.now).current
 const showActivity=incomingActivity?.instant&&incomingActivity.key!==prepare(before.data,s.now).current?.key
 if(showActivity){
  page='home'
  if(location.search.includes('tasks=voice'))history.replaceState(null,'','/')
 }
 state=s;mode=s.role==='setup'?'create':''
 updateSignal()
 if(mode){render();return}
 base=s.now-performance.now()
 language(s.role==='child'?s.data.profile.locale:s.me.locale)
 if(!previewRequested)syncVoices(s)
 if(!s.demo)put('cache',s.role==='child'?{...s,live:undefined}:null)
 if(s.demo)put('demo',{...s,saved:Date.now()})
 if(!refresh||changed||before.rev!==s.rev||oldMinute!==today().minute||s.greetings?.map(g=>g.id).join()!==before.greetings?.map(g=>g.id).join())render()
 else if(s.role==='adult'&&document.querySelector('#sync'))document.querySelector('#sync').textContent=t('sync')+' · '+new Date(s.now).toLocaleTimeString(lang,{timeZone:f().config.zone})
 if(preview&&!paid.length&&!changed&&s.role==='child'&&before.rev!==s.rev&&modal.querySelector('.boutique'))pop('boutique',boutique(s.data,preview))
 if(showActivity)window.scrollTo(0,0)
 if(!changed&&s.role==='child'&&!s.demo&&!s.subscribed&&s.rev!==before.rev&&!paid.length){
  const change=changedAppointment(rewardTimes(before.data),s.data,s.now)
  if(change){
   const when=new Intl.DateTimeFormat(lang==='ar'?'ar-KW-u-nu-latn':'en-GB',{timeZone:f().config.zone,weekday:'long',day:'numeric',month:'long',hour:'numeric',minute:'2-digit',hour12:true}).format(change.at)
   flash((lang==='ar'?'🎁 تغيّر موعد مكافأتك! ':'🎁 New reward time · ')+when,true)
  }
 }
 if(incomingActivity&&!showActivity&&!paid.length){
  const notice=timeChangeNotice(before.data,incomingActivity,s.now)
  if(notice){
   flash(notice)
   app.querySelector('#timer')?.classList.add('time-updated')
   reminder=''
  }
 }
 if(changed&&s.role==='child'&&!f().profile.ready)wizard()
 if(changed){
  lastSlot=today().current?.key||''
  if(awake)screenLock(true).catch(()=>flash(t('awakeError')))
 }
 if(s.role==='adult'&&s.lastSeen&&app.querySelector('#seen'))app.querySelector('#seen').textContent=new Date(s.lastSeen).toLocaleString(lang,{dateStyle:'short',timeStyle:'short',timeZone:s.data.config.zone})
 if(refresh&&s.role==='child'&&s.voices?.some(v=>v.status==='open'&&!before.voices?.some(old=>old.id===v.id))){
  flash(t('newTask'))
  if(f().profile.sound)speak(t('newTask'),lang,['voiceTask'])
 }
 if(phoneRequested&&!offline&&!modal.open){
  if(s.demo){mode='login';render();return}
  if(s.role==='adult'){
   phoneRequested=false
   history.replaceState(null,'','/')
   showPhone(true).catch(e=>flash(t(e.message)))
   return
  }
 }
 if(previewRequested&&!modal.open){
  previewRequested=false
  history.replaceState(null,'','/')
  previewBooks()
  return
 }
 if(paid.length&&!modal.open){
  showReceipts(app,paid,s.data.balance,reward=>{
   if(s.data.profile.sound)speak(reward[lang])
  })
 }else incoming(s)
 if(!paid.length&&refresh&&s.role==='child'&&s.data.balance>before?.data?.balance){
  const earned=s.data.balance-before.data.balance
  celebrate()
  app.querySelector('.buddy')?.classList.add('cheering')
  const ready=boxStatus(f(),today().rows).ready&&!boxStatus(before.data,prepare(before.data,before.now).rows).ready
  if(f().profile.sound)speak(t(ready?'openBox':'approved'),lang,ready?['boxReady']:[earned===1?'earned':'congrats'])
  flash('⭐ '+(earned===1?t('approved'):'+'+stars(earned)))
 }
}
function startDemo(role='child'){
 let s=get('demo')
 if(!s||Date.now()-s.saved>3600000)s=demo()
 else s.now+=Math.max(0,Date.now()-s.saved)
 clearTimeout(notice);message.textContent=''
 s.role=role;offline=false;load(s)
}
async function api(body){
 let result
 try{
 const r=await fetch('/api/day',{method:'POST',headers:{'Content-Type':'application/json','X-Day':'1'},body:JSON.stringify(body),signal:AbortSignal.timeout(body.op==='createStory'?235000:['rewardDesign','storyArt'].includes(body.op)?115000:body.op==='narration'?35000:16000)})
 result=await r.json()
 }catch{throw Error('OFFLINE')}
 if(result.configured===false)throw Error('UNCONFIGURED')
 if(result.error)throw Error(result.error)
 return result
}
function expired(){
 jobKey='';useFamilyVoices('',[])
 close();put('queue',null);put('cache',null);put('signed',null);state=null;mode='login';render();flash(t('AUTH_REQUIRED'))
}
async function sync(refresh=false,probe=false){
 if(updating){if(!refresh){while(updating)await new Promise(resolve=>setTimeout(resolve,60));return sync()}return}
 updating=true
 try{
  const active=touched&&!document.hidden
  if(!probe)touched=false
  const s=await api(probe?{op:'read',session:state.session,knownRev:state.rev}:{op:'read',active})
  if(s.unchanged||refresh&&(busy||mode||state?.demo||modalBusy()||document.hidden))return
  if(queued().length&&s.session!==queued()[0].session)put('queue',null)
  const was=offline;offline=false;put('signed',true)
  if(refresh&&dirty&&s.session===state?.session){
   const status=document.querySelector('#sync')
   if(status&&s.rev!==state.rev)status.textContent=t('STALE_VERSION')
   return
  }
  if(s.role==='child'&&queued().length){
   for(const q of queued()){
    try{await api({...q,deferred:true})}catch(e){if(['OFFLINE','AUTH_REQUIRED','RATE','STALE_VERSION'].includes(e.message))throw e;flash(t(e.message))}
    put('queue',queued().filter(x=>x.rid!==q.rid))
   }
   load(await api({op:'read'}))
  }else load(s,refresh&&!was)
 }catch(e){
  if(e.message==='AUTH_REQUIRED'){if(get('signed'))expired();else startDemo()}
  else if(e.message==='UNCONFIGURED')startDemo()
  else if(probe)return // Leave offline detection and queued actions to the full sync.
  else if(get('cache')||state?.data){offline=true;if(!state){const cached=get('cache');cached.now=Date.now();load(cached)}else if(!dirty)render()}
  else if(!get('signed')&&get('demo'))startDemo()
  else {mode='login';render();flash(t('OFFLINE'))}
 }finally{updating=false}
}
async function act(action,msg='saved',rid=crypto.randomUUID()){
 const body={op:'act',action,rid,session:state.session}
 if(state.demo){
  const next=structuredClone(state)
  runDemo(next,action,now(),rid);next.now=now();close();dirty=false;load(next)
 }else{
  try{
   const result=await api(body)
   if(result.activityPush==='unsubscribed')msg='activityNoPush'
   if(result.activityPush==='failed')msg='activityPushFailed'
   if(result.rewardPush==='unsubscribed')msg='rewardNoPush'
   if(result.rewardPush==='failed')msg='rewardPushFailed'
  }catch(e){
   if(e.message!=='OFFLINE'||state.role!=='child'||!['help','break','choice','done','handoff','profile','feel'].includes(action.op))throw e
   if(['choice','done','handoff','feel'].includes(action.op))apply(f(),action,'child',state.session,now(),rid)
   put('queue',[...queued(),body]);offline=true
   if(action.op==='profile'){f().profile=action.profile;language(action.profile.locale)}
   put('cache',{...state,live:undefined});close();render();flash(t('queued'));return
  }
  close();dirty=false;await sync()
 }
 if(state.role==='child'&&['done','handoff'].includes(action.op)){
  celebrate()
  if(f().profile.sound)speak(t('finished'),lang,['congrats'])
 }
 if(msg)flash(t(msg))
 return rid
}
async function changeSide(action){
 const rid=await act(action,null)
 if(!state?.data||state.role!=='adult')return
 openNow(f(),now,pop,state.me.clock24,action.op==='saveSide'?(action.id||'side-'+rid):undefined)
 flash(t(action.op==='saveSide'?'sideSaved':'saved'))
}
const avatarList=()=>state.hasPhoto&&!state.demo?[4,0,1,2,3]:[0,1,2,3]
function choosePicture(){
 const p=f().profile
 const avatars=avatarList().map((n,i)=>btn('avatar:'+n,player({...p,avatar:n}),n===p.avatar?'selected':'',`aria-label="${t('profileImage')} ${i+1}" aria-pressed="${p.avatar===n}"`)).join('')
 const gallery=`<form data-form="photo">
 <label>${t('gallery')}<input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required></label>
 <canvas class="photo-preview" width="256" height="256" hidden aria-label="${t('photoPreview')}"></canvas>
 <span class="muted">${t('privateHint')}</span>
 <button type="submit" class="primary" disabled>${t('save')}</button></form>
 ${state.hasPhoto?btn('removePhoto',t('removePhoto'),'danger'):''}${activation(state)}`
 pop('profileImage',`<div class="options avatar-options">${avatars}</div>${state.demo?`<p>${t('demoImage')}</p>${btn('auth:login',t('login'),'primary')}`:gallery}`)
}
async function previewPhoto(input){
 const form=input.form,canvas=form.querySelector('canvas'),save=form.querySelector('[type=submit]')
 const file=input.files[0]
 save.disabled=true;canvas.hidden=true
 if(!file)return
 try{
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15*1024*1024)throw Error()
  const image=await createImageBitmap(file)
  try{
   if(input.files[0]!==file)return
   const side=Math.min(image.width,image.height),ctx=canvas.getContext('2d')
   ctx.fillStyle='white';ctx.fillRect(0,0,256,256)
   ctx.drawImage(image,(image.width-side)/2,(image.height-side)/2,side,side,0,0,256,256)
   canvas.hidden=false;save.disabled=false
  }finally{image.close()}
 }catch{flash(t('PHOTO'))}
}
async function updatePhoto(canvas){
 const body={op:'photo',session:state.session,version:f().version}
 if(canvas){
  if(canvas.hidden)throw Error('PHOTO')
  for(const q of [.9,.8,.65,.5]){
   body.jpeg=canvas.toDataURL('image/jpeg',q).split(',')[1]
   if(body.jpeg.length<=49000)break
  }
 }else body.remove=true
 await api(body);close();dirty=false;await sync();flash(t('saved'))
}
function wizard(i=0){
 if(i===0&&!profileDraft)profileDraft=structuredClone(f().profile)
 step=i
 const p=profileDraft,r=f().config.rewards.filter(x=>x.active)
 const list=[
 ['avatar','avatar',avatarList().map(n=>[n,player({...p,avatar:n})])],
 ['color','color',colors.map((c,n)=>[n,`<span class="shirt" style="--shirt:${c}">${p.number||''}</span>${t(['green','blue','red','purple'][n])}`])],
 ['number','number',[[0,t('skip')],[7,'7'],[9,'9'],[10,'10']]],
 ['locale','language',[['ar','العربية'],['en','English']]],
 ['sound','voice',[[true,icon('sound')+t('sound')],[false,icon('mute')+t('mute')]]]]
 if(r.length)list.push(['target','goal',r.map(x=>[x.id,art(rewardIcon(x))+txt(x)])])
 const [key,label,items]=list[i]
 pop(label,`<div class="options${key==='avatar'?' avatar-options':''}">${items.map(([v,l],n)=>btn('pick:'+key+':'+v,l,p[key]===v?'selected':'',`aria-pressed="${p[key]===v}" aria-label="${key==='avatar'?t('avatar')+' '+(n+1):esc(l.replace(/<[^>]*>/g,''))}"`)).join('')}</div>
 <div class="row spaced">${symbol('read','sound','sound')}${i?btn('wizard:'+(i-1),t('back')):''}${btn(i===list.length-1?'saveProfile':'wizard:'+(i+1),t(i===list.length-1?'save':'continue'),'primary')}</div>`)
}
let reviewedTimes=null
function reviewSchedule(focus){
 const a=edit.config,one=page==='schedule'&&edit.type==='exception'
 const day=today()
 reviewedTimes=null
 if(one)checkRows(edit.rows,{...a,bed:dayTiming(f(),edit.date).bed})
 else {applyNap(a);validate(a)}
 let actions='',hint=''
 if(one){
  actions=btn('exception',t('saveDate'),'primary')
  hint=esc(edit.date)+' · '+t('specific')
 }else if(page==='schedule'&&f().published){
  hint=t(f().exceptions[day.date]?'specialHint':'templateHint')
  try{
   const plan=todayTimes(f(),a,now())
   if(plan){
    reviewedTimes={date:plan.date,changes:plan.changes}
    hint=`<h3>${t('todayTimes')}</h3>`+rowList(plan.updated.filter(x=>plan.changes.some(r=>r.id===x.id)),true)
    actions=btn('publish:today',t('saveBoth'),'primary')
   }
  }catch(e){
   if(!['OVERLAP','INVALID'].includes(e.message))throw e
   hint=t('conflictToday')
  }
  actions+=btn('publish',t('saveTemplate'),reviewedTimes?'soft':'primary')
 }else actions=btn('publish',t('confirm'),'primary')
 const preview=one?rowList(edit.rows,true):['school','holiday'].map(k=>`<h3>${t(k)}</h3>${rowList(a[k],true)}`).join('')
 const picked=focus&&!reviewedTimes?.changes.some(x=>x.id===focus.id)?`<h3>${t(edit.type)}</h3>${rowList([focus],true)}`:''
 const buttons=actions+btn('closeModal',t('continueEditing'),'soft')
 pop('publish',`${picked}<div>${hint}</div>${focus?buttons:''}
  <p>${esc(a.zone)} · ${t('bed')} ${hm(a.bed)} · ${t('scheduled')} ${hm(a.from)} – ${hm(a.to)}</p>${preview}${focus?'':buttons}`)
}
function selectPage(k){
 if(k==='extrasTitle'||page==='extrasTitle')history.replaceState(null,'',k==='extrasTitle'?'/?tasks=voice':'/')
 close();dirty=false;edit.config=null;page=k;render();window.scrollTo(0,0)
}
function watchMovie(confirmed){
 const m=f().movie
 if(!movieEnabled||!m||state.role!=='child'||m.views>=2)throw Error('EXPIRED')
 if(!navigator.onLine||offline)throw Error('OFFLINE')
 if(m.views===1&&m.replayApproved!==true)throw Error('movieWaiting')
 if(m.views===1&&spendable(f())<2)throw Error('INSUFFICIENT_STARS')
 if(m.views===1&&!confirmed){
  pop('movieConfirm',`<p>${esc(m.name)}</p><p>${t('movieCost')}</p>`+btn('movieReplay',star()+star()+t('movieAgain'),'primary')+btn('closeModal',t('cancel'),'soft'))
  return
 }
 pop('movieSet',`<h3>${esc(m.name)}</h3><div class="movie-frame"></div><small>${t('movieCost')}</small>`)
 const scope=state.session,playback=crypto.randomUUID()
 const finish=reason=>{
  if(activeMovie?.playback!==playback)return
  close()
  if(reason)flash(t(reason))
  if(!state.demo)refresh()
 }
 const begin=async()=>{
  if(scope!==state.session||m.revision!==f().movie?.revision)throw Error('EXPIRED')
  hush()
  const payload={op:'movieStart',session:scope,id:m.id,revision:m.revision,views:m.views,confirmed,playback}
  const result=state.demo?{views:m.views+1,balance:f().balance-(m.views?2:0)}:await api(payload)
  if(scope!==state.session||m.revision!==f().movie?.revision)return
  f().movie.views=result.views
  delete f().movie.replayApproved
  f().balance=result.balance
  if(state.demo){
   f().movieHistory={...f().movieHistory,[m.id]:result.views}
   put('demo',{...state,saved:Date.now()})
  }
  render()
 }
 const dispose=attachMovie(modal.querySelector('.movie-frame'),m.id,begin,finish)
 const poll=state.demo?null:setInterval(async()=>{
  try{
   const result=await api({op:'movieStatus',session:scope})
   if(result.revision!==m.revision)finish('EXPIRED')
  }catch{finish('OFFLINE')}
 },12000)
 activeMovie={dispose,poll,playback}
}
function recentStories(){
 const saved=get('stories')
 return Array.isArray(saved)?saved.filter(n=>Number.isInteger(n)&&n>=0&&n<values.length*variations):[]
}
// This preview uses only books already available to this viewer. Its controls
// never dispatch the child's pickStory action, even during the real bedtime slot.
function previewBooks(page=0){
 hush()
 pop('pickTonight',storyPicker(f(),modal.dataset.previewPick,page,true))
}
let offeredStory='',booksRequested=''
function offerStory(){
 if(modal.open||!f().published||!f().profile.ready||document.hidden||[...app.querySelectorAll('audio')].some(player=>!player.paused))return
 const {current}=today()
 if(!bedtimeRow(current)||tonight(f(),today().date))return
 const key=state.session+'|'+current.key
 if(offeredStory===key)return
 // A timer transition can happen before the next full sync returns the family books.
 if(!state.demo&&!offline&&!f().bedtimeBooks){
  if(booksRequested!==key&&!updating){booksRequested=key;refresh()}
  return
 }
 if(!bedtimeBooks(f()).length)return
 offeredStory=key
 pop('pickTonight',storyPicker(f()))
}
async function showPhone(expand=false){
 if(state?.role!=='adult'||state.demo||offline)throw Error(offline?'OFFLINE':'FORBIDDEN')
 if(dirty)throw Error('flexDraft')
 const id=f().iphone?.id,session=state.session
 const link=id?await api({op:'phoneLink',session,id}):null
 if(state?.session!==session||state.role!=='adult'||mode||f().iphone?.id!==id)return
 pop('phonePanel',phonePanel(state,now(),link,expand))
 const panel=modal.querySelector('.phone-panel')
 if(link)panel.shortcutURL=location.origin+'/api/iphone?key='+encodeURIComponent(link.key)
}
async function click(action,slotKey){
 const [op,v,w]=action.split(':')
 if(op==='installApp')return installApp()
 if(op==='language'){
  const locale=lang==='ar'?'en':'ar'
  if(mode){const values=Object.fromEntries(new FormData(app.querySelector('form')));language(locale);render(values);return}
  if(state.role==='child')return act({op:'profile',profile:{...f().profile,locale}},null)
  readTimings()
  if(!state.demo)await api({op:'member',locale,name:state.me.name,clock24:state.me.clock24})
  state.me.locale=locale;language(locale);render();return
 }
 if(op==='closeModal'){close();return}
 if((op==='parent'||op==='voiceLogin')&&state?.role==='child'&&!state.demo){
  if(op==='voiceLogin')history.replaceState(null,'','/?tasks=voice')
  if(state.hasPin)askPin()
  else if(op==='voiceLogin'){close();mode='login';render()}
  else myDevice()
  return
 }
 if(op==='enterAdult'){close();mode='login';render();return}
 if(op==='voiceLogin'){
  history.replaceState(null,'','/?tasks=voice');close();mode='login';render();window.scrollTo(0,0);return
 }
 if(op==='auth'){close();mode=v;render();window.scrollTo(0,0);return}
 if(op==='demo'&&state&&!state.demo&&state.role==='child'){mode='';render();return}
 if(op==='demo'||op==='demoParent'){close();startDemo(op==='demo'?'child':'adult');return}
 if(op==='reload'){location.reload();return}
 if(op==='logout'){dirty=false;
  if(!state?.demo)await api({op:'logout'})
  put('cache',null);put('signed',null);put('queue',null);location.replace('/');return
 }
 const {current:x,date,rows}=today(),p=f().profile,c=f().config
 const changeProfile=(mods)=>act({op:'profile',profile:{...p,...mods},version:f().version})
 switch(op){
 case 'rewardPreview':{
  if(state.role!=='child')break
  const reward=v==='order'?f().orders.find(o=>o.id===w)?.reward:c.rewards.find(r=>r.id===w)
  if(!reward)throw Error('EXPIRED')
  pop('goal',`<div class="reward-zoom">
   <button class="replay-prize" type="button" data-do="repeatPrize" data-reward-name="${txt(reward)}">
    ${art(rewardIcon(reward))}<span>${icon('sound',26)} ${txt(reward)}</span>
   </button>
   ${btn(page==='rewards'?'closeModal':'page:rewards',t('rewards'),'primary')}
  </div>`)
  break}
 case 'repeatPrize':break
 case 'rewardPrep':
  if(state.role!=='adult')throw Error('FORBIDDEN')
  if(dirty)throw Error('flexDraft')
  pop('rewardPrep',prepList(f(),now())||t('noRewards'));break
 case 'orderTime':case 'orderCalendar':case 'rewardTime':case 'eventCalendar':{
  if(state.role!=='adult')throw Error('FORBIDDEN')
  if(dirty)throw Error('flexDraft')
  const byOrder=op==='orderTime'||op==='orderCalendar'
  const order=byOrder&&f().orders.find(o=>o.id===v&&o.state==='scheduled'&&!o.kit)
  const r=byOrder?order?.reward:c.rewards.find(x=>x.id===v)
  if(!r)throw Error('EXPIRED')
  if(op==='orderTime'){pop(op,orderTimeForm(f(),order,now()));break}
  if(op==='rewardTime'){pop(op,eventForm(f(),r,now()));break}
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([calendarFile(r,c.zone,now())],{type:'text/calendar;charset=utf-8'}))
  link.download='hamood-reward.ics';link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  break}
 case 'trialView':
  if(state.role!=='adult')throw Error('FORBIDDEN')
  pop('trial',trialPanel(f(),date));break
 case 'trialStart':{
  const previous=modal.querySelector('[data-previous]').dataset.previous
  if(confirm(lang==='ar'?'تبدأ تجربة جديدة وتستبدل سجلات التجربة السابقة؟':'Replace the previous trial and start again?'))
   await act({op:'trial',previous,date:v,restart:true})
  break}
 case 'boutique':case 'tryKit':pop('boutique',boutique(f(),v||p.outfit?.shirt));break
 case 'cheer':{
  const doll=modal.querySelector('.doll')
  doll.classList.remove('clap');void doll.offsetWidth;doll.classList.add('clap')
  break}
 case 'buyKit':{
  const r=outfit(v)
  if(!r||state.role!=='child')throw Error('FORBIDDEN')
  await act({op:'request',id:r.id,kit:true,cost:r.cost},'kitSent')
  break}
 case 'wear':{
  const r=outfit(v)
  if(!r||state.role!=='child')throw Error('FORBIDDEN')
  await act({op,id:v,previous:p.outfit?.[r.slot]||''})
  break}
 case 'editLook':profileDraft=null;wizard();break
 case 'journey':pop('journey',journeyPanel(f(),date,today().minute));break
 case 'jarEdit':{
  if(state.role!=='adult')throw Error('FORBIDDEN')
  if(dirty){flash(t('flexDraft'));break}
  pop(op,jarEditor(f()))
  const form=modal.querySelector('[data-form="saveJar"]')
  if(form){
   const {amount,id}=form.elements,limit=+amount.max
   form.onchange=()=>{
    amount.max=Math.min(limit,+id.selectedOptions[0].dataset.cost)
    if(+amount.value>+amount.max)amount.value=amount.max
   }
   form.onchange()
  }
  break}
 case 'jarRelease':{
  const {prev,balance}=modal.querySelector('[data-do="jarRelease"]').dataset
  await act({op:'saveJar',previous:prev,balance:+balance,amount:0})
  break}
 case 'challenge':{
  const el=app.querySelector('[data-do="challenge:'+v+'"]')
  if(v==='stop'&&!confirm(lang==='ar'?'تنهي تحدّي الأسبوع؟':'End the weekly challenge?'))break
  await act({op,value:v,previous:el.dataset.prev,date:el.dataset.day})
  break}
 case 'saveStart':{
  const el=modal.querySelector('.now-form')
  if(el.reportValidity())await act({...el.nowAction(),...el.sideAction(),startNow:true},'sideStarted')
  break}
 case 'gamePlan':{
  if(state.role!=='adult')throw Error('FORBIDDEN')
  if(dirty){flash(t('flexDraft'));break}
  pop('gamePlan',gameForm(f(),date,rows,today().minute))
  modal.querySelector('form').dataset.rid=crypto.randomUUID()
  break}
 case 'gameAll':case 'gameClear':
  for(const checkbox of modal.querySelectorAll('.game-checks input'))checkbox.checked=op==='gameAll'
  break
 case 'giveStars':case 'deduct':{
  if(state.role!=='adult')throw Error('FORBIDDEN')
  if(dirty){flash(t('flexDraft'));break}
  const deduct=op==='deduct',balance=f().balance
  if(deduct&&balance&&!spendable(f()))throw Error('JAR_RESERVED')
  if(deduct&&!balance)throw Error('INSUFFICIENT_STARS')
  pop(op,form(deduct?'deduct':'bonus',`<div class="bonus-stars">${[1,2,3,4,5].map(n=>`<label><input type="radio" name="amount" value="${n}" ${n===1?'checked':''} ${deduct&&n>spendable(f())?'disabled':''}>${star()}${n}</label>`).join('')}</div>
   <label>${t(deduct?'deductReason':'bonusReason')}<input name="reason" maxlength="120" dir="auto" ${deduct?'required':'placeholder="'+t('bonusExample')+'"'}></label>
   <small>${t(deduct?'deductHint':'bonusHint')}</small><strong role="status"></strong>`,'confirm'))
  const el=modal.querySelector('form')
  el.dataset.rid=crypto.randomUUID()
  el.dataset.balance=balance
  el.oninput=()=>{
   const count=+el.elements.amount.value
   el.querySelector('[role=status]').textContent=t(deduct?'deductBalance':'bonusBalance')+' · '+stars(balance+(deduct?-count:count))
   el.querySelector('[type=submit]').textContent=t(deduct?'deductConfirm':'confirm')+' · \u2066'+(deduct?'−':'+')+count+'\u2069 ⭐'
  }
  el.oninput()
  break}
 case 'storeWritten':{
  const el=modal.querySelector('.now-form')
  if(el.reportValidity())await changeSide(el.sideAction())
  break}
 case 'askRemoveSide':{
  const {id,name,version}=modal.querySelector('.now-form').selectedSide()
  if(!id)return
  pop('sideRemove',`<p><b>${name}</b></p><p>${t('sideKeep')}</p><div class="row">${btn('removeSide:'+id+':'+version,t('removeRow'),'danger')}${btn('startNow',t('cancel'),'soft')}</div>`)
  break}
 case 'removeSide':await changeSide({op,id:v,version:+w});break
 case 'calendarMode':
  if(state.role!=='adult')throw Error('FORBIDDEN')
  openModes(f(),date,pop,state.me.clock24);break
 case 'forecast':
  if(state.role!=='adult')throw Error('FORBIDDEN')
  pop('forecast',forecast(f(),date,+v,state.me.clock24));break
 case 'storyShelf':showLibrary(pop,recentStories(),state.role==='adult'?f().aiBooks:[]);break
 case 'newStory':storyMaker(pop,!state.demo&&state.role==='adult'&&state.owner&&state.hasArt);break
 case 'localStory':storyMaker(pop);break
 case 'aiBook':{
  const book=state.role==='adult'&&f().aiBooks?.find(b=>b.id===v)
  if(!book)throw Error('FORBIDDEN')
  familyBook(book);break}
 case 'book':openBook(pop,date,null,Number.isInteger(+v)?+v:v);break
 case 'createdBook':openBook(pop,date,null,makeStory(+v));break
 case 'makeStory':{
  const prior=recentStories()
  const choices=Array.from({length:variations},(_,i)=>+v*variations+i)
  const unseen=choices.filter(n=>!prior.includes(n))
  const n=unseen.length?unseen[Math.floor(Math.random()*unseen.length)]:prior.findLast(n=>choices.includes(n))
  put('stories',[n,...prior.filter(id=>id!==n)].slice(0,12))
  openBook(pop,date,null,makeStory(n));break}
 case 'previewPage':previewBooks(+v);break
 case 'previewTitle':
 case 'previewPick':{
  const book=bedtimeBooks(f()).find(b=>b.id===v)
  if(!book)throw Error('EXPIRED')
  if(op==='previewTitle'){speak(book.story[1],'ar');break}
  hush()
  modal.dataset.previewPick=v
  openBook(pop,date,null,book.story,true,true,book.id)
  break}
 case 'hearTitle':{
  const book=bedtimeBooks(f()).find(b=>b.id===v)
  if(book&&bedtimeRow(x))speak(book.story[1],'ar')
  break}
 case 'pickStory':{
  if(state.role!=='child'||!bedtimeRow(x))throw Error('storyTimeOnly')
  const book=bedtimeBooks(f()).find(b=>b.id===v)
  if(!book)throw Error('EXPIRED')
  hush()
  let synced=true
  if(x.storyId!==v){
   try{await act({op:'pickStory',key:x.key,id:v},null)}
   catch(e){if(e.message!=='OFFLINE')throw e;synced=false}
  }
  if(state?.role!=='child'||mode)break
  openBook(pop,date,null,book.story,true,false,book.id)
  if(!synced)flash(t('storyOnDevice'))
  break}
 case 'storyPage':
 case 'story':{
  hush()
  const selected=op==='story'&&v===date?tonight(f(),date):null
  if(state.role==='child'){
   if(!bedtimeRow(x))throw Error('storyTimeOnly')
   offeredStory=state.session+'|'+x.key
   if(selected)openBook(pop,date,null,selected.story,true,false,selected.id)
   else pop('pickTonight',storyPicker(f(),x.storyId,op==='storyPage'?+v:0))
  }else if(selected)familyBook(selected,false,w)
  else showLibrary(pop,recentStories(),f().aiBooks)
  break}
 case 'adjustTime':
  if(state.role!=='adult')throw Error('FORBIDDEN')
  openAdjust(f(),now,pop,v,+w,state.me.clock24);break
 case 'runSequence':
  if(dirty)throw Error('flexDraft')
  await act(sequenceStart(f(),now(),v),'nowSaved');break
 case 'saveSequence':
  await act(modal.querySelector('.sequence-form').presetAction(),'sequenceSaved');break
 case 'removeSequence':{
  const saved=f().sequencePresets.find(x=>x.id===v)
  confirmBox('removeSequence',esc(saved.name),'confirmRemoveSequence:'+v+':'+f().version);break}
 case 'confirmRemoveSequence':
  await act({op:'removeSequence',id:v,version:+w});break
 case 'sequence':case 'pausePlay':case 'editSequence':
  if(state.role!=='adult')throw Error('FORBIDDEN')
  if(dirty)throw Error('flexDraft')
  openSequence(f(),now,pop,state.me.clock24,op==='pausePlay',v);break
 case 'nextNow':
  if(dirty)throw Error('flexDraft')
  await act({op,key:v,next:w,version:f().version},'nowSaved');break
 case 'playNow':case 'startNow':
  if(dirty){flash(t('flexDraft'));break}
  openNow(f(),now,pop,state.me.clock24,undefined,op==='playNow');break
 case 'flex':
  if(dirty){flash(t('flexDraft'));break}
  openFlex(f(),now,pop,v,state.me.clock24);break
 case 'page':selectPage(v);break
 case 'turn':turnPage(+v);break
 case 'showMovie':pop('movieSet',moviePanel(f()));break
 case 'showGifts':pop('boxGift',giftCards(f()));break
 case 'movieEdit':pop('movieSet',movieEditor());break
 case 'movieRemove':confirmBox('movieRemove',esc(f().movie.name),'movieDelete');break
 case 'movieDelete':await act({op:'movieSet',id:null,revision:f().movieRevision||0});break
 case 'movieAsk':await act({op:'movieRequest',revision:f().movie.revision},'movieWaiting');break
 case 'movieApprove':case 'movieDecline':
  await act({op:'movieDecision',request:v,state:w,value:op==='movieApprove'?'approve':'decline'},op==='movieApprove'?'movieAllowed':'movieDeclined')
  break
 case 'movieOpen':watchMovie(false);break
 case 'movieReplay':watchMovie(true);break
 case 'guestListen':break
 case 'guestDone':await act({op,date:v},'waitingStep');break
 case 'guestReview':confirmBox('guestConfirm',t('guestHint'),'guestApprove:'+v);break
 case 'guestApprove':case 'guestRetry':await act({op:'guestReview',date:v,value:op==='guestApprove'?'approved':'retry',request:guestReport(f(),v)?.request},op==='guestApprove'?'guestEarned':'saved');break
 case 'bedAlarm':
  if(dirty){flash(t('flexDraft'));break}
  await act({op,version:f().version,enabled:f().bedAlarm===false});break
 case 'tryBedAlarm':showBedtime(dayTiming(f(),date).bed,true,true);break
 case 'phonePanel':
  if(dirty)throw Error('flexDraft')
  if(state.role!=='adult'||state.demo)throw Error('FORBIDDEN')
  await sync()
  await showPhone()
  break
 case 'phoneSet':{
  if(state.role!=='adult'||state.demo||offline)throw Error(offline?'OFFLINE':'FORBIDDEN')
  const previous=modal.querySelector('.phone-panel')?.dataset.version||''
  await act({op:'phoneControl',mode:v,minutes:+w||0,previous},null)
  await showPhone(v==='connect')
  break}
 case 'phoneDisconnect':confirmBox('phoneDisconnect',t('phoneOffInfo'),'phoneRemove:'+f().iphone.version);break
 case 'phoneRemove':await act({op:'phoneControl',mode:'disconnect',previous:v});break
 case 'phoneCopy':case 'phoneShare':{
  const panel=modal.querySelector('.phone-panel'),url=panel?.shortcutURL
  if(!url||state.role!=='adult')throw Error('FORBIDDEN')
  const result=panel.querySelector('.phone-copy')
  try{
   if(op==='phoneShare')await navigator.share({url})
   else{await navigator.clipboard.writeText(url);result.textContent=t('phoneCopied')}
  }catch(e){
   if(e.name==='AbortError')break
   const input=document.createElement('input')
   input.readOnly=true;input.dir='ltr';input.value=url
   result.textContent=t('phoneManual');result.append(input);input.select()
  }
  break}
 case 'devicePanel':myDevice();break
 case 'night':
  night=({Auto:'On',On:'Off',Off:'Auto'})[night]||'Auto'
  put('night',night);appearance();myDevice();break
 case 'awake':
  await screenLock(!awake);awake=!awake;put('awake',awake);myDevice();break
 case 'alerts':
  try{await subscribe(state,api)}catch(e){throw Error(e.message==='AUTH_REQUIRED'?e.message:'alertHelp')}
  myDevice();flash(t('saved'));break
 case 'testAlert':{
  const r=await api({op:'testAlert',session:state.session})
  flash(t(r.delivered?'testSent':'alertFail'));break}
 case 'editPin':pop('childLock',form('setPin',pinField('pin','childLock')+pinField('again','pinAgain')));break
 case 'removePin':confirmBox('disablePin',t('childLock'),'clearPin');break
 case 'clearPin':await api({op:'setPin',pin:'',session:state.session});state.hasPin=false;myDevice();flash(t('saved'));break
 case 'newGreeting':
  pop('newGreeting',form('greet',`<p>${t('greetingInfo')}</p>
   <label>${t('delivery')}<input type="datetime-local" name="due"></label>
   ${btn('record',icon('mic')+t('record'),'blue')}<audio controls hidden></audio>`,'voiceSend'))
  modal.querySelector('form').dataset.id=crypto.randomUUID()
  modal.querySelector('[type=submit]').disabled=true
  break
 case 'hear':await showGreeting(v);break
 case 'dropGreeting':confirmBox('removeRow',t('greetings'),'confirmDrop:'+v);break
 case 'confirmDrop':await api({op:'drop',id:v,session:state.session});close();await sync();break
 case 'planBox':{
  pop('boxPlan',form('boxPlan',boxSettings(f(),date,rows)))
  const warn=modal.querySelector('.box-warning')
  if(warn)modal.querySelector('[name="goal"]').onchange=e=>{warn.hidden=+e.target.value<=+warn.dataset.limit}
  break}
 case 'deliverTreat':confirmBox('boxDelivered',t('gift_'+w),'confirmTreat:'+v+':'+w);break
 case 'confirmTreat':await act({op:'deliverTreat',date:v,activity:w});break
 case 'album':{
  const {counts}=medalBook(f())
  pop('boxBook',album(counts))
  if(p.sound)speak(t('boxBook'),lang,[counts.every(Boolean)?'boxFull':'boxBook'])
  break}
 case 'medal':case 'hearMedal':{
  const {counts}=medalBook(f())
  if(counts[+v]&&op==='medal')pop('boxMedal',reveal(+v,counts))
  const id=counts[+v]?'box'+v:'boxHidden'
  if(p.sound)speak(t(id),lang,[id])
  break}
 case 'hearGift':if(p.sound)speak(t('gift_'+v),lang,[v]);break
 case 'surprise':{
  const b=boxStatus(f(),rows)
  if(!b.ready){
   pop('boxTitle',lockedBox(b,medalBook(f()).counts))
   if(p.sound)speak(t(b.pending>=b.left?'boxWait':'boxRule'),lang,[b.pending>=b.left?'boxWait':'boxLeft'+b.left])
   break
  }
  if(!b.opened)await act({op,date},null)
  const day=today(),row=day.rows.find(x=>x.badge!=null)
  if(!row||day.date!==date)break
  const {counts}=medalBook(f()),gift=row.treatDone?null:row.boxTreat
  pop('boxTitle',reveal(row.badge,counts,gift,!b.opened))
  if(!b.opened)celebrate()
  const clips=b.opened?[]:['boxWin']
  clips.push('box'+row.badge)
  if(!b.opened&&counts.every(Boolean)&&counts[row.badge]===1)clips.push('boxFull')
  if(gift)clips.push(gift)
  if(p.sound)speak(t('box'+row.badge)+(gift?'. '+t('gift_'+gift):''),lang,clips)
  break}
 case 'speechSetting':
  await api({op:'speechSetting',session:state.session,enabled:!!f().pauseSpeech})
  await sync();flash(t('saved'));break
 case 'addTask':
  if(state.role!=='adult'||state.demo)throw Error('FORBIDDEN')
  pop('voiceNew',form('voiceTask',`<p>${t('voiceHint')}</p>
   <label>${t('voiceName')}<input name="label" maxlength="60" dir="auto" placeholder="${t('voiceLabel')}"></label>
   ${estimatePanel(true)}<label>${t('cost')}<select name="points">${[1,2,3,4,5].map(n=>`<option value="${n}">${stars(n)}</option>`).join('')}</select></label>
   ${btn('record',icon('mic')+t('record'),'blue')}<audio controls hidden></audio>`,'voiceSend'))
  modal.querySelector('form').dataset.id=crypto.randomUUID()
  modal.querySelector('[type=submit]').disabled=true
  break
 case 'record':await record(modal.querySelector('form'),t,flash);break
 case 'listenTask':{
  const item=state.voices.find(x=>x.id===v)
  pop('voiceListen',`<h3>${esc(item.label)}</h3><audio hidden controls></audio>`)
  const player=modal.querySelector('audio')
  const result=await api({op:'voice',action:'listen',id:v,session:state.session})
  playVoice(player,result.pcm);break}
 case 'removeTask':confirmBox('voiceRemove',esc(state.voices.find(x=>x.id===v).label),'dropTask:'+v+':'+w);break
 case 'dropTask':case 'approveTask':case 'redoTask':case 'sendTask':{
  const action={dropTask:'remove',approveTask:'approve',redoTask:'retry',sendTask:'submit'}[op]
  const body={op:'voice',action,id:v,revision:+w,session:state.session}
  try{await api(body)}catch(e){
   if(e.message!=='OFFLINE'||action!=='submit'||state.role!=='child')throw e
   const task=state.voices.find(item=>item.id===v)
   if(!task)throw Error('EXPIRED')
   put('queue',[...queued(),{...body,rid:crypto.randomUUID()}])
   task.status='pending';offline=true;put('cache',{...state,live:undefined});render();flash(t('queued'));break
  }
  close();await sync();flash(t(action==='submit'?'pending':action==='approve'?'voiceApproved':'saved'));break}
 case 'parent':if(state.demo)pop('parent',`<p>${t('demoInfo')}</p>${btn('auth:login',t('login'),'primary')}${btn('demoParent',t('demoParent'),'soft')}${installButton()}`);else{mode='login';render()}break
 case 'sampleRoute':trySoundRoute(v);break
 case 'saveRoute':
  if(!['media','web','auto'].includes(v))throw Error('INVALID')
  hush();put('soundRoute',v==='auto'?null:v);close();flash(t('saved'));break
 case 'testMarin':{
  hush()
  if(!p.sound)await act({op:'profile',profile:{...p,sound:true}},null)
  soundOptions();trySoundRoute('media');break}
 case 'voice':{
  if(p.sound&&get('soundRoute')==='web'){speak(t('brand'),'ar',['welcome']);break}
  if(!p.sound||/iPhone|iPad|iPod/.test(navigator.userAgent)){
   hush()
   const sample=testMarin().then(()=>true,()=>false)
   if(!p.sound)await act({op:'profile',profile:{...p,sound:true}},null)
   flash(t(await sample?'marinPlaying':'marinRetry'))
   break
  }
  const summary=app.querySelector('.scene')?.dataset.say||kuwaitiTap('page:'+page)||t('home')
  speak(lang==='ar'?summary:document.querySelector('main').innerText)
  break}
 case 'read':speak(modal.querySelector('.mood-advice')?.dataset.say||(lang==='ar'?modal.querySelector('h2').innerText:modal.innerText));break
 case 'picture':choosePicture();break
 case 'avatar':await changeProfile({avatar:+v});break
 case 'removePhoto':confirmBox('removePhoto',t('photoNotice'),'confirmRemovePhoto');break
 case 'confirmRemovePhoto':await updatePhoto();break
 case 'ps5':{
  const sel=modal.querySelector('select[name=icon]')
  const el=sel.form
  if(el.dataset.form.startsWith('rewardEdit:')&&!el.elements.ar.value.trim()&&!el.elements.en.value.trim()){
   el.elements.ar.value='وقت البلايستيشن';el.elements.en.value='PS5 time'
   el.elements.ar.dispatchEvent(new Event('input',{bubbles:true}))
  }
  sel.value='ps5';sel.dispatchEvent(new Event('change',{bubbles:true}))
  break}
 case 'profile':if(state.role==='adult'){profileDraft=null;wizard()}else pop('boutique',boutique(f(),p.outfit?.shirt));break
 case 'pick':profileDraft[v]=['color','avatar','number'].includes(v)?+w:v==='sound'?w==='true':w;if(v==='sound'&&w==='true')speak(t('sound'));wizard(step);break
 case 'wizard':wizard(+v);break
 case 'saveProfile':await changeProfile({...profileDraft,ready:true});break
 case 'feel':pop('mood',`<div class="options mood-picker">${moods.map(k=>btn('emotion:'+k,emotion(k)+t(k),'soft')).join('')}</div>`);break
 case 'emotion':
  await act({op:'feel',value:v},null)
  pop(v,`<div class="mood-advice" data-say="${esc(moodSpeech(v,t,lang))}">${emotion(v)}<p>${t(v+'Idea')}</p></div>
   <div class="row">${btn('read',icon('sound')+t('sound'),'soft')}${btn('help',icon('hand')+t('help'),'blue')}${btn('closeModal',t('back'),'primary')}</div>`);break
 case 'handoff':await act({op,key:v},'pending');break
 case 'timer':await act({op:'timer',key:x.key,running:!!x.started},null);break
 case 'swap':await act({op:'swap',date,key:v});break
 case 'choices':{
  if(!canChooseGame(x)||slotKey&&x.key!==slotKey){close();throw Error('EXPIRED')}
  const count=Math.ceil(x.options.length/15)
  const n=Math.min(count-1,Math.max(0,v===undefined?Math.floor(x.options.indexOf(x.choice)/15):Number(v)))
  const turn=(to,label,cls)=>btn('choices:'+to,icon('arrow'),'soft '+cls,
   `data-slot="${esc(x.key)}" aria-label="${t(label)}" ${to<0||to>=count?'disabled':''}`)
  const controls=count>1?`<div class="game-turns">${turn(n-1,'pageBack','prev')}<bdi dir="ltr">${n+1} / ${count}</bdi>${turn(n+1,'pageForward','next')}</div>`:''
  pop(x.choice?'changeGame':'choose',`<div class="game-buttons game-library">${gameButtons({...x,options:x.options.slice(n*15,n*15+15)},c)}</div>${controls}`);break}
 case 'choice':
  if(!canChooseGame(x)||x.key!==slotKey){close();throw Error('EXPIRED')}
  if(x.choice===v){close();break}
  await act({op,key:slotKey,value:v},null);break
 case 'step':await act({op:'done',key:v},'pending');break
 case 'done':if(x?.options.length&&!x.choice)return click('choices');await act({op,key:x.key},x.goal?'pending':'finished');break
 case 'help':case 'break':await act({op,date},'sent');break
 case 'carInfo':pop('carTitle',`<p>${t('carGame')}</p>`);break
 case 'target':await changeProfile({target:v});break
 case 'request':await act({op,id:v,cost:c.rewards.find(r=>r.id===v).cost},'requested');break
 case 'link':confirmBox('link',t('linkInfo'),state.demo?'demo':'pairDevice');break
 case 'pairDevice':await api({op:'link',confirm:true});close();app.replaceChildren();state=null;put('switch',crypto.randomUUID());await sync();break
 case 'close':await act({op,id:v});break
 case 'review':{
  const a=opportunities(Object.values(f().days).flat()).find(r=>r.key===v)
  await act({op,key:v,value:w,direct:a.state!=='pending',request:a.request});break}
 case 'order':{
  const o=f().orders.find(a=>a.id===v)
  if(['cancel','delay'].includes(w))pop(w,form('reason:'+v+':'+w,field('reason')))
  else await act({op,id:v,state:o.state,value:w},w==='approve'?(o.kit?'kitPaid':'rewardPaid'):'saved')
  break}
 case 'correction':pop(op,form('correction:'+v,field('reason')+'<select name="amount" aria-label="'+t('correction')+'"><option>1</option><option>-1</option></select>'));break
 case 'device':await api({op,id:v});await sync();break
 case 'secure':pop(v,form(action,(v==='invite'?field('email','', 'email'):'')+(v==='delete'?`<p>${t('deleteInfo')}</p>`+field('confirm','','text','family'):'')+field('password','','password'),'confirm'));break
 case 'estimateReward':pop('starCalc',trainForm(false,edit.config.rewards.length));break
 case 'idea':pop('training',trainForm(false,edit.config.rewards.length,+v));break
 case 'rewardEdit':case 'goalEdit':pop('training',trainForm(op==='goalEdit',+v));break
 case 'type':readTimings();edit.type=v;render();break
 case 'edit':case 'add':{
  readTimings()
  const row=op==='edit'&&editing()[+v]
  if(row&&edit.type==='exception'&&edit.date===date&&row.start<=today().minute&&!dirty){
   openFlex(f(),now,pop,row.id,state.me.clock24)
  }else pop('schedule',rowForm(row?+v:editing().length))
  break}
 case 'move':{
  readTimings();let a=editing(),i=+v,j=i+(+w)
  if(!a[j])break
  const l=Math.min(i,j),r=l+1,first=a[l],last=a[r],d=last.end-last.start,gap=last.start-first.end
  const start=first.start,end=last.end
  a[l]={...last,start,end:start+d};a[r]={...first,start:start+d+gap,end};dirty=true;render();break}
 case 'drop':confirmBox('removeRow',txt(editing()[+v]),'dropConfirmed:'+v);break
 case 'dropConfirmed':readTimings();editing().splice(+v,1);dirty=true;close();render();break
 case 'reviewSchedule':readTimings();reviewSchedule();break
 case 'exception':case 'publish':{
  const payload=op==='exception'?{date:edit.date,rows:edit.rows}:{config:edit.config,confirm:true}
  if(v==='today'){
   if(!reviewedTimes)throw Error('EXPIRED')
   payload.today=reviewedTimes
  }
  const msg=payload.today?'savedBoth':op==='publish'&&page==='schedule'&&f().published?'savedTemplate':'saved'
  await act({op,version:edit.version,...payload},msg)
  selectPage('dashboard');break}
 }
}
// Only explicit owner actions start generation. Closing the reader stops the
// sequence after the current batch. Each completed batch is saved server-side.
function storyReviewText(review){
 if(!review||!Number.isFinite(review.score)||!review.scores)return ''
 const names={logic:'storyReviewLogic',engagement:'storyReviewEngagement',age:'storyReviewAge',choices:review.mode==='linear'?'storyReviewSequence':'storyReviewChoices',language:'storyReviewLanguage',originality:'storyReviewOriginality',value:'storyReviewValue'}
 return t('storyReviewScore')+' '+(review.score/10).toFixed(2)+'/10 · '+t(review.approved?'storyReviewAccepted':'storyReviewRejected')+'\n'+Object.entries(names).map(([key,name])=>t(name)+' '+review.scores[key]+'/10').join(' · ')+'\n'+t(review.mode==='linear'?'storyReviewSequenceCheck':'storyReviewPaths')+' '+review.checked+'/'+review.expected+(review.model?'\n'+t('storyReviewModel')+': '+review.model:'')+(review.referenceTitle?'\n'+t('storyReviewReference')+': '+review.referenceTitle:'')+(review.notes?'\n'+t('storyReviewNotes')+': '+review.notes:'')+(review.evidenceInvalid?'\n'+t('storyReviewEvidenceInvalid'):'')
}
function familyBook({id,story,review},draw=false,back=null){
 const host=openBook(pop,today().date,back,story,false,false,id)
 const grade=storyReviewText(review)
 if(grade&&state.role==='adult'){
  const info=document.createElement('small')
  info.style.whiteSpace='pre-line'
  info.textContent=grade
  document.querySelector('dialog article')?.before(info)
 }
 if(!host||state.demo||state.role!=='adult'||!state.owner||!state.hasArt)return
 const art=story[2].art,session=state.session
 if(!missingSheets(art).length)return
 const box=document.createElement('section')
 box.className='art-job'
 host.before(box)
 const current=()=>box.isConnected&&state?.session===session&&state?.role==='adult'
 function offer(reason){
  box.innerHTML='<details><summary>🎨 '+t('artStart')+' · '+missingSheets(art).length+'/'+sheets.length+'</summary>'+
   '<small>'+t('artPrivacy')+'</small><label class="checkline"><input type="checkbox">'+t('storyConsent')+'</label>'+
   '<button class="primary" type="button" disabled>'+t('artStart')+'</button></details>'
  if(reason){
   const msg=document.createElement('strong')
   msg.textContent=t(reason)
   box.prepend(msg)
  }
  const check=box.querySelector('input'),start=box.querySelector('button')
  check.onchange=()=>{start.disabled=!check.checked}
  start.onclick=()=>{if(check.checked&&current())paint()}
 }
 async function paint(){
  let stop=false
  box.innerHTML='<div role="status"></div><progress max="'+sheets.length+'"></progress><button class="soft" type="button">'+t('artStop')+'</button>'
  const status=box.firstChild,bar=box.querySelector('progress'),cancel=box.querySelector('button')
  cancel.onclick=()=>{stop=true;cancel.disabled=true}
  for(const sheet of missingSheets(art)){
   if(!current())return
   if(stop)return offer()
   bar.value=sheets.length-missingSheets(art).length
   status.textContent=t('artProgress')+' · '+(bar.value+1)+' / '+sheets.length
   const result=await api({op:'storyArt',session,book:id,sheet,claim:crypto.randomUUID(),grantOnly:true}).catch(()=>({reason:'artFailed'}))
   if(result.ready)art[sheet]=true
   if(!current())return
   if(!result.ready)return offer(result.reason||'artFailed')
   host.refreshArt()
  }
  box.textContent='✓ '+t('artDone')
 }
 if(draw)paint()
 else offer()
}
async function submit(el){
 const [op,v,w]=el.dataset.form.split(':'),d=Object.fromEntries(new FormData(el))
 if(['login','signup','recover','reset','create','accept'].includes(op)){
  await api({op,...d,locale:lang,code})
  if(op==='recover'||op==='signup')put('verify',op)
  if(op==='login'){put('cache',null);put('queue',null)}
  if(['signup','recover','reset'].includes(op)){mode='login';render({email:d.email});flash(t(op==='reset'?'saved':'mail'))}
  else {mode='';dirty=false;await sync()}
  return
 }
 switch(op){
 case 'orderTime':case 'rewardTime':{
  const event=parseEvent(d,f().config.zone,now())
  await act({op,id:v,version:+el.dataset.version,event,previousDate:el.dataset.date},op==='orderTime'?'orderTimeSaved':'saved')
  break}
 case 'trial':await act({op,date:el.dataset.day,previous:el.dataset.prev,value:+d.value,note:d.note});break
 case 'phoneRule':case 'phoneOverride':{
  if(state.role!=='adult'||state.demo||offline)throw Error('FORBIDDEN')
  const previous=modal.querySelector('.phone-panel').dataset.version
  const options=op==='phoneRule'?{mode:'custom',start:minutes(d.start),end:minutes(d.end),days:new FormData(el).getAll('days').map(Number)}:{mode:d.override,minutes:+d.minutes}
  if(op==='phoneRule'&&(!options.days.length||options.end<=options.start)){
   flash(lang==='ar'?'اختار يوم واحد على الأقل وخلّ النهاية بعد البداية':'Pick days and an end time after the start');break
  }
  await act({op:'phoneControl',previous,...options},null)
  await showPhone()
  break}
 case 'saveJar':await act({op,previous:el.dataset.prev,balance:+el.dataset.balance,id:d.id,cost:+el.elements.id.selectedOptions[0].dataset.cost,amount:+d.amount});break
 case 'challenge':await act({op,previous:el.dataset.prev,date:el.dataset.day,value:'start',partner:d.partner,habit:d.habit});break
 case 'createStory':{
  const status=el.querySelector('[role=status]'),id=el.dataset.rid
  if(/[<>@]|https?:|www\.|[0-9٠-٩]{6}/iu.test(d.topic)){status.textContent=t('storyTopicInvalid');el.elements.topic.focus();break}
  if(/[<>@]|https?:|www\.|[0-9٠-٩]{6}/iu.test(d.customLesson||'')){status.textContent=t('storyOptionsInvalid');el.elements.customLesson.focus();break}
  status.textContent=t('storyWait')
  const storyFields=['topic','lesson','genre','customLesson','illustrate','format','modelTier'].map(name=>el.elements[name]).filter(Boolean)
  storyFields.forEach(field=>field.disabled=true)
  el.querySelector('[type=submit]').disabled=true
  el.elements.grantOnly.disabled=true
  const result=await api({op,session:state.session,rid:id,value:+d.lesson,topic:d.topic.trim(),genre:d.genre,format:d.format,modelTier:d.modelTier,customLesson:(d.customLesson||'').trim(),grantOnly:!!d.grantOnly,editorial:el.dataset.editorial==='2'}).catch(()=>({reason:'storyUnknown'}))
  if(!el.isConnected)break
  if(!result.story){
   const reason=result.reason||'storyFailed'
   const grade=storyReviewText(result.review)
   status.textContent=t(reason)+(grade?'\n'+grade:'')
   status.style.whiteSpace='pre-line'
   // Unknown delivery may have saved a story. Check the shelf before resubmitting.
   if(reason!=='storyUnknown'){
    storyFields.forEach(field=>field.disabled=false)
    if(el.elements.format?.value==='linear')el.elements.illustrate.disabled=true
    el.elements.grantOnly.disabled=false
    el.elements.grantOnly.checked=false
    el.dataset.rid=crypto.randomUUID()
    el.querySelector('[type=submit]').disabled=false
   }
   break
  }
  if(result.saved)f().aiBooks=[{id,story:result.story,review:result.review,referenceId:result.referenceId},...(f().aiBooks||[]).filter(x=>x.id!==id)].slice(0,12)
  if(result.saved)familyBook(f().aiBooks[0],!!d.illustrate)
  else openBook(pop,today().date,null,result.story)
  if(!result.saved)flash(t('storyUnsaved'))
  break}
 case 'movieEdit':{
  const id=movieId(d.url)
  if(!id)throw Error('movieInvalid')
  await act({op:'movieSet',id,name:d.name.trim(),revision:f().movieRevision||0});break}
 case 'gamePlan':{
  const ids=gameList(f().config).filter(g=>d['play-'+g.id]).map(g=>g.id)
  await act({op,ids,date:d.date,slot:d.slot,version:+d.version,regular:!!d.regular,name:d.name.trim(),icon:d.gameIcon},'gameSaved',el.dataset.rid)
  break}
 case 'deduct':{
  if(!d.reason.trim())throw Error('REASON')
  try{
   await act({op,amount:+d.amount,balance:+el.dataset.balance,reason:d.reason.trim()},'deducted',el.dataset.rid)
  }catch(e){
   if(e.message!=='BALANCE_CHANGED')throw e
   close();await sync();flash(t('BALANCE_CHANGED'))
  }
  break}
 case 'bonus':await act({op,amount:+d.amount,reason:d.reason.trim()},'bonusAdded',el.dataset.rid);break
 case 'saveSide':await changeSide(el.sideAction());break
 case 'sequence':await act(el.sequenceAction(),'nowSaved');break
 case 'startNow':await act(el.nowAction(),'nowSaved');break
 case 'calendarMode':await act(el.modeAction(),'modeSaved',el.dataset.rid);break
 case 'adjustTime':await act(el.timeAction(),'timeSaved',el.dataset.rid);break
 case 'flex':await act(el.flexAction(),'flexSaved');break
 case 'boxPlan':
  await act({op,date:d.todayDate,revision:+d.revision,goal:+d.goal,today:+(d.today??-1),tomorrow:+d.tomorrow,
   giftToday:d.giftToday||'',giftTomorrow:d.giftTomorrow})
  break
 case 'unlock':case 'setPin':
  if(op==='setPin'&&d.pin!==d.again)throw Error('BAD_PIN')
  await api({op,pin:d.pin,session:state.session})
  if(op==='setPin')state.hasPin=true
  myDevice();if(op==='setPin')flash(t('saved'));break
 case 'greet':{
  const due=d.due?new Date(d.due).valueOf():null
  if(d.due&&(!Number.isFinite(due)||due<Date.now()-60000||due>Date.now()+31*86400000))throw Error('dueError')
  await api({op,due,session:state.session,id:el.dataset.id,pcm:samples()})
  close();await sync();flash(t('sent'));break}
 case 'voiceTask':{
  await api({op:'voice',action:'create',session:state.session,id:el.dataset.id,label:d.label.trim()||t('voiceLabel'),points:+d.points,pcm:samples()})
  close();await sync();flash(t('sent'));break}
 case 'photo':await updatePhoto(el.querySelector('canvas'));break
 case 'enableArt':{
  if(!(d.key instanceof File)||d.key.size>100)throw Error('KEY')
  await api({op,session:state.session,key:(await d.key.text()).trim()})
  close();dirty=false;await sync();choosePicture();flash(t('artOn'));break}
 case 'secure':{
  const r=await api({op:v,id:w,...d})
  close()
  if(v==='export'){
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(r,null,2)],{type:'application/json'}));a.download='family.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  }else if(v==='invite')pop('invite',`<p>${t('inviteInfo')}</p><code dir="ltr">${esc(r.invite)}</code>`)
  if(['transfer','delete'].includes(v)){put('signed',null);location.replace('/');return}
  await sync();break}
 case 'member':
  if(state.demo){state.me={...state.me,...d,clock24:!!d.clock24};dirty=false;render()}
  else{await api({op,...d,clock24:!!d.clock24,locale:lang});dirty=false;await sync()}break
 case 'note':case 'settings':await act({op,...d,version:f().version});break
 case 'correction':await act({op,id:v,amount:+d.amount,reason:d.reason});break
 case 'reason':await act({op:'order',value:w,id:v,state:f().orders.find(o=>o.id===v).state,reason:d.reason});break
 case 'row':{
  const day=today(),old=editing()[+v],start=minutes(d.start),end=minutes(d.end)
  if(!(end>start))throw Error('INVALID')
  if(edit.type==='exception'&&edit.date===day.date&&(start<=day.minute||old?.start<=day.minute)){
   flash(t('blockedTime'));return
  }
  const saved=saveRow(+v,d)
  dirty=true;close();render()
  try{reviewSchedule(saved)}catch(e){flash(t(e.message)+' · '+t('draftOnly'))}
  break}
 case 'goalEdit':case 'rewardEdit':{
  if(op==='rewardEdit'){
   d.en=d.en.trim()||d.ar
   d.icon=await el.savePicture()
   if(!el.isConnected||!d.icon)return
   const old=edit.config.rewards[+v]
   const event=parseEvent(d,edit.config.zone,now(),eventFor(old))
   if(event||eventFor(old)||old?.event===false)d.event=event
   else if(isFinal(d))d.event=eventFor(d)
  }
  const list=edit.config[op==='goalEdit'?'goals':'rewards']
  if(op==='rewardEdit'&&(el.elements.icon.dataset.manual==='yes'||(!el.elements.icon.dataset.manual&&list[+v]?.manualIcon)))d.manualIcon=true
  list[+v]={...d,id:list[+v]?.id||crypto.randomUUID(),active:!!d.active,...(d.cost?{cost:+d.cost}:{})}
  dirty=true;close();render()
  if(op==='rewardEdit'){
   app.querySelector('[data-do="reviewSchedule"]')?.scrollIntoView({block:'center'})
   flash(t('draftReward'))
  }
  break}
 }
}
async function run(fn){
 if(busy)return
 busy=true
 try{await fn()}catch(e){
  if(e.message==='AUTH_REQUIRED')expired()
  else if(e.message==='STALE_VERSION'||e.message==='ALREADY_REVIEWED')pop(e.message,btn('reload',t('reload'),'primary'))
  else flash(t(e.message==='UNCONFIGURED'?'OFFLINE':e.message))
 }finally{busy=false}
}
modal.addEventListener('cancel',()=>close())
window.addEventListener('pagehide',()=>{stopBedtime();stopMovie();hush();clearVoice()})
document.addEventListener('play',e=>{if(e.target.matches('audio'))hush()},true)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)stopBedtime()
 if(document.hidden&&modal.querySelector('[data-form="voiceTask"],[data-form="greet"],.device-panel,[data-form="unlock"]'))close()
 if(!document.hidden){touched=true;if(awake)screenLock(true).catch(()=>flash(t('awakeError')))}
})
document.addEventListener('pointerdown',()=>{touched=true},{passive:true})
modal.addEventListener('change',e=>{
 if(e.target.name==='photo')previewPhoto(e.target)
 if(e.target.name==='icon')modal.querySelector('.ps5-shortcut')?.setAttribute('aria-pressed',String(e.target.value==='ps5'))
})
document.addEventListener('click',e=>{
 if(state?.role==='child'&&state.data?.profile.sound&&get('soundRoute')!=='media'&&!e.target.closest('.sound-options')){
  try{enableAudio()}catch{}
 }
 const el=e.target.closest('[data-do],[data-say],.child h1,.child h2,.child p,.child .status,.child .console-cue,.child .morning strong,.child .step-count,.logo,dialog h2,dialog p')
 if(!el||busy)return
 describeTap(el)
 if(el.dataset.do)run(()=>click(el.dataset.do,el.dataset.slot))
})
document.addEventListener('submit',e=>{e.preventDefault();run(()=>submit(e.target))})
app.addEventListener('input',e=>{if(!mode)dirty=true})
app.addEventListener('change',e=>{if(e.target.name==='zone'&&document.querySelector('#zonePreview')){try{document.querySelector('#zonePreview').textContent=t('zonePreview')+' · '+hm(local(now(),e.target.value).minute)}catch{flash(t('ZONE'))}}if(e.target.name==='date'&&e.target.value){edit.date=e.target.value;loadDay(f());render()}})
setInterval(()=>{
 if(!state?.data||mode||busy)return
 tickEvents(document,now())
 if(state.role!=='child'){
  const {minute}=today()
  if(page==='dashboard'&&minute!==oldMinute&&!dirty&&!modal.open){render();return}
  if(minute!==oldMinute){appearance();if(page!=='dashboard')oldMinute=minute}
  const counter=app.querySelector('[data-parent-timer]')
  if(counter)counter.textContent=parentTime(+counter.dataset.parentTimer,minute,now())
  return
 }
 const {current,minute,rows}=today()
 checkBedtime(state,now())
 activityCue()
 offerStory()
 const cue=consoleCue(rows,minute)
 if(cue&&f().profile.sound&&lastCue!==cue.row.key+cue.ended){
  lastCue=cue.row.key+cue.ended
  speak(t(cue.ended?'consoleEnd':'consoleSoon'))
 }
 if(minute!==oldMinute){if(!current&&reminder.endsWith('true')&&f().profile.sound){speak(t('ended'));reminder=''}render();return}
 const el=document.querySelector('#timer')
 if(el&&current){
  const ms=remaining(current,now(),f().config.zone)
  if(!el.contains(document.activeElement))el.innerHTML=timer(current,now(),f().config.zone)
  if(!isConsole(current)&&f().profile.sound&&current.remind&&ms<=current.remind*60000&&reminder!==current.key+!!ms){
   reminder=current.key+!!ms;speak(ms?el.innerText:t('ended'),lang,ms?['remaining']:['ended'])
  }
 }
},1000)
// Outfit previews have no unsaved input and can safely receive an approval live.
function modalBusy(){return modal.open&&!modal.querySelector('.boutique')}
function canRefresh(){return !state?.demo&&!busy&&!mode&&!modalBusy()&&!document.hidden}
let signalTimer,needsRead=false,lastSignal=0
const live=childSignal(probe=>{
 if(!probe)needsRead=true
 clearTimeout(signalTimer)
 signalTimer=setTimeout(readSignal,Math.max(0,lastSignal+250-performance.now()))
})
function updateSignal(){
 const config=state?.role==='child'&&!state.demo&&!mode&&!document.hidden&&navigator.onLine!==false?state.live:null
 live.update(config)
 if(!config){clearTimeout(signalTimer);needsRead=false}
}
function readSignal(){
 if(!state?.live||state.role!=='child'||state.demo||mode||document.hidden||modalBusy())return
 if(busy||updating){signalTimer=setTimeout(readSignal,100);return}
 const probe=!needsRead&&!queued().length&&!offline
 needsRead=false;lastSignal=performance.now()
 sync(true,probe)
}
function refresh(){
 updateSignal()
 if(canRefresh())sync(true)
}
// Full sync also handles scheduled greetings, last-seen updates and offline recovery.
let ticks=0
setInterval(()=>{
 ticks=(ticks+1)%12
 if(!ticks)return refresh()
 if(!canRefresh()||updating||offline||state?.role!=='child'||queued().length||(live.ready()&&ticks%6))return
 // Probe each second without a socket, and periodically catch missed broadcasts.
 sync(true,true)
},1000)
modal.addEventListener('close',()=>{
 if(!modal.open&&modal.querySelector('[data-sample]')){modal.querySelector('[data-sample]').pause();hush()}
 if(state?.role==='child'&&!busy)refresh()
})
window.addEventListener('storage',e=>{if(e.key==='day.switch'&&!state?.demo)location.reload()})
window.addEventListener('offline',updateSignal)
window.addEventListener('pagehide',()=>live.update(null))
window.addEventListener('online',refresh);document.addEventListener('visibilitychange',refresh)
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
if('serviceWorker'in navigator){
 const sw=navigator.serviceWorker,existing=!!sw.controller
 const update=()=>{
  if(!updateReady||busy||dirty||document.querySelector('dialog[open]')||mode||queued().length||document.hidden)return
  location.reload()
 }
 sw.addEventListener('controllerchange',()=>{if(existing){updateReady=true;update()}})
 sw.addEventListener('message',e=>{
  if(['openActivity','openRewards'].includes(e.data)&&state?.role==='child'&&!state.demo&&!mode&&!busy&&(!modal.open||modal.querySelector('.reward-zoom'))){
   selectPage(e.data==='openRewards'?'rewards':'home')
   refresh()
  }else if(e.data==='sync')refresh()
 })
 sw.register('/sw.js',{updateViaCache:'none'}).then(reg=>{
  let lastCheck=Date.now()
  const checkRelease=()=>{
   if(document.hidden||navigator.onLine===false||Date.now()-lastCheck<60000)return
   lastCheck=Date.now()
   reg.update().catch(()=>{})
  }
  document.addEventListener('visibilitychange',checkRelease)
  window.addEventListener('online',checkRelease)
  setInterval(checkRelease,120000)
  setInterval(update,2000)
 }).catch(()=>{})
}
if(code){mode=get('verify')==='recover'?'reset':'login';render()}else await sync()

