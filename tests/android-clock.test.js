import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {androidAlarmInfo,androidPanel} from '../public/companion.js'

const zone='Asia/Kuwait',date='2026-12-14'
const regular={published:true,config:{zone,bed:1170}}
const shifted={...regular,flex:{date,bed:1260}}
const at=hm=>Date.parse(date+'T'+hm+':00+03:00')
const alarm=(f,hm)=>androidAlarmInfo(f,at(hm),zone)
test('Clock receives only the bedtime and recurrence, with a one-off for a changed evening',()=>{
 assert.equal(alarm(regular,'16:00').url,'intent://set?hour=19&minute=30&daily=1#Intent;scheme=hamoodclock;package=app.vercel.hamood_day.clock;end')
 assert.match(alarm(shifted,'20:15').url,/hour=21&minute=0&daily=0#/)
 assert.equal(alarm(shifted,'21:01').tomorrow,true)
 assert.equal(alarm(shifted,'21:01').url,alarm(regular,'16:00').url)
 assert.equal(alarm({...regular,flex:{date:'2026-12-13',bed:1110}},'18:00').bed,1170)
})
test('avoid accidentally setting a second bedtime tonight or using the wrong zone',()=>{
 const early={...regular,flex:{date,bed:1080}}
 assert.equal(alarm(early,'18:30').url,'')
 assert.equal(alarm(early,'19:30').warning,'clockWait')
 assert.ok(alarm(early,'19:31').url)
 assert.equal(androidAlarmInfo(regular,at('16:00'),'UTC').warning,'clockZone')
 assert.equal(androidAlarmInfo(regular,at('16:00'),'UTC').url,'')
})
test('Android launcher only shown inside the linked child device panel',()=>{
 const s={role:'child',data:regular}
 const view=(state,ua='Android')=>androidPanel(state,at('15:00'),ua,zone)
 assert.match(view(s),/href="intent:.*hour=19&amp;minute=30&amp;daily=1/)
 assert.match(view(s),/href="\/hamood-clock.apk" download/)
 assert.equal(view({...s,demo:true}),'')
 assert.equal(view({...s,role:'adult'}),'')
 assert.equal(view(s,'iPhone'),'')
 assert.equal(view({...s,data:{...regular,published:false}}),'')
})
test('native companion requests only Clock access, outside the PWA cache',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 const manifest=read('android-clock/AndroidManifest.xml')
 assert.deepEqual([...manifest.matchAll(/uses-permission android:name="([^"]+)"/g)].map(m=>m[1]),['com.android.alarm.permission.SET_ALARM'])
 assert.match(manifest,/android:scheme="hamoodclock" android:host="set"/)
 assert.doesNotMatch(read('public/sw.js'),/hamood-clock\.apk/)
 assert.match(read('android-clock/MainActivity.java'),/AlarmClock.EXTRA_SKIP_UI,false/)
})
