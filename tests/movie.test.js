import test from 'node:test'
import assert from 'node:assert/strict'
import {movieId,moviePanel} from '../public/movie.js'
import {apply,childView} from '../public/model.js'
import {demo} from '../public/demo.js'
const id='9a_2B-dx3Yq'
test('YouTube URLs resolve to a single ID with tracking, timestamps and playlist discarded',()=>{
 for(const url of ['https://www.youtube.com/watch?v='+id+'&list=P1','youtu.be/'+id+'?si=ref','https://m.youtube.com/shorts/'+id,'https://www.youtube-nocookie.com/embed/'+id])assert.equal(movieId(url),id)
 for(const url of ['https://example.com/?v='+id,'javascript:alert(1)','https://www.youtube.com@not.youtube.com/watch?v='+id,'https://youtube.com/playlist?list='+id,'https://youtu.be/'+id+'/more','https://youtube.com/watch?v=bad'])assert.equal(movieId(url),null)
})
test('Only parents edit the one video. Replacing or removing it does not restore used plays',()=>{
 const {data:f,now}=demo()
 const set=(key,revision,role='adult')=>apply(f,{op:'movieSet',revision,id:key,name:'<b>clip</b>'},role,'p',now,crypto.randomUUID())
 assert.throws(()=>set(id,0,'child'),/FORBIDDEN/)
 assert.throws(()=>set('bad',0),/INVALID/)
 set(id,0)
 assert.equal(f.movie.views,0)
 const revision=f.movie.revision
 assert.throws(()=>set(null,0),/STALE_VERSION/)
 assert.match(moviePanel(f,true),/&lt;b&gt;clip/)
 f.movieHistory={[id]:2}
 set(null,1)
 assert.equal(childView(f,now).movie,undefined)
 set('12345678901',2)
 assert.equal(f.movie.views,0)
 set(id,3)
 const view=childView(f,now)
 assert.equal(view.movie.views,2)
 assert.notEqual(view.movie.revision,revision)
 assert.equal(view.movieHistory,undefined)
})
