import {dayType} from './asa.js'
import {familyLinks,modeButton} from './family-days.js'
import {currentTimeCard} from './today.js'
import {moviePanel} from './movie.js'
import {estimatePanel} from './estimator.js'
import {designerPanel} from './designer.js'
import {isBadge,isPicture,rewardIcon} from './badges.js'
import {familyBox} from './box.js'
import {weekly,greetingPanel,deviceSummary} from './companion.js'
import {sideGoal,goalPoints,dayTiming,opportunities,morningSteps,asSchedule,prepare,local,hm,minutes,icons,sideTasks,gameOptions,gameList,gameIcons,playTarget,item,plus} from './model.js'
import {t,stars,lang} from './lang.js'
import {icon,star} from './icons.js'
import {gameArt,activityStars,guestPanel,voiceTasks,stepIcon,btn,esc,art,player,emotion,txt,clock,title,header,tabs,langBtn,logo,installButton} from './ui.js'
export const field=(k,value='',type='text',label=k,extra='')=>`<label>${t(label)}<input name="${k}" type="${type}" value="${esc(value)}" ${['email','time','number','date','password'].includes(type)?'dir="ltr"':'dir="auto"'} ${extra} required></label>`
const box=(k,on,label)=>`<label class="checkline"><input name="${k}" type="checkbox" ${on?'checked':''}>${label}</label>`
const select=(k,v,label,pairs)=>`<label>${t(label)}<select name="${k}">${pairs.map(([key,name])=>`<option value="${esc(key)}" ${v===key?'selected':''}>${name}</option>`).join('')}</select></label>`
export const form=(id,body,label='save')=>`<form data-form="${id}">${body}<button class="primary" type="submit">${t(label)}</button></form>`
export const zones=(zone)=>field('zone',zone,'text','zone','list="zones"')+`<datalist id="zones">${Intl.supportedValuesOf('timeZone').map(z=>`<option>${z}</option>`).join('')}</datalist>`
export function authView(mode,values={}){
 const setup=['create','accept'].includes(mode)
 const body=setup?field('name',values.name)+(mode==='create'?field('family',values.family)+field('child',values.child||'حمود')+zones(values.zone||'Asia/Kuwait'):field('invite',values.invite,'text','inviteCode','autocomplete="off"')):(mode!=='reset'?field('email',values.email,'email','email','autocomplete="email"'):'')+(mode!=='recover'?field('password',values.password,'password',mode==='reset'?'reset':'password',mode==='login'?'autocomplete="current-password"':'minlength="8" autocomplete="new-password"'):'')
 return `<div class="wrap bar">${logo()}${langBtn()}</div><main class="auth wrap"><section class="panel"><h1>${t(mode)}</h1>${form(mode,body,mode)}
 ${(setup?['create','accept']:['login','signup','recover']).filter(k=>k!==mode).map(k=>btn('auth:'+k,t(k),'link')).join('')}
 ${btn(setup?'logout':'demo',t(setup?'logout':'preview'),'soft')}${mode==='login'?installButton():''}</section><img src="/football.png" alt=""></main>`
}
const stamp=(at,z)=>new Date(at).toLocaleString(lang,{timeZone:z,dateStyle:'short',timeStyle:'short'})
const pane=(k,body)=>`<section class="panel"><h2>${t(k)}</h2>${body}</section>`
export const edit={type:'school',date:null,config:null,version:null,rows:null}
export function startEdit(f,date){
 edit.config=structuredClone(f.config);edit.version=f.version;edit.date=date
 for(const row of [...edit.config.school,...edit.config.holiday])if(row.id==='play'){
  row.options=gameOptions(row);row.gameSet=true
 }
 loadDay(f)
}
export function loadDay(f){
 const d=edit.date
 edit.rows=structuredClone(f.days[d]?asSchedule(f.days[d]):f.exceptions[d]||edit.config[dayType(f,d,edit.config)])
}
export const editing=()=>edit.type==='exception'?edit.rows:edit.config[edit.type]
const pair=(ar,en)=>`<label lang="ar">العربية<input name="ar" dir="rtl" required maxlength="80" value="${esc(ar)}"></label><label lang="en">English<input name="en" dir="ltr" required maxlength="80" value="${esc(en)}"></label>`
const pic=(k,reward=false)=>`<div class="icon-picker">${select('icon',k,'icon',[...(reward?[['auto',t('autoDesign')],['footballPS5','⚽ 🎮 '+t('footballPS5')]]:[]),...(reward&&isPicture(k)?[[k,t('rewardCustom')]]:[]),...(isBadge(k)?[[k,t('generated')]]:[]),...icons.map((v,i)=>[v,['🏎️','🍎','🧸','👦','🧱','🌙','🎒','⚽','🎁','📱','🎨','☀️','🎮 PS5','🍗 '+t('machboos'),'⛺','🍿','🛝','🤖','🎡','🏎️🏎️','🎨 🖌️','🧱 🧱','🥅 ⚽','🗺️ 💰',...sideTasks.map(s=>s.emoji+' '+txt(s)),lang==='ar'?'رونالدو':'Ronaldo'][i]])])}
 ${btn('ps5',art('ps5')+'PS5','ps5-shortcut',`aria-pressed="${k==='ps5'}"`)}</div>`
const tm=(name,n)=>field(name,hm(n),'time',name==='start'?'startAt':name==='end'?'endAt':name)
function gameChecks(c,selected){
 return `<div class="row game-tools">${btn('gameAll',t('gameAll'),'soft')}${btn('gameClear',t('gameClear'),'outline')}</div>
 <div class="game-checks">${gameList(c).map(g=>`<label><input type="checkbox" name="play-${esc(g.id)}" ${selected.includes(g.id)?'checked':''}>${gameArt(g.icon)}<span>${txt(g)}</span></label>`).join('')}</div>`
}
const regularPlay=c=>[...c.school,...c.holiday].find(r=>r.id==='play'&&r.options.length)
export function gameForm(f,date,rows,minute){
 const c=f.config,slot=playTarget(rows,minute),regular=regularPlay(c)
 if(!slot&&!regular)throw Error('EXPIRED')
 const stock=gameList(c)
 return form('gamePlan',`<p>${t(slot?'gameToday':'gameFuture')}</p>
 <input type="hidden" name="date" value="${date}"><input type="hidden" name="slot" value="${esc(slot?.key||'')}">
 <input type="hidden" name="version" value="${f.version}">
 ${gameChecks(c,gameOptions(slot||regular))}
 <details class="new-game"><summary>＋ ${t('gameNew')}</summary>
 <label>${t('gameName')}<input name="name" maxlength="32" dir="auto" autocomplete="off"></label>
 <p>${t('gameIcon')}</p>
 <div class="game-icons">${gameIcons.map((id,i)=>`<label><input type="radio" name="gameIcon" value="${id}" aria-label="${stock[i]?.id===id?txt(stock[i]):t('gameRobot')}" ${id==='robot'?'checked':''}>${gameArt(id)}</label>`).join('')}</div>
 <small>${t('gameSaveHint')}</small></details>
 ${!slot?'<input type="hidden" name="regular" value="1">':regular?box('regular',false,t('gameRegular')):''}`)
}
export function rowForm(i){
 const c=edit.config,r=editing()[i]||item(crypto.randomUUID(),0,30,'ball','','')
 return form('row:'+i,`<div class="fields">${pair(r.ar,r.en)}${tm('start',r.start)}${tm('end',r.end)}${pic(r.icon)}
 ${select('mode',r.mode,'mode',[['fixed',t('fixed')],['duration',t('duration')]])}
 ${field('duration',r.duration||r.end-r.start,'number','mins','min="1"')}${field('remind',r.remind,'number','remind','min="0"')}
 ${select('goal',r.goal,'task',[['',t('noneGoal')],...c.goals.map(x=>[x.id,txt(x)])])}</div>
 <details class="row-games" ${r.options.length?'open':''}><summary>${t('options')}</summary>${gameChecks(c,gameOptions(r))}</details>
 ${box('pair',r.group,t('pair'))}
 ${r.id==='ready'?box('morning',!!r.morning,t('morningSteps'))+`<p>${t('morningStars')}</p>`:''}`,'reviewChanges')
}
export function saveRow(i,d){
 const rows=editing()
 rows[i]=item(rows[i]?.id||crypto.randomUUID(),minutes(d.start),minutes(d.end),d.icon,d.ar,d.en,{duration:+d.duration,mode:d.mode,goal:d.goal,remind:+d.remind,group:d.pair?'pair':'',options:gameList(edit.config).map(g=>g.id).filter(k=>d['play-'+k]),gameSet:true})
 const saved=rows[i]
 if(saved.id==='ready')saved.morning=!!d.morning
 if(saved.id==='auto-nap'&&edit.type!=='exception'){
  edit.config.napStart=saved.start;edit.config.napEnd=saved.end
 }
 rows.sort((x,y)=>x.start-y.start)
 return saved
}
export function rowList(rows,readOnly=false){
 return rows.map((x,i)=>`<div class="line">${art(x.icon)}<b>${txt(x)}</b><bdi dir="ltr">${hm(x.start)} – ${hm(x.end)}</bdi>${readOnly?'':`<div class="row">${btn('edit:'+i,icon('edit'),'soft','aria-label="'+t('edit')+'"')}${btn('move:'+i+':-1','↑','','aria-label="'+t('up')+'"')}${btn('move:'+i+':1','↓','','aria-label="'+t('down')+'"')}${btn('drop:'+i,'×','danger','aria-label="'+t('removeRow')+'"')}</div>`}</div>`).join('')
}
const startButton=()=>btn('startNow',icon('clock',20)+t('startNow'),'primary now-launch')
function bedtimeControl(f,date,h24){
 if(!f.published)return ''
 const enabled=f.bedAlarm!==false
 return btn('flex:@bed',art('moon')+'<span>'+t('flexBed')+'</span><bdi>'+clock(dayTiming(f,date).bed,h24)+'</bdi>'+icon('edit',18),'bed-control')+
  `<div class="alarm-settings"><div class="row spaced">
  ${btn('bedAlarm',icon('clock',19)+t(enabled?'alarmOn':'alarmOff'),enabled?'soft':'outline','aria-pressed="'+enabled+'"')}
  ${btn('tryBedAlarm',icon('sound',18)+t('alarmTry'),'outline')}</div><small>${t('alarmDetail')}</small></div>`
}
export function routine(f,date=edit.date,h24=false){
 const c=edit.config
 return pane('schedule',`${bedtimeControl(f,date,h24)}${f.published?'<div class="row">'+startButton()+btn('flex',t('flex'),'soft')+'</div>':''}<p>${t('publishInfo')}</p>
 <div class="row">${['school','holiday','exception'].map(k=>btn('type:'+k,t(k),k===edit.type?'primary':'soft')).join('')}</div>
 ${edit.type==='exception'?field('date',edit.date,'date','exception')+t('specific'):`<form id="timings"><h3>${t('weekdays')}</h3><div class="row">${Array.from({length:7},(_,i)=>box('weekday'+i,c.week.includes(i),new Intl.DateTimeFormat(lang,{weekday:'long',timeZone:'UTC'}).format(new Date(2026,1,1+i,12)))).join('')}</div>
 <div class="fields">${zones(c.zone)}${select('deviceType',c.deviceType||'tablet','deviceType',['phone','tablet','desktop'].map(k=>[k,t(k)]))}${tm('bed',c.bed)}${tm('from',c.from)}${tm('to',c.to)}</div><div class="row">${box('nap',!!c.nap,t('nap'))}${tm('napStart',c.napStart??840)}${tm('napEnd',c.napEnd??870)}</div><p id="zonePreview">${t('zonePreview')} · ${hm(local(Date.now(),c.zone).minute)}</p></form>`}
 ${rowList(editing())}<div class="row spaced">${btn('add','+ '+t('add'),'soft')}${btn('reviewSchedule',t('publish'),'primary')}</div>`)
}
export function applyNap(c){
 for(const k of ['school','holiday']){
  c[k]=c[k].filter(r=>r.id!=='auto-nap')
  if(!c.nap)continue
  const lunch=c[k].find(r=>r.id==='lunch')
  if(lunch&&lunch.start<c.napStart&&lunch.end===c.napEnd)lunch.end=c.napStart
  c[k].push(item('auto-nap',c.napStart,c.napEnd,'moon','قيلولة','Nap'))
  c[k].sort((a,b)=>a.start-b.start)
 }
}
export function readTimings(){
 const el=document.querySelector('#timings')
 if(!el)return
 const d=Object.fromEntries(new FormData(el))
 Object.assign(edit.config,{zone:d.zone,deviceType:d.deviceType,nap:!!d.nap,napStart:minutes(d.napStart),napEnd:minutes(d.napEnd),week:Array.from({length:7},(_,i)=>i).filter(i=>d['weekday'+i]),bed:minutes(d.bed),from:minutes(d.from),to:minutes(d.to)})
}
export const ideas=[
 {ar:'تحدّي بلنتيات مع بابا',en:'Penalty kicks with Dad',cost:3,icon:'penalty'},
 {ar:'أختار لعبة نلعبها مع بعض',en:'Pick a family game',cost:3,icon:'toys'},
 {ar:'نسوي خيمة بالمخدات',en:'Build a pillow fort',cost:7,icon:'tent'},
 {ar:'ندور على كنز بالبيت',en:'Treasure hunt at home',cost:5,icon:'treasure'},
 {ar:'أختار فيلم العائلة',en:'Family movie night',cost:10,icon:'cinema'},
 {ar:'نطلع الحديقة ونلعب',en:'Play at the park',cost:8,icon:'sun'}
]
const ideasPanel=()=>{
 const rewards=edit.config.rewards
 if(rewards.length>=30)return ''
 const cards=ideas.map((r,i)=>rewards.some(x=>x.ar.trim()===r.ar||x.en.trim()===r.en)?'':btn('idea:'+i,art(r.icon)+`<span>${txt(r)}<small>${stars(r.cost)}</small></span>`+icon('edit'),'idea')).join('')
 return cards?`<h3>${t('ideas')}</h3><p>${t('ideaHint')}</p><div class="ideas">${cards}</div>`:''
}
const training=()=>pane('training',`<h3>${t('goals')}</h3>${edit.config.goals.map((g,i)=>`<div class="line">${star()}<b>${txt(g)}</b>${g.active?stars(1):'—'}${btn('goalEdit:'+i,icon('edit'),'soft','aria-label="'+t('edit')+'"')}</div>`).join('')}
 ${['school','holiday'].some(k=>edit.config[k].some(x=>x.morning))?`<h3>${t('morningSteps')}</h3><p>${t('morningStars')}</p>${morningSteps.map(s=>`<div class="line">${stepIcon(s)}<b>${txt(s)}</b>${star()}</div>`).join('')}`:''}
 <div class="row spaced"><h3>${t('rewardsList')}</h3>${btn('estimateReward',star()+t('starCalc'),'soft open-estimate')}</div>${edit.config.rewards.map((r,i)=>`<div class="line">${art(rewardIcon(r))}<b>${txt(r)}${r.id==='car'&&(r.ar==='سباق السيارات'||r.icon==='racers')?`<small class="car-info">${t('carGame')}</small>`:''}</b>${r.active?stars(r.cost):'—'}${btn('rewardEdit:'+i,icon('edit'),'soft','aria-label="'+t('edit')+'"')}</div>`).join('')}
 <div class="row spaced">${btn('rewardEdit:'+edit.config.rewards.length,'+ '+t('add'),'soft')}${btn('reviewSchedule',t('publish'),'primary')}</div>${ideasPanel()}${edit.config.rewards.some(r=>r.icon==='ronaldo')?`<small><a href="/image-credits.html" target="_blank" rel="noopener">${lang==='ar'?'مصدر صورة رونالدو':'Ronaldo photo credit'}</a></small>`:''}`)
export function trainForm(isGoal,i,idea){
 const saved=(isGoal?edit.config.goals:edit.config.rewards)[i]
 const x=(saved&&!isGoal?{...saved,icon:rewardIcon(saved)}:saved)||(ideas[idea]?{...ideas[idea],active:true}:null)||{ar:'',en:'',cost:2,icon:'auto',active:true}
 return form((isGoal?'goalEdit':'rewardEdit')+':'+i,(isGoal?pair(x.ar,x.en):pair(x.ar,x.en).replace('name="en" dir="ltr" required','name="en" dir="auto" placeholder="'+(lang==='ar'?'اختياري':'Optional')+'"'))+(isGoal?field('help',x.help,'text','support','maxlength="240"').replace(' required',''):estimatePanel()+field('cost',x.cost,'number','cost','min="1" max="50"')+designerPanel()+pic(x.icon,true))+box('active',x.active,t('active')))
}
const pictureButton=f=>btn('picture',player(f.profile)+`<span><bdi>${esc(f.child)}</bdi><small>${t('pickImage')}</small></span>`+icon('edit',18),'picture-button')
export function activation(s){
 return s.owner&&!s.demo&&!s.hasArt?form('enableArt',`<label>${t('artFile')}<input type="file" name="key" required></label>`,'enableArt'):''
}
function people(s){
 const f=s.data
 return `<div class="cols">${pane('member',form('member',field('name',s.me.name)+box('clock24',s.me.clock24,t('clock'))))}
 ${pane('settings',pictureButton(f)+form('settings',field('name',f.name,'text','family')+field('child',f.child))+btn('profile',t('profile'),'soft'))}
 ${s.owner&&!s.demo?pane('privateArt',s.hasArt?t('artOn'):activation(s)):''}
 ${s.owner&&s.hasArt&&!s.demo?pane('speechSection',`<p>${t('speechBudget')}</p>`+btn('speechSetting',t(f.pauseSpeech?'speechStart':'speechStop'),'soft')):''}
 ${s.demo?pane('demo',t('demoInfo')):pane('members',s.members.map(m=>`<div class="line"><b>${esc(m.name)}</b>${s.owner&&m.uid!==s.actor?btn('secure:transfer:'+m.uid,t('transfer'),'outline')+btn('secure:remove:'+m.uid,t('remove'),'danger'):''}</div>`).join('')+(s.owner?`<div class="row">${s.members.length<2?btn('secure:invite',t('invite'),'primary'):''}${s.invites.map(i=>btn('secure:revoke:'+i.id,t('revoke'),'danger')).join('')}${btn('secure:export',t('export'),'outline')}${btn('secure:delete',t('delete'),'danger')}</div>`:''))+pane('devices',s.devices.map(d=>`<div class="line"><b>${d.uid?esc(s.members.find(m=>m.uid===d.uid)?.name):esc(f.child)}</b>${stamp(d.created,f.config.zone)}${!d.uid||d.uid===s.actor&&d.id!==s.session?btn('device:'+d.id,t('device'),'danger'):''}</div>`).join(''))}</div>`
}
export function adultPage(s,page,now){
 const f=s.data,c=f.config,{current,rows,date,minute}=prepare(f,now)
 if(!edit.config||edit.version!==f.version)startEdit(f,date)
 const name=actor=>esc(s.members.find(m=>m.uid===actor)?.name||'—')
 const row=(a,b)=>`<div class="line"><b>${a}</b>${b}</div>`
 const reviews=x=>row((x.goal.emoji?stepIcon(x.goal)+' ':'')+txt(x.goal)+' · '+x.key.slice(0,10),btn('review:'+x.key+':approved',sideGoal(x)?t('voiceReview')+' · '+stars(goalPoints(x)):t('review'),'primary')+btn('review:'+x.key+':needs_help',t('assist'),'soft')+(x.state==='pending'?btn('review:'+x.key+':withdrawn',t('withdraw')):''))
 const rewardRequests=f.orders.filter(o=>o.state==='requested').map(o=>{
  const {cost}=o.reward
  return `<div class="parent-prize">
   <div class="row">${art(rewardIcon(o.reward))}<b>${txt(o.reward)}</b><span>${star()} ${stars(cost)}</span></div>
   <div class="row">${btn('order:'+o.id+':approve',t('approve'),'primary',f.balance<cost?'disabled':'')}${btn('order:'+o.id+':cancel',t('cancel'),'danger')}</div>
   <small>${f.balance>=cost?t('afterReward')+' · '+stars(f.balance-cost):t('INSUFFICIENT_STARS')}</small>
  </div>`
 }).join('')
 const requests=f.help.filter(h=>!['guest','movieRequest'].includes(h.type)&&!h.closed).map(h=>row(t(h.type)+' · '+stamp(h.at,c.zone),btn('close:'+h.id,t('close'),'blue'))).join('')+opportunities(Object.values(f.days).flat()).filter(x=>x.state==='pending').map(reviews).join('')+
 f.orders.filter(o=>o.state==='scheduled').map(o=>row(txt(o.reward)+' · '+stars(o.reward.cost)+' '+(o.date||''),btn('order:'+o.id+':deliver',t('deliver'),'primary')+btn('order:'+o.id+':delay',t('delay'),'soft')+btn('order:'+o.id+':cancel',t('cancel'),'danger'))).join('')
 const week=()=>{
  const group=Object.entries(f.days).filter(([d])=>d>=plus(date,-6)&&d<=date).flatMap(([,day])=>opportunities(day).filter(x=>x.goal))
  return weekly(f,date)+pane('lastWeek',[...new Set(group.map(x=>x.goal.id))].map(id=>{
   const g=group.filter(x=>x.goal.id===id)
   return row(txt(g[0].goal),`${t('opportunities')} ${g.length} · ${t('success')} ${g.filter(x=>x.state==='approved').length} · ${t('assisted')} ${g.filter(x=>x.assisted).length}`)
  }).join('')||t('none'))+pane('ledger',s.ledger.map(l=>row(t(l.kind)+' <bdi dir="ltr">'+l.amount+'</bdi> · '+esc(l.reason),name(l.actor)+' '+stamp(l.at,c.zone)+(l.kind!=='correction'&&!s.ledger.some(z=>z.kind==='correction'&&z.source===l.source)?btn('correction:'+l.source,t('correction'),'outline'):''))).join('')||t('none'))+pane('history',[...f.audit,...s.history].sort((a,b)=>new Date(b.at)-new Date(a.at)).map(v=>row(t(v.op||v.event),name(v.actor)+' · '+stamp(v.at,c.zone))).join('')||t('none'))
 }
 const dashboard=()=>`<div class="cols"><div>${pane('dashboard',`${pictureButton(f)}<div class="row">${star()}<strong>${stars(f.balance)}</strong><div class="star-actions">${btn('giveStars','＋ '+t('giveStars'),'soft')}${btn('deduct','− '+t('deduct'),'danger',f.balance?'':'disabled')}</div></div>
 ${f.published?modeButton(f,date)+familyLinks(date,f):''}
 ${rewardRequests?`<section class="reward-requests"><h3>${t('rewardRequests')}</h3>${rewardRequests}</section>`:''}
 ${current?currentTimeCard(current,minute,dayTiming(f,date).bed,s.me.clock24):`<p>${t('home')} · ${t(f.published?'free':'empty')}</p>`}
 ${f.published?`<div class="activity-actions">${startButton()}${minute<dayTiming(f,date).bed?btn('playNow',art('ball')+t('playNow'),'soft'):''}</div>`:''}
 <p>${t('scheduled')} · <bdi>${clock(dayTiming(f,date).from,s.me.clock24)} – ${clock(dayTiming(f,date).to,s.me.clock24)}</bdi></p>
 ${f.published&&(playTarget(rows,minute)||regularPlay(c))?btn('gamePlan',gameArt('blocks')+t('gamePlan'),'soft game-launch'):''}
 ${bedtimeControl(f,date,s.me.clock24)}${f.feeling?`<p>${emotion(f.feeling.value)}${t('feel')} · ${t(f.feeling.value)}</p>`:''}<div class="row">${f.published?btn('flex',t('flex'),'soft'):''}${btn('page:schedule',t('schedule'),'soft')}</div>`)}
 ${moviePanel(f,true)}${guestPanel(s,now,true)}${voiceTasks(s,true)}${pane('requests',requests||t('none'))}${pane('observe',Object.entries(f.days).filter(([d])=>d>=plus(date,-6)&&d<=date).flatMap(([,day])=>opportunities(day)).filter(x=>x.goal&&(x.key.slice(0,10)<date||x.start<=minute)&&!['approved','pending'].includes(x.state)).map(reviews).join('')||t('none'))}</div>
 <div>${pane('day',rows.map(x=>{
  const status=sideGoal(x)&&x.state==='approved'?t('voiceApproved'):x===current?t('home'):x.state==='open'?(x.end<=minute?t('late'):''):x.state==='done'?t('finished'):t(x.state)
  const change=x.end>minute?btn('flex:'+x.id,icon('edit',18),'soft','aria-label="'+t('edit')+' '+title(x)+'"'):''
  return `<div class="today-row ${x===current?'now':''}">${art(x.icon)}<div><b>${title(x)}</b> ${activityStars(x)} <small>${status}</small>
   <div><bdi dir="ltr"><bdi dir="ltr">${clock(x.start,s.me.clock24)}</bdi> – <bdi dir="ltr">${clock(x.end,s.me.clock24)}</bdi></bdi></div></div>${change}</div>`
 }).join('')||btn('page:schedule',t('setup'),'primary'))}
 ${familyBox(f,date,rows)}
 ${pane('note',form('note',`<textarea aria-label="${t('note')}" maxlength="1000" name="value">${esc(f.notes)}</textarea>`))}</div></div>`
 return header(page)+`<main class="wrap adult"><div class="row spaced"><h1>${esc(f.name)}</h1><div class="row family-actions">${installButton()}${btn('link',icon('user')+t(s.demo?'preview':'link'),'primary')}</div></div>
 ${!f.published?`<p class="soft pad">${t('familyIntro')}</p>`:''}${tabs([['dashboard','home'],['extrasTitle','mic'],['schedule','calendar'],['training','gift'],['people','user'],['week','check']],page)}
 <p class="muted" id="sync">${t('sync')} · ${stamp(s.now,c.zone)}</p>
 ${s.hasArt&&!s.demo?'<p class="muted" role="status" id="autoVoice"></p>':''}
 ${page==='dashboard'||page==='people'?deviceSummary(s):''}
 ${({dashboard,extrasTitle:()=>moviePanel(f,true)+guestPanel(s,now,true)+voiceTasks(s,true)+greetingPanel(s),schedule:()=>routine(f,date,s.me.clock24),training,people:()=>people(s),week})[page]()}</main>`
}
