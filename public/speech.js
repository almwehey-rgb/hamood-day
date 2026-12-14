// Prefer a Kuwaiti voice installed on the device, then nearby Gulf voices.
export function deviceVoice(voices,locale){
 const order=locale==='ar'?['ar-kw','ar-bh','ar-qa','ar-sa','ar-ae','ar-om']:['en-us','en-gb']
 const tag=v=>v.lang.toLowerCase().replaceAll('_','-')
 const local=voices.filter(v=>v.localService&&tag(v).split('-')[0]===locale)
 for(const name of order){
  const voice=local.find(v=>tag(v)===name)
  if(voice)return voice
 }
 return local.find(v=>v.default)||local[0]
}

const feelings={
 happy:'مرتاح؟ شنو أحلى شي صار لك اليوم؟',
 sad:'مِتضايق؟ تبي حُضن؟ قول حق ماما أو بابا شنو مِضايقك.',
 tired:'تعبان؟ ارتاح شْوَيّ، واشرب ماي.',
 excited:'مِتْحَمِّس؟ قول لنا شنو اللّي حَمَّسَك!',
 angry:'مِعَصِّب؟ خُذ نَفَس، وطلِّعَه بشويش. تبي أحد يقعد يمّك؟',
 bored:'مَلّان؟ شرايك نبني بُرج، أو نرسم سيّارة؟',
 worried:'قَلْقان؟ قول حق ماما أو بابا شنو في بالك.',
 proud:'فخور بِنَفْسي! كَفُو! شنو سَوَّيت اليوم؟ خلّنا نفرح معاك.',
 sleepy:'نَعسان؟ شرايك نِقْرا قِصَّة قَبْل لا تنام؟'
}
export const moodSpeech=(key,t,locale)=>locale==='ar'?feelings[key]:t(key)+'. '+t(key+'Idea')

const phrases={
 feel:'شلونَك اليوم؟ شنو تِحِسّ؟',
 'page:day':'هَذا جدولك اليوم. اضغط على أي صورة، وأقول لك شنو تسوّي.',
 'page:rewards':'هَذي مُكافآتك. اضغط على الصورة، واسمع جم نَجمة تِحتاج.',
 'page:extrasTitle':'هَذي مَهامّك الإضافيّة. اضغط على السّمّاعة عشان تِسمع المهمّة.',
 profile:'يَلّا، اختار شَخصيّتك.',
 help:'أبي مُساعدة، لَو سَمَحْت.',
 break:'أبي أرتاح شْوَيّ.',
 done:'خَلَّصْت!',
 choices:'شْتَبي تِلْعَب؟ اختار لُعْبَة.',
 handoff:'خَلَّصْت، وسَلَّمت اليد.',
 sendTask:'خَلَّصْت المَهَمَّة. خَلّ ماما أو بابا يشوفونها.',
 closeModal:'نِرْجَع.',
 saveProfile:'نَحْفَظ اختياراتك.',
 parent:'هَذا حقّ ماما وبابا.',
 voiceLogin:'خَلّ ماما أو بابا يِدْخِلون مِن هِني.',
 carInfo:'سِباق السيّارات. نِحُطّ خَطّ بِداية وخَطّ نِهاية، ونِتسابَق بسيّاراتنا!'
}
export function kuwaitiTap(action){
 return phrases[action]||phrases[action.split(':')[0]]
}

export function spokenText(text,locale){
 const clean=text.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu,' ').replace(/\s+/g,' ').trim()
 if(locale!=='ar')return clean
 return clean.replace(/\bPS5\b/gi,'بلاي ستيشن خمسة').replaceAll('نجمتان','نَجْمَتَيْن')
  .replaceAll('أغسل ويهي','أَغْسِل وَيْهي').replaceAll('أفرّش أسناني','أَفَرِّش أَسْناني')
  .replaceAll('ألبس ملابسي','أَلْبَس مَلابْسي').replaceAll('أقول صباح الخير','أَقول صَباح الخَيْر')
}
