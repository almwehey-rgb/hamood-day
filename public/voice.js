// Record locally. Only the explicit send action uploads the mono samples.
const rate=16000
let recording,playerUrl,pcm,clock,generation=0
function release(r){
 if(!r)return
 if(r.recorder.state!=='inactive')r.recorder.stop()
 r.stream.getTracks().forEach(t=>t.stop())
}
export function clearVoice(){
 generation++
 clearInterval(clock)
 release(recording)
 recording=pcm=null
 if(playerUrl)URL.revokeObjectURL(playerUrl)
 playerUrl=null
}
export function wav(samples){
 const head=new DataView(new ArrayBuffer(44))
 const text=(n,s)=>Array.from(s).forEach((ch,i)=>head.setUint8(n+i,ch.charCodeAt(0)))
 const u32=(n,x)=>head.setUint32(n,x,true),u16=(n,x)=>head.setUint16(n,x,true)
 text(0,'RIFF');u32(4,36+samples.byteLength);text(8,'WAVEfmt ');u32(16,16)
 u16(20,1);u16(22,1);u32(24,rate);u32(28,2*rate);u16(32,2);u16(34,16)
 text(36,'data');u32(40,samples.byteLength)
 return new Blob([head,samples],{type:'audio/wav'})
}
function preview(player,bytes){
 if(playerUrl)URL.revokeObjectURL(playerUrl)
 playerUrl=URL.createObjectURL(wav(bytes));player.src=playerUrl;player.hidden=false
}
export function playVoice(player,base64){
 if(!player?.isConnected)return
 preview(player,Uint8Array.from(atob(base64),c=>c.charCodeAt(0)))
 player.play().catch(()=>{})
}
export function samples(){
 if(!pcm)throw Error('VOICE')
 let raw=''
 for(let i=0;i<pcm.length;i+=8192)raw+=String.fromCharCode(...pcm.subarray(i,i+8192))
 return btoa(raw)
}
export async function record(form,t,flash){
 if(recording){release(recording);return}
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder||!window.OfflineAudioContext)throw Error('NO_MIC')
 clearVoice()
 const turn=generation,button=form.querySelector('[data-do="record"]'),audio=form.querySelector('audio'),send=form.querySelector('[type=submit]')
 audio.pause();audio.hidden=true;send.disabled=true;button.disabled=true
 let stream
 const reset=()=>{button.disabled=false;button.textContent=t('record')}
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true})
  if(turn!==generation||!form.isConnected){stream.getTracks().forEach(t=>t.stop());return}
  const recorder=new MediaRecorder(stream),chunks=[]
  recording={recorder,stream}
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
  recorder.onstop=async()=>{
   stream.getTracks().forEach(t=>t.stop())
   if(turn!==generation)return
   recording=null;clearInterval(clock);button.disabled=true
   try{
    const ctx=new OfflineAudioContext(1,1,rate)
    const decoded=await ctx.decodeAudioData(await new Blob(chunks).arrayBuffer())
    if(turn!==generation)return
    const input=decoded.getChannelData(0).subarray(0,20*rate)
    if(input.length<rate/4)throw Error('VOICE')
    const data=new Int16Array(input.length)
    for(let i=0;i<input.length;i++)data[i]=Math.round(32767*Math.max(-1,Math.min(1,input[i])))
    pcm=new Uint8Array(data.buffer)
    preview(audio,pcm)
    send.disabled=false;button.disabled=false;button.textContent=t('reRecord')
   }catch{if(turn===generation){reset();flash(t('VOICE'))}}
  }
  recorder.start()
  const started=performance.now()
  const tick=()=>{
   const seconds=Math.floor((performance.now()-started)/1000)
   button.textContent=t('stopRecord')+' · '+seconds+' / 20'
   if(seconds>=20)release(recording)
  }
  button.disabled=false;tick();clock=setInterval(tick,200)
 }catch{
  stream?.getTracks().forEach(t=>t.stop())
  if(turn===generation){recording=null;reset();throw Error('NO_MIC')}
 }
}
