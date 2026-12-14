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
const normal=label=>String(label||'').toLowerCase().normalize('NFKD')
 .replace(/[\p{M}ـ]/gu,'').replaceAll('ة','ه').replaceAll('ى','ي')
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
 if(fifa||sony&&football)return 'footballPS5'
 if(sony&&racing)return 'badge-3-1-🎮-🏎️'
 if(sony)return 'ps5'
 if(/بلنت|ضربات جزاء|penalt/.test(name))return 'penalty'
 if(football)return 'ball'
 const pairs=[
  [/حديقه (?:ال)?حيوان|zoo\b/,'badge-5-0-🦁-🐒'],
  [/كنز|خريط|treasure/,'treasure'],[/سينما|فيلم|movie|film/,'cinema'],[/خيم|مخد|tent|fort/,'tent'],
  [/مدين.*العاب|ملاهي|amusement/,'wheel'],[/روبوت|robot/,'robot'],
  [/سيار|سباق|\brace\b|racing|\bcars?\b/,'racers'],[/مكعب|ليغو|ليقو|ليجو|lego|blocks/,'bricks'],[/تلوين|رسم|لوحه|الوان|\bart\b|paint/,'paintkit'],
  [/كتاب|قصه|قصص|book|story/,'badge-0-2-📚-✨'],
  [/سباح|مسبح|swim/,'badge-3-0-🏊-💧'],[/بحر|شاط|beach/,'badge-3-2-🏖️-☀️'],
  [/حديق|زحليقه|playground|\bpark\b/,'slide'],
  [/دراج|سيكل|bike/,'badge-1-1-🚲-⭐'],[/حيوان|zoo/,'badge-5-0-🦁-🐒'],
  [/قطه|قطو|cat\b/,'badge-4-0-🐱-🐾'],[/بيتزا|pizza/,'badge-0-2-🍕-✨'],
  [/ايس\s*كريم|ايسكريم|بوظه|ice\s*cream/,'badge-2-0-🍦-🍒'],[/بالون|balloon/,'badge-3-2-🎈-✨'],
  [/لعبه جديده|العاب جديده|toy\b/,'toys']
 ]
 return pairs.find(([pattern])=>pattern.test(name))?.[1]
}
export const fallbackIcon=label=>matchIcon(label)||'gift'
export function rewardIcon(r){
 if(!r)return 'gift'
 if(!r.manualIcon&&matchIcon(r.ar||r.en)==='footballPS5')return 'footballPS5'
 return r.icon
}
