// Supabase Realtime protocol v1. Broadcast is an untrusted wake-up hint only.
// Never display payloads or apply a change without an authenticated server read.
export function childSignal(onChange){
 let current,ws,heartbeat,retry,deadline,joined=false,delay=1000
 function stop(){
  clearTimeout(retry);clearTimeout(deadline);clearInterval(heartbeat)
  joined=false
  const old=ws
  ws=null
  if(old)old.close()
 }
 function reconnect(){
  stop()
  if(!current)return
  retry=setTimeout(connect,delay)
  delay=Math.min(30000,delay*2)
 }
 function connect(){
  const {key,channel}=current,topic='realtime:'+channel
  let socket,seq=1,waiting
  try{
   socket=new WebSocket('wss://unsxzbrpqvppecjnirqx.supabase.co/realtime/v1/websocket?apikey='+encodeURIComponent(key)+'&vsn=1.0.0')
  }catch{return reconnect()}
  ws=socket
  deadline=setTimeout(reconnect,9000)
  const send=message=>{
   if(ws!==socket)return
   if(socket.readyState!==1)return reconnect()
   try{socket.send(JSON.stringify(message))}catch{reconnect()}
  }
  socket.onopen=()=>send({topic,event:'phx_join',ref:'1',join_ref:'1',
   payload:{config:{broadcast:{self:false,ack:false},presence:{enabled:false},postgres_changes:[],private:false}}})
  socket.onerror=socket.onclose=()=>{if(ws===socket)reconnect()}
  socket.onmessage=e=>{
   if(ws!==socket||typeof e.data!=='string'||e.data.length>4096)return
   let m
   try{m=JSON.parse(e.data)}catch{return}
   if(m?.topic==='phoenix'&&m.event==='phx_reply'&&m.ref===waiting){waiting=null;return}
   if(m?.topic!==topic)return
   if(m.event==='phx_error'||m.event==='phx_close')return reconnect()
   if(m.event==='phx_reply'&&m.ref==='1'&&!joined){
    if(m.payload?.status!=='ok')return reconnect()
    clearTimeout(deadline)
    joined=true;delay=1000
    heartbeat=setInterval(()=>{
     if(waiting)return reconnect()
     waiting=String(++seq)
     send({topic:'phoenix',event:'heartbeat',payload:{},ref:waiting})
    },22000)
    onChange(true) // Catch any commits between the initial read and this join.
   }else if(joined&&m.event==='broadcast'&&m.payload?.event==='sync')onChange(false)
  }
 }
 return {
  update(next){
   if(next?.channel===current?.channel&&next?.key===current?.key)return
   stop();current=next;delay=1000
   if(current)connect()
  },
  ready:()=>joined
 }
}
