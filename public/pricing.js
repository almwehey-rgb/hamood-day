// Family-calibrated estimates. No external service or ledger operations.
const digits=s=>String(s??'').replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632))
 .replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace(/[٫,،]/g,'.')
export function quantity(text,whole=false){
 const value=digits(text).trim()
 if(!value)return null
 if(!(whole?/^\d+$/:/^(?:\d+(?:\.\d{0,3})?|\.\d{1,3})$/).test(value))return NaN
 return Number(value)
}
export function durationOf(text){
 const name=digits(text).toLowerCase().replace(/[\u064b-\u065f]/g,'')
 const amount=name.match(/(\d+(?:\.\d+)?)\s*(دق(?:يقة|يقه|ايق|ائق)?|د(?=\s|$)|min(?:ute)?s?|ساع(?:ة|ه|ات)|hours?|hrs?)/)
 if(amount)return Math.ceil(+amount[1]*(/^(?:س|h)/.test(amount[2])?60:1))
 if(/ربع ساع/.test(name))return 15
 if(/نصف? ساع|half an hour/.test(name))return 30
 if(/ساعتين/.test(name))return 120
 if(/ساع[هة] ونص/.test(name))return 90
 if(/ساع[هة](?!\s*يد)|\ban hour\b/.test(name))return 60
 return 0
}
export function priceOf(text){
 const name=digits(text).toLowerCase()
 const amount=name.match(/(\d+(?:\.\d+)?|\.\d+)\s*(دينار|دنانير|د\.?\s*ك(?:\.|$|\s)|kwd\b|kd\b|فلس|فلوس|fils\b)/)
 if(amount)return +amount[1]/(/^(?:ف|f)/.test(amount[2])?1000:1)
 const prefix=name.match(/\b(?:kwd|kd)\s*(\d+(?:\.\d+)?|\.\d+)/)
 if(prefix)return +prefix[1]
 if(/دينارين/.test(name))return /دينارين ونص/.test(name)?2.5:2
 if(/نصف? دينار/.test(name))return 0.5
 if(/ربع دينار/.test(name))return 0.25
 if(/دينار ونص/.test(name))return 1.5
 return /(?:^|\s)ب?دينار(?=\s|$)/.test(name)?1:0
}
const tiers={simple:3,treat:6,outing:18,gift:40,big:50}
const anchor={paintkit:2,penalty:3,bricks:3,ball:3,footballPS5:3,ps5:3,racers:4,treasure:5,tent:7,cinema:10,slide:8,wheel:50,robot:40,toys:3}
function typical(key,icon){
 if(/مدينه\s*(?:ال)?العاب|ملاهي|شاليه|سفر|theme park|amusement park/.test(key))return 50
 if(/لعبه جديده|العاب جديده|اشتري|هديه كبيره|شراء|new toy|buy a|سكوتر|دراجه جديده/.test(key))return 40
 if(/طلعه (?:ال)?العاب|مركز (?:ال)?العاب|صاله العاب|بولينج|ترامبولين|arcade|bowling/.test(key))return 18
 if(/ايس\s*كري?م|بوظه|ice\s*cream/.test(key))return /طلعه|نطلع|محل|outing|go out/.test(key)?12:6
 if(/عصير|سموذي|حليب منكه|كاكاو|شوكولاته|juice|smoothie|milkshake|chocolate/.test(key))return 6
 if(/طلعه سينما|نروح السينما|movie theater|cinema trip/.test(key))return 18
 if(/بيتزا|وجبه|برجر|برغر|pizza|burger/.test(key))return 12
 if(/مطعم|مسبح|سباح|بحر|حيوان|zoo|beach|restaurant|swim/.test(key))return 15
 if(/قصه|قصص|كتاب|book|story/.test(key))return 2
 if(Object.hasOwn(anchor,icon))return anchor[icon]
 if(/طلعه|نروح|نطلع|outing/.test(key))return 12
 return null
}
export function rewardEstimate(title,key,icon,prior,{kind='auto',kd=null,minutes=null}={}){
 const details=kind!=='auto'||kd!==null||minutes!==null
 if(prior&&!details)return {cost:prior.cost,reason:'priceSaved'}
 const amount=kd??priceOf(title),duration=minutes??durationOf(title)
 const typed=Object.hasOwn(tiers,kind)
 const base=typed?tiers[kind]:typical(key,icon)
 const money=Math.ceil(amount*4),time=Math.ceil(duration/15)
 // A stated price is stronger evidence than a guessed category.
 const starting=typed?base:money?0:base??(time?0:3)
 const raw=Math.max(1,money,time,starting)
 const reason=raw>50?'priceLimit':time===raw?'priceTime':money===raw?'priceMoney':typed?'priceType':base?'priceName':'priceUnknown'
 return {cost:Math.min(50,raw),reason}
}
export function taskEstimate(title,key,{kind='auto',minutes=null}={}){
 const duration=minutes??durationOf(title)
 const byName=/غرف|تنظيف|انظف|اغسل السياره|clean|tidy room/.test(key)?3:
  /رتب|ترتيب|ساعد|مساعد|سفره|طاول|صحون|help|tidy|dishes/.test(key)?2:1
 const effort=['1','2','3','4','5'].includes(kind)?+kind:byName
 const time=duration>=30?5:duration>=20?4:duration>=10?3:duration>=5?2:1
 return {cost:Math.max(effort,time),reason:time>effort?'priceTaskTime':kind==='auto'?'priceTaskName':'priceTaskEffort'}
}
