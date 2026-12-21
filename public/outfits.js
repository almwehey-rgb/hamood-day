// Prices and ownership are checked on the server. Outfits never take a delivery slot.
export const wardrobe=[
 ['pitch','shirt','فنيلة الملعب','Match jersey',3,'#16765d','#f6ce46'],
 ['orbit','shirt','بدلة فضاء','Space suit',5,'#4979ce','#f0f9ff'],
 ['hero','shirt','لبس البطل','Hero suit',6,'#34397c','#ff5746'],
 ['cap','hat','كاب الكورة','Ball cap',2,'#1e76c6','#bde1ff'],
 ['crown','hat','تاج الملك','Royal crown',5,'#f3b331','#ffed8b'],
 ['pilot','hat','قبعة الطيّار','Pilot hat',4,'#35455f','#fac354'],
 ['star','pin','وسام النجمة','Star badge',2,'#ffb217','#ffef94'],
 ['rocket','pin','صاروخ','Rocket patch',3,'#eb5049','#ffdf4d'],
 ['ball','pin','كورة','Football patch',2,'#263547','#fff']
].map(([name,slot,ar,en,cost,base,trim])=>({id:'kit-'+name,icon:'kit-'+name,slot,ar,en,cost,base,trim}))
export const outfit=id=>wardrobe.find(x=>x.id===id)
export const owns=(f,id)=>!!outfit(id)&&!!f.closet?.includes(id)
export const dressed=(p,id)=>({...p,outfit:{...p.outfit,[outfit(id).slot]:id}})
const shapes={
 'kit-cap':'<path fill="currentColor" d="M10 42Q10 5 47 5Q80 5 85 42Z"/><path fill="var(--trim)" d="M44 6Q68 16 64 42H54Q57 15 44 6"/><path fill="#114782" d="M9 38Q72 30 98 45Q83 56 47 44H9Z"/><circle cx="48" cy="5" r="4" fill="#174785"/>',
 'kit-pilot':'<path fill="currentColor" d="M12 37L1 15Q50 -6 99 15L88 37Z"/><path fill="var(--trim)" d="M11 29H89V35H11ZM27 15L44 17L50 10L56 17L73 15L50 26Z"/><path fill="#172438" d="M10 36H90Q50 59 10 36"/>',
 'kit-crown':'<path fill="currentColor" stroke="#bb710f" stroke-width="2" d="M13 47L3 9L30 25L50 3L70 25L97 9L87 47Z"/><path fill="var(--trim)" d="M14 38H86V44H14ZM10 18L20 32L16 33Z"/><path fill="#e54f3d" d="M50 13L59 23L50 33L41 23Z"/><g fill="#ffdc59"><circle cx="5" cy="9" r="4"/><circle cx="95" cy="9" r="4"/><circle cx="50" cy="4" r="4"/></g>',
 'kit-star':'<path fill="currentColor" stroke="#a35b14" stroke-width="4" d="M50 3L65 33L98 38L74 61L79 96L50 80L21 96L26 61L2 38L35 33Z"/><path fill="var(--trim)" d="M50 13L51 53L13 41L39 39Z"/>',
 'kit-ball':'<circle cx="50" cy="50" r="46" fill="white" stroke="#233447" stroke-width="5"/><path fill="currentColor" d="M50 27L72 43L63 67H37L28 43ZM30 9L50 18L70 9ZM4 45L17 66L11 75ZM96 45L83 66L89 75ZM34 92L50 82L66 92Z"/>',
 'kit-rocket':'<g transform="rotate(32 50 50)"><path fill="currentColor" d="M50 1Q70 19 68 49L83 75L60 68H40L17 75L32 49Q30 19 50 1"/><circle cx="50" cy="37" r="11" fill="#bce6ff" stroke="white" stroke-width="5"/><path fill="var(--trim)" d="M39 71H61L50 98Z"/></g>'
}
export function patch(id,number=''){
 const item=outfit(id)
 if(!item)return ''
 const shirt=item.slot==='shirt'
 const detail=id==='kit-orbit'?'<rect x="29" y="40" width="42" height="26" rx="6" fill="white"/><path stroke="#334657" stroke-width="6" d="M35 49H65M35 58H48"/><circle cx="60" cy="58" r="4" fill="#f74f46"/>':
 id==='kit-hero'?'<path fill="#ffd957" d="M58 22L32 56H49L42 78L69 42H53Z"/>':
 '<path stroke="var(--trim)" stroke-width="4" d="M25 30V84M75 30V84"/><text x="50" y="64" text-anchor="middle" font-size="30" font-weight="bold" fill="white">'+([7,9,10].includes(number)?number:10)+'</text>'
 const body='<path fill="currentColor" stroke="#102b4140" stroke-width="2" d="M33 6Q50 18 67 6L85 14L99 39L81 49L76 40V92Q50 99 24 92V40L19 49L1 39L15 14Z"/><path stroke="var(--trim)" fill="none" stroke-width="6" d="M33 7Q50 32 67 7M5 33L22 42M95 33L78 42M24 86H76"/>'+detail
 return `<svg aria-hidden="true" class="patch ${item.slot}" viewBox="0 0 100 ${item.slot==='hat'?52:100}" style="color:${item.base};--trim:${item.trim}">${shirt?body:shapes[id]}</svg>`
}
