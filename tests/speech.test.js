import test from 'node:test'
import assert from 'node:assert/strict'
import {deviceVoice,kuwaitiTap,moodSpeech,spokenText} from '../public/speech.js'
import {moods,morningSteps,defaults} from '../public/model.js'
import {narration} from '../public/narrator.js'
import {clips} from '../public/clips.js'
import {stars,t} from '../public/lang.js'
import {readFileSync} from 'node:fs'

test('Choose a local Kuwait voice ahead of Gulf and other Arabic voices',()=>{
 const voices=['en-US','ar-EG','ar-SA','ar_KW'].map(lang=>({lang,localService:true}))
 assert.equal(deviceVoice(voices,'ar').lang,'ar_KW')
 voices[3].localService=false
 assert.equal(deviceVoice(voices,'ar').lang,'ar-SA')
 assert.equal(deviceVoice(voices,'en').lang,'en-US')
 assert.equal(deviceVoice([],'ar'),undefined)
})

test('Every mood has a short spoken cue and Arabic speech skips decorative symbols',()=>{
 const prompts=moods.map(key=>moodSpeech(key,null,'ar'))
 assert.ok(prompts.every(s=>s.length>10&&s.length<90))
 assert.equal(new Set(prompts).size,9)
 assert.equal(moodSpeech('tired',k=>k,'en'),'tired. tiredIdea')
 assert.match(kuwaitiTap('feel'),/شلون/)
 assert.match(kuwaitiTap('page:rewards'),/جم/)
 assert.equal(spokenText('⭐ PS5','ar'),'بلاي ستيشن خمسة')
 assert.equal(spokenText('⭐ PS5','en'),'PS5')
})
test('Arabic actions, routine, expressions and star prices have recordings',()=>{
 const check=s=>assert.ok(narration(s).length&&narration(s).every(id=>Object.hasOwn(clips,id)),s)
 const c=defaults()
 for(const r of [...c.school,...c.holiday])check('الحين. '+r.ar+'. ')
 for(const step of morningSteps)check(step.ar+'. خَلّ ماما أو بابا يشوفونها.')
 for(const act of ['page:day','page:rewards','page:extrasTitle','feel','help','done','choices','handoff','saveProfile','voiceLogin','carInfo'])check(kuwaitiTap(act))
 for(const key of moods)assert.deepEqual(narration(moodSpeech(key,t,'ar')),[key])
 for(let n=1;n<=50;n++){
  assert.deepEqual(narration('سباق السيارات. '+stars(n)+'. '+stars(n,true)),['racers','n'+n,'left','n'+n])
  check('عِنْدَك '+stars(n))
 }
 check(t('extrasTitle')+'. '+t('voiceChildEmpty'))
})
test('Bundled MP3s have valid byte ranges and do not overlap',()=>{
 const ends=new Map(),files=new Map()
 for(const [file,start,end] of Object.values(clips)){
  if(!files.has(file))files.set(file,readFileSync('public/'+file))
  assert.equal(ends.get(file)||0,start)
  assert.ok(end>start&&end<=files.get(file).length)
  assert.equal(files.get(file)[start],255)
  ends.set(file,end)
 }
 for(const [file,end] of ends)assert.equal(end,files.get(file).length)
})
