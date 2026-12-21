import test from 'node:test'
import assert from 'node:assert/strict'
import {matchIcon,fallbackIcon,rewardIcon} from '../public/badges.js'
import {defaults,validate} from '../public/model.js'
import {art} from '../public/ui.js'

test('A PlayStation match has a device and a ball, distinct from outdoor football',()=>{
 const title='العب مباره كرة قدم بالسوني'
 for(const s of [title,'أَلْعَب مُباراة كُرة قَدَم بالسّوني','كوره بلاي ستيشن','فيفا','Play football on PS5','EA FC 26'])assert.equal(matchIcon(s),'footballPS5',s)
 const html=art(matchIcon(title))
 assert.match(html,/ps5.png/)
 assert.match(html,/football-ps5/)
 assert.equal(matchIcon('تحدّي بلنتيات مع بابا'),'penalty')
 assert.equal(matchIcon('مباراة كرة قدم بالحديقة'),'ball')
 assert.equal(matchIcon('نلعب بالسوني'),'ps5')
 assert.equal(matchIcon('سباق سيارات بالسوني'),'badge-3-1-🎮-🏎️')
 const config=defaults(),r=config.rewards[0]
 r.ar=title;r.icon='penalty'
 assert.equal(rewardIcon(r),'footballPS5')
 assert.equal(rewardIcon({...r,manualIcon:true}),'penalty')
 r.icon=matchIcon(title)
 validate(config)
})
test('Generic words do not determine the icon, specific activities do',()=>{
 assert.equal(fallbackIcon('فكرة جديدة'),'gift')
 assert.equal(matchIcon('لعبة جديدة'),'toys')
 assert.equal(matchIcon('دراجة جديدة'),'badge-1-1-🚲-⭐')
 assert.equal(matchIcon('طلعة للبحر'),'badge-3-2-🏖️-☀️')
 assert.equal(matchIcon('حديقة الحيوانات'),'badge-5-0-🦁-🐒')
 assert.equal(matchIcon('روبوت جديد'),'robot')
})

test('Ronaldo reward uses a real offline-ready photo and stays selectable at twenty stars',()=>{
 const config=defaults(),r=config.rewards[0];Object.assign(r,{id:'ronaldo',ar:'رونالدو',en:'Ronaldo',cost:20,icon:'ronaldo',active:true});validate(config);assert.equal(rewardIcon(r),'ronaldo');assert.match(art(rewardIcon(r)),/src="\/ronaldo\.jpg"/);assert.match(art(rewardIcon(r)),/reward-picture/)
})
