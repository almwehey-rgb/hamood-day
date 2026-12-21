import {stories,bedtimeRow} from './stories.js'
import {familyStories} from './story-library.js'
import {adventures} from './salem.js'
import {referenceBooks} from './reference-stories.js'

export const shelf=[...familyStories,...stories]
const covers=[
 [/سلاحف|سلحفاة/,'🐢'],[/موز|قرد/,'🐵'],[/سفين|شراع/,'⛵'],[/قطار/,'🚂'],
 [/مكتب|كتب/,'📚'],[/جزير|بحر/,'🏝️'],[/سباق/,'🏁'],[/مخبز|خبز/,'🥐'],
 [/فقاع/,'🫧'],[/غيوم|سحاب/,'☁️'],[/نجوم|نجم/,'🌟'],[/منار/,'🔦'],
 [/قطو|قطّة/,'🐈'],[/حديق/,'🌳'],[/بطريق/,'🐧'],[/مظل/,'☂️'],[/بريد/,'💌'],
 [/جوارب/,'🧦'],[/مسرح/,'🎭'],[/ثعلب/,'🦊'],[/مخد/,'🛏️'],[/مطر/,'🌧️']
]
export function storyCover([icon,title]){
 return icon==='🌙'?covers.find(([pattern])=>pattern.test(title))?.[1]||icon:icon
}
export function bedtimeBooks(f){
 const saved=f.bedtimeBooks??f.aiBooks??[]
 return [...saved,...referenceBooks,...adventures,...shelf.map((story,i)=>({id:'classic-'+i,story}))]
}
export function tonight(f,date){
 const row=f.days[date]?.find(r=>bedtimeRow(r)&&r.storyId)
 return row&&bedtimeBooks(f).find(b=>b.id===row.storyId)
}

