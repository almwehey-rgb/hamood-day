import {rewardEstimate} from './pricing.js'
// The model can describe a small illustration, never supply markup or a URL.
const palettes=[['#fff4c8','#ffda82'],['#dcf8f0','#99e5dc'],['#f7e9ff','#d1c1ff'],['#edf6ff','#aaceff'],['#ffe8db','#ffbfa8'],['#e9fad8','#bef19c']]
const shape=/^badge-([0-5])-([0-2])-(\p{Extended_Pictographic}\uFE0F?)-(\p{Extended_Pictographic}\uFE0F?)$/u
export const isBadge=k=>typeof k==='string'&&k.length<22&&shape.test(k)
export function badgeArt(k){
 const [,palette,layout,main,extra]=k.match(shape)
 const [a,b]=palettes[palette],right=layout==='1'?21:79
 return `<svg class="tile generated-badge" viewBox="0 0 100 100" aria-hidden="true">
 <circle cx="50" cy="52" r="43" fill="${b}"/><circle cx="50" cy="49" r="42" fill="${a}"/>
 <path d="m15 19 3 6 6 3-6 2-3 7-3-7-6-2 6-3Z" fill="${b}"/>
 <g text-anchor="middle" font-family="Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif">
 <text x="50" y="70" font-size="58">${main}</text>
 <circle cx="${right}" cy="${layout==='2'?22:77}" r="18" fill="white"/>
 <text x="${right}" y="${layout==='2'?31:86}" font-size="26">${extra}</text></g></svg>`
}
export const normal=label=>String(label||'').toLowerCase().normalize('NFKD')
 .replace(/[\p{M}ـ]/gu,'').replaceAll('ة','ه').replaceAll('ى','ي')
 .replace(/([ا-ي])\1{2,}/g,'$1').replace(/مباراه|مباره/g,'مباراه').replace(/كوره/g,'كره')
 .replace(/سو+ن[يى]+/g,'سوني').replace(/بلا?[يې]\s*ست[يى]?[شج]ن/g,'بلايستيشن')
 .replace(/[^\p{L}\p{N}⚽🎮]+/gu,' ').trim()
export function matchIcon(label){
 const name=normal(label)
 const sony=/سوني|بلاي\s*ستي?شن|بلي\s*ستي?شن|play\s*station|\bps\s*[45٤٥]?\b/.test(name)
 const fifa=/فيفا|اي\s*اف\s*سي|\bfifa\b|\bea\s*fc\b|\befootball\b|\bfc\s*\d{2}\b/.test(name)
 const football=/⚽|بلنت|كوره? القدم|كره\s*(?:ال)?قدم|(?:^| )(?:[وبل]{0,2}(?:ال)?)?كو?ره(?= |$)|football|soccer/.test(name)
 const racing=/سيار|سباق|\brace\b|\bracing\b|\bcars?\b/.test(name)
 const basket=/كره (?:ال)?سله|باسكت|basketball/.test(name)
 // Match the activity and its medium together before looking for individual nouns.
 if(basket)return sony?'badge-3-1-🎮-🏀':'badge-4-1-🏀-⭐'
 if(fifa||sony&&(football||/مباراه|ماتش|دوري|بلنت/.test(name)))return 'footballPS5'
 if(sony&&racing)return 'badge-3-1-🎮-🏎️'
 if(sony)return 'ps5'
 if(/بلنت|ضربات جزاء|penalt/.test(name))return 'penalty'
 if(football||/مباراه|ماتش|طوبه/.test(name))return 'ball'
 const pairs=[
  [/بلاي ستيشن|جيمز|قيمز|اكس بوكس|نينتندو|xbox/,'badge-3-1-🎮-⭐'],
  [/عصير|سموذي|juice|smoothie/,'badge-1-2-🧃-🍊'],
  [/برجر|برغر|مطعم|هامبرجر|burger/,'badge-0-2-🍔-🍟'],[/كيك|كيكه|cake/,'badge-4-2-🍰-✨'],
  [/كاكاو|جوكلت|شوكولاته|chocolate/,'badge-2-0-🍫-⭐'],
  [/ترامبولين|نطاط|العاب مائيه|اكوا بارك/,'slide'],[/بقي|كارتن|كارتين|karting/,'racers'],
  [/حديقه (?:ال)?حيوان|zoo\b/,'badge-5-0-🦁-🐒'],
  [/كنز|خريط|مونكي|منكي|treasure|monkey/,'treasure'],[/سينما|فيلم|movie|film/,'cinema'],[/خيم|مخد|tent|fort/,'tent'],
  [/مدين.*العاب|ملاهي|amusement/,'wheel'],[/روبوت|robot/,'robot'],
  [/سيار|سباق|\brace\b|racing|\bcars?\b/,'racers'],[/مكعب|ليغو|ليقو|ليجو|lego|blocks/,'bricks'],[/تلوين|رسم|لوحه|الوان|\bart\b|paint/,'paintkit'],
  [/كتاب|قصه|قصص|book|story/,'badge-0-2-📚-✨'],
  [/سباح|مسبح|swim/,'badge-3-0-🏊-💧'],[/بحر|شاط|beach/,'badge-3-2-🏖️-☀️'],
  [/حديق|زحليقه|ممشي|بارك(?= |$)|playground|\bpark\b/,'slide'],
  [/دراج|سيكل|قاري|سياكل|bike/,'badge-1-1-🚲-⭐'],[/حيوان|zoo/,'badge-5-0-🦁-🐒'],
  [/قطه|قطو|cat\b/,'badge-4-0-🐱-🐾'],[/بيتزا|pizza/,'badge-0-2-🍕-✨'],
  [/ايس\s*كري?م|ايسكرم|برد بنكه|بوظه|ice\s*cream/,'badge-2-0-🍦-🍒'],[/بالون|balloon/,'badge-3-2-🎈-✨'],
  [/لعبه جديده|العاب جديده|toy\b/,'toys']
 ]
 return pairs.find(([pattern])=>pattern.test(name))?.[1]
}
export const fallbackIcon=label=>matchIcon(label)||'gift'
export function rewardIcon(r){
 if(!r)return 'gift'
 const name=normal(r.ar||r.en)
 if(/مونكي|منكي|monkey/.test(name)||!r.manualIcon&&/كنز|treasure/.test(name))return 'treasure'
 if(!isPicture(r.icon)&&!r.manualIcon&&matchIcon(r.ar||r.en)==='footballPS5')return 'footballPS5'
 return r.icon
}

export const isPicture=k=>typeof k==='string'&&/^pic-[a-f0-9]{32}$/.test(k)
const symbols={footballPS5:['🎮','⚽'],ps5:['🎮','✨'],ball:['⚽','🏆'],penalty:['⚽','🥅'],treasure:['🗺️','💰'],bricks:['🧱','⭐'],blocks:['🧱','✨'],racers:['🏎️','🏁'],car:['🏎️','🏆'],tent:['⛺','🌙'],cinema:['🍿','🎬'],slide:['🛝','☀️'],wheel:['🎡','🎟️'],paintkit:['🎨','🖌️'],art:['🎨','✨'],robot:['🤖','⚙️'],toys:['🧸','🎲']}
export function rewardChoices(title,memory=[],round=0,settings){
 const key=normal(title)||title.trim()
 const prior=memory.find(item=>item.key===key)
 const base=matchIcon(title)||'gift'
 const [main,extra]=symbols[base]||(isBadge(base)?base.split('-').slice(3):['🎁','✨'])
 const badges=Array.from({length:6},(_,i)=>{
  const n=(round*3+i)%6
  const flip=n%2&&['footballPS5','penalty','treasure','cinema'].includes(base)
  return ['badge',n,(n+1)%3,flip?extra:main,flip?main:extra].join('-')
 })
 const options=[...new Set([...(round?[]:[prior?.icon,base]),...badges].filter(Boolean))].slice(0,3)
 const estimate=rewardEstimate(title,key,base,prior,settings)
 return {options,...estimate,prior,matched:base!=='gift'}
}
export function rememberRewards(previous=[],next,old){
 const seen=new Set(),memory=[]
 for(const r of [...next,...old,...previous]){
  const key=r.ar?normal(r.ar)||r.ar.trim():r.key
  if(seen.has(key))continue
  seen.add(key)
  memory.push({key,icon:r.ar?rewardIcon(r):r.icon,cost:r.cost})
 }
 return memory.slice(0,60)
}
