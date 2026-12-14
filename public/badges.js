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
export function fallbackIcon(label){
 const name=label.toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'').replaceAll('ة','ه')
 const pairs=[
  [/كنز|خريط|treasure/,'treasure'],[/سينما|فيلم|movie|film/,'cinema'],[/خيم|مخد|tent|fort/,'tent'],
  [/مدين.*العاب|ملاهي|amusement/,'wheel'],[/بلنت|كوره|كره|قدم|football|soccer/,'penalty'],
  [/جديده|روبوت|robot/,'robot'],[/حديق|زحليقه|طلعه|playground|park/,'slide'],
  [/سيار|سباق|race|cars/,'racers'],[/مكعب|ليغو|ليقو|lego|blocks/,'bricks'],[/تلوين|رسم|لوحه|الوان|art|paint/,'paintkit'],
  [/سوني|بلايستيشن|ps5/,'ps5'],[/كتاب|قصه|قصص|book|story/,'badge-0-2-📚-✨'],
  [/سباح|مسبح|swim/,'badge-3-0-🏊-💧'],[/بحر|شاط|beach/,'badge-3-2-🏖️-☀️'],
  [/دراج|سيكل|bike/,'badge-1-1-🚲-⭐'],[/حيوان|zoo/,'badge-5-0-🦁-🐒'],
  [/قطه|قطو|cat\b/,'badge-4-0-🐱-🐾'],[/بيتزا|pizza/,'badge-0-2-🍕-✨'],
  [/ايس كريم|ice cream/,'badge-2-0-🍦-🍒'],[/بالون|balloon/,'badge-3-2-🎈-✨'],
  [/لعب|game|toy/,'toys']
 ]
 return pairs.find(([pattern])=>pattern.test(name))?.[1]||'gift'
}
