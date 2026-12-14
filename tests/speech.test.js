import test from 'node:test'
import assert from 'node:assert/strict'
import {deviceVoice,kuwaitiTap,moodSpeech,spokenText} from '../public/speech.js'
import {moods} from '../public/model.js'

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
