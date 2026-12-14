import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {validate,defaults} from '../public/model.js'
import {applyNap} from '../public/adult.js'
import {demo} from '../public/demo.js'
import {childPage} from '../public/ui.js'
import {language} from '../public/lang.js'

test('Browser entry module parses and reaches DOM initialization', async()=>{
 await assert.rejects(import('../public/app.js'),/document is not defined/)
})
test('All offline shell files are present',()=>{
 const files=readFileSync('public/sw.js','utf8').split('const files=')[1].split('\n')[0]
 for(const url of JSON.parse(files.replaceAll("'",'"'))) assert.ok(existsSync('public'+url),url)
})
test('Both directions and the child screens render without an invalid label',()=>{
 global.document={documentElement:{}}
 try{
 const s=demo()
 for(const l of ['ar','en']){
  language(l)
  assert.equal(document.documentElement.dir,l==='ar'?'rtl':'ltr')
  for(const page of ['home','day','rewards']){
   const html=childPage(s,page,s.now)
   assert.doesNotMatch(html,/undefined|Check the fields|راجع الحقول/)
  }
 }
 }finally{language('ar');delete global.document}
})
test('Optional nap appears in both schedules without duplicating a slot',()=>{
 const c=defaults();Object.assign(c,{nap:true,napStart:840,napEnd:870})
 applyNap(c);applyNap(c);validate(c)
 for(const k of ['school','holiday'])assert.equal(c[k].filter(r=>r.id==='auto-nap').length,1)
})
