import assert from 'node:assert/strict'
import test from 'node:test'
import {childSignal} from '../public/live.js'

test('child channel only wakes a read, ignores other sessions and closes when hidden',()=>{
 const original=globalThis.WebSocket,sockets=[],reads=[]
 globalThis.WebSocket=class{
  constructor(){sockets.push(this);this.readyState=1}
  send(raw){this.sent=JSON.parse(raw)}
  close(){this.readyState=3}
  receive(event,payload,topic=this.sent.topic){this.onmessage({data:JSON.stringify({event,topic,payload,ref:'1'})})}
 }
 const live=childSignal((...args)=>reads.push(args))
 try{
  const config={key:'sb_publishable_test',channel:'hd-a'}
  live.update(config)
  live.update({...config})
  assert.equal(sockets.length,1)
  const a=sockets[0]
  a.onopen()
  assert.equal(a.sent.topic,'realtime:hd-a')
  assert.equal(a.sent.event,'phx_join')
  a.receive('broadcast',{event:'sync'})
  assert.equal(reads.length,0)
  a.receive('phx_reply',{status:'ok'})
  assert.equal(live.ready(),true)
  a.receive('broadcast',{event:'sync'},'realtime:hd-b')
  a.receive('broadcast',{event:'other'})
  a.onmessage({data:'{'})
  a.receive('broadcast',{event:'sync',payload:{balance:10000}})
  assert.deepEqual(reads,[[true],[false]])
  live.update({...config,channel:'hd-b'})
  assert.equal(a.readyState,3)
  assert.equal(live.ready(),false)
  a.receive('broadcast',{event:'sync'})
  assert.equal(reads.length,2)
  live.update(null)
  assert.equal(sockets[1].readyState,3)
 }finally{live.update(null);globalThis.WebSocket=original}
})
