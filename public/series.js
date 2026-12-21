import {panelMarkup,sceneKey} from './story-art.js'
// The book contains all routes. Only the current scene is mounted.
// A child's own idea lives only in this open reader.
export const lessonOptions=[
 ['بدون قيمة محددة · للمتعة','No specific lesson · just for fun','general'],
 ['انتظار الدور','Taking turns','social'],
 ['تهدئة الاندفاع','Thinking before acting','feelings'],
 ['اللعب النظيف','Fair play','social'],
 ['احترام كلمة «بس»','Respecting boundaries','social'],
 ['الاعتذار بعد المزح','Apologizing after a joke','social'],
 ['التعاون','Teamwork','social'],
 ['الصدق','Honesty','social'],
 ['الاستئذان','Asking permission','social'],
 ['الصبر','Patience','feelings'],
 ['المشاركة','Sharing','social'],
 ['اللطف','Kindness','social'],
 ['الشجاعة','Courage','feelings'],
 ['الثقة بالنفس','Self-confidence','feelings'],
 ['تقبّل الخسارة','Accepting a loss','feelings'],
 ['التعامل مع الغضب','Handling anger','feelings'],
 ['التعبير عن المشاعر','Expressing feelings','feelings'],
 ['التعامل مع الخوف','Handling fear','feelings'],
 ['عدم الاستسلام','Perseverance','feelings'],
 ['تقبّل الخطأ والتعلم منه','Learning from mistakes','feelings'],
 ['تقبّل الاختلاف','Respecting differences','social'],
 ['حل الخلاف بالكلام','Talking through conflict','social'],
 ['حفظ الوعد','Keeping promises','social'],
 ['مساعدة الآخرين','Helping others','social'],
 ['الدفاع عن النفس بالكلام','Speaking up for yourself','social'],
 ['احترام الأهل والكبار','Respecting family and elders','social'],
 ['التعاطف','Empathy','social'],
 ['تكوين الصداقات','Making friends','social'],
 ['تحمّل المسؤولية','Responsibility','life'],
 ['الاعتماد على النفس','Independence','life'],
 ['الترتيب والنظافة','Tidying and cleanliness','life'],
 ['العناية بالأغراض','Looking after belongings','life'],
 ['الالتزام بالوقت','Managing time','life'],
 ['طلب المساعدة','Asking for help','life'],
 ['سلامة الجسم والخصوصية','Body safety and privacy','life'],
 ['السلامة أثناء اللعب','Playing safely','life'],
 ['التفكير وحل المشكلات','Problem-solving','learn'],
 ['الفضول والاكتشاف','Curiosity and discovery','learn'],
 ['الإبداع والخيال','Creativity and imagination','learn'],
 ['التعلم والمثابرة','Learning and persistence','learn'],
 ['الشكر والامتنان','Gratitude','social'],
 ['الرفق بالحيوان','Kindness to animals','world'],
 ['المحافظة على البيئة','Caring for the environment','world'],
 ['عدم هدر الماء والطعام','Avoiding waste','world'],
 ['الادخار والاختيار','Saving and making choices','life'],
 ['الاعتدال في الشاشة واللعب','Balancing screen time and play','life'],
 ['تقبّل التغيير','Adapting to change','feelings'],
 ['اختيار قيمة مناسبة تلقائيًا','Choose a suitable lesson','general']
]
export const lessons=lessonOptions.map(([ar])=>ar)
export const lessonGroups=[
 ['general','بدون تحديد','No preference'],
 ['social','الأخلاق والعلاقات','Character and relationships'],
 ['feelings','المشاعر والشخصية','Emotions and confidence'],
 ['life','المهارات اليومية والسلامة','Everyday skills and safety'],
 ['learn','التفكير والتعلّم','Thinking and learning'],
 ['world','الحيوان والبيئة','Animals and the environment']
]
export const genres=[
 {id:'surprise',ar:'🎲 مفاجأة وتنوّع',en:'🎲 Surprise me',seeds:[]},
 {id:'adventure',ar:'🧭 مغامرات واستكشاف',en:'🧭 Adventure and discovery',seeds:['خريطة كنز مرسومة على ورقة منسية','رحلة في ممرات قلعة من الكرتون','اكتشاف زاوية سرية في حديقة العائلة']},
 {id:'comedy',ar:'😂 كوميديا ومواقف مضحكة',en:'😂 Comedy and silly situations',seeds:['عرض دمى بملابس غير متطابقة','قبعة تنتهي في المكان الغلط','مسابقة لأغرب صوت من أشياء البيت']},
 {id:'mystery',ar:'🔎 ألغاز وتحقيقات خفيفة',en:'🔎 Gentle mysteries',seeds:['اختفاء جرس اللعبة قبل بدايتها','آثار طبشور توصل إلى هدية','لغز صوت غريب من صندوق الألعاب']},
 {id:'football',ar:'⚽ كورة ورياضة',en:'⚽ Football and sports',seeds:['مباراة بمرمى صغير ورياح قوية','فريق يلعب بدون حارس ثابت','تصميم تحدّي مهارات يناسب كل الربع']},
 {id:'games',ar:'🎮 ألعاب وعوالم رقمية خيالية',en:'🎮 Games and imaginary digital worlds',seeds:['لعبة بناء خيالية تحتاج جسرًا من المكعبات','مرحلة تعاونية في عالم مكعبات ملونة','مسابقة ابتكار شخصية لعبة من الورق']},
 {id:'fantasy',ar:'✨ خيال وسحر لطيف',en:'✨ Gentle fantasy and magic',seeds:['فرشاة ترسم أبوابًا خيالية بقواعد واضحة','مفتاح صغير يفتح مكتبة تتكلم','غيمة تخبّي أشكالًا في السماء']},
 {id:'space',ar:'🚀 الفضاء والكواكب',en:'🚀 Space and planets',seeds:['مركبة كرتونية في مغامرة فضائية خيالية','اكتشاف إشارات ضوئية على كوكب وديع','محطة فضائية خيالية تنقصها قطعة بناء']},
 {id:'animals',ar:'🐢 حيوانات وطبيعة',en:'🐢 Animals and nature',seeds:['عصفور يختار مكانًا هادئًا في الحديقة','مراقبة مجموعة نمل تحمل أوراقًا','رحلة لرؤية الفراشات مع الأهل']},
 {id:'science',ar:'🧪 علوم واختراعات',en:'🧪 Science and inventions',seeds:['ابتكار جسر ورقي يحمل لعبة صغيرة','تجربة ظل على جدار الحوش بإشراف الأهل','بناء آلة بسيطة تدفع كرة ورقية']},
 {id:'family',ar:'🏠 البيت والعائلة',en:'🏠 Home and family',seeds:['مفاجأة بسيطة لجدّو من أشياء البيت','يوم مطر وخطة جديدة للعب','تجهيز مسرح صغير للضيوف']},
 {id:'school',ar:'🎒 المدرسة والأصدقاء',en:'🎒 School and friends',seeds:['يوم مشاركة لعبة بالصف','مفاجأة للرفيج الجديد في الفسحة','تجهيز ركن قراءة صغير مع المعلمة']},
 {id:'kuwait',ar:'🇰🇼 فريج الكويت والتراث',en:'🇰🇼 Kuwaiti neighbourhood and heritage',seeds:['رحلة مع يدو لمشاهدة سفن قديمة','سوق قديم وفيه ألوان وذكريات','لعبة حوش مستوحاة من حكايات الجد']},
 {id:'travel',ar:'🌍 السفر والرحلات',en:'🌍 Travel and outings',seeds:['رحلة عائلية بالقطار ودفتر رسم صغير','البحث عن مجسّم مميز في متحف الأطفال','زيارة شاطئ هادئ لبناء أشكال من الرمل']},
 {id:'art',ar:'🎨 الرسم والموسيقى والأشغال',en:'🎨 Art, music and crafts',seeds:['لوحة مشتركة فيها لون غير متوقع','فرقة إيقاع من أدوات آمنة في البيت','مدينة صغيرة من علب الكرتون']},
 {id:'bedtime',ar:'🌙 حكايات هادئة قبل النوم',en:'🌙 Gentle bedtime tales',seeds:['رحلة خيالية على قارب ورقي تحت النجوم','ترتيب ركن هادئ لقراءة كتاب مفضل','صندوق صغير يجمع ذكريات يوم جميل']},
 {id:'everyday',ar:'🛝 مواقف الحياة اليومية',en:'🛝 Everyday life',seeds:['خطّة جديدة لما ينقطع اللعب في الحوش','تجهيز حقيبة لزيارة الحديقة','محاولة العثور على القطعة الأخيرة من البازل']}
]
export const seriesId='hamood-friends-v1'
export const linearSeriesId='hamood-linear-v1'
export function sceneAt(book,step,path,idea=''){
 const route=book[{a:'left',b:'right',own:'own'}[path[0]]]
 const own=!book.c&&path[0]==='own'&&idea
 switch(step){
  case 1:return {text:book.start,ask:book.ask,buttons:[book.a,book.b,...(book.c?[book.c]:[])]}
  case 2:return {text:route.after,idea:own}
  case 3:return {text:route.challenge,ask:route.ask,buttons:[route.a,route.b]}
  case 4:return {text:path[1]==='a'?route.resultA:route.resultB}
  case 5:return {text:route.last,ask:route.lastAsk??book.lastAsk,buttons:[route.lastA??book.lastA,route.lastB??book.lastB]}
  case 6:return {text:path[2]==='a'?route.endA:route.endB,ask:route.question,idea:own}
 }
}
export function mountSeries(host,book,finish,id,art){
 let step=1,idea='',path=[]
 const el=(tag,text,cls='')=>{
  const node=document.createElement(tag)
  if(text)node.textContent=text
  node.className=cls
  return node
 }
 const button=(label,action,cls='soft')=>{
  const b=el('button',label,cls)
  b.type='button'
  b.onclick=action
  return b
 }
 function forward(choice){
  if(choice)path[(step-1)/2]=choice
  step++
  draw()
 }
 function draw(){
  const scene=sceneAt(book,step,path,idea)
  const bar=el('div','','series-progress')
  bar.append(el('strong','حمّود وربعه'),el('bdi',step+' / 6'))
  host.replaceChildren(bar,el('h3',book.title))
  const frame=el('div','','scene-frame')
  host.append(frame)
  host.refreshArt=()=>{
   const key=sceneKey(step,path)
   const html=panelMarkup(id,art,key)
   if(html&&!frame.firstChild){
    frame.innerHTML=html
    frame.querySelector('img').onerror=()=>frame.replaceChildren()
   }
  }
  host.refreshArt()
  if(scene.idea)host.append(el('div','فكرة حمّود «'+scene.idea+'»','series-idea'))
  host.append(el('div',scene.text,'passage'))
  if(scene.ask)host.append(el('strong',scene.ask,'series-ask'))
  if(scene.buttons){
   const box=el('div','','series-choices')
   scene.buttons.forEach((label,i)=>box.append(button(label,()=>forward(['a','b','own'][i]),'primary')))
   host.append(box)
  }
  if(step===1&&!book.c){
   const details=el('details')
   const input=el('input')
   input.maxLength=100
   input.autocomplete='off'
   input.dir='auto'
   input.placeholder='اكتبوا شنو اقترح حمّود'
   input.setAttribute('aria-label','اقتراح حمّود')
   input.value=idea
   const go=button('نجرب فكرتي',()=>{idea=input.value.trim();if(idea)forward('own')},'primary')
   input.oninput=()=>{go.disabled=!input.value.trim()}
   input.oninput()
   input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();go.click()}}
   details.append(el('summary','💡 عندي فكرة ثانية'),input,el('small','تظل فكرتك على هالجهاز بس، بهالقراءة.'),go)
   host.append(details)
  }
  const nav=el('div','','series-nav')
  if(step>1)nav.append(button('السابق',()=>{step--;path.length=Math.floor(step/2);draw()}))
  if(step===6){
   nav.append(button('نلعب مرّة ثانية',()=>{step=1;idea='';path=[];draw()}),finish)
  }else if(!scene.buttons)nav.append(button('نكمّل',()=>forward(),'primary'))
  host.append(nav)
  host.closest('dialog').scrollTop=0
 }
 draw()
}

