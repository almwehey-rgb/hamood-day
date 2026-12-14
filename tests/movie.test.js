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

test('Paid replay requires a matching adult decision and neither asking nor approval spends stars',()=>{
 const {data:f,now}=demo()
 f.balance=3
 const act=(action,role='adult',rid=crypto.randomUUID())=>apply(f,action,role,'actor',now,rid)
 act({op:'movieSet',revision:0,id,name:'Clip'})
 const revision=f.movie.revision
 const ask={op:'movieRequest',revision}
 assert.throws(()=>act(ask,'child'),/EXPIRED/)
 f.movie.views=1
 f.movieHistory={[id]:1}
 const child=()=>childView(f,now)
 assert.match(moviePanel(child()),/data-do="movieAsk"/)
 f.balance=1
 assert.throws(()=>act(ask,'child'),/INSUFFICIENT_STARS/)
 f.balance=3
 const before=structuredClone(f)
 act({...ask,replayApproved:true},'child','req')
 assert.deepEqual({...f,help:before.help},before)
 assert.equal(child().movie.requestState,'pending')
 assert.doesNotMatch(moviePanel(child()),/movieOpen|movieApprove|movieAsk/)
 assert.match(moviePanel(f,true),/movieApprove:req:pending/)
 assert.throws(()=>act(ask,'child'),/PENDING/)
 const approval={op:'movieDecision',request:'req',value:'approve',state:'pending'}
 assert.throws(()=>act(approval,'child'),/FORBIDDEN/)
 assert.throws(()=>act({...approval,request:'old'}),/ALREADY_REVIEWED/)
 act({...approval,value:'decline'})
 assert.equal(child().movie.requestState,'declined')
 assert.doesNotMatch(moviePanel(child()),/movieOpen/)
 assert.throws(()=>act(approval),/ALREADY_REVIEWED/)
 assert.equal(act({...approval,state:'declined'}),null)
 assert.equal(child().movie.replayApproved,true)
 assert.match(moviePanel(child()),/movieOpen/)
 assert.equal(f.balance,3)
 assert.throws(()=>act(approval),/ALREADY_REVIEWED/)
 act({op:'movieSet',revision:1,id:null})
 act({op:'movieSet',revision:2,id,name:'Same clip'})
 assert.equal(f.movie.views,1)
 assert.equal(f.movie.replayApproved,undefined)
 assert.throws(()=>act(ask,'child'),/EXPIRED/)
 assert.match(moviePanel(child()),/movieAsk/)
})
