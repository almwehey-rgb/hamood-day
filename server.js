import http from 'node:http'
import {readFile} from 'node:fs/promises'
import handler from './api/day.js'
import iphone from './api/iphone.js'
const types={apk:'application/vnd.android.package-archive',js:'text/javascript',html:'text/html',css:'text/css',png:'image/png',ttf:'font/ttf',svg:'image/svg+xml',bin:'application/octet-stream',webmanifest:'application/manifest+json'}
http.createServer(async(req,res)=>{
 try{
 const path=new URL(req.url,'http://localhost').pathname
 if(path==='/api/iphone')return await iphone(req,res)
 if(path==='/api/day'){
  let body=''
  req.setEncoding('utf8')
  for await(const chunk of req){body+=chunk;if(body.length>860000)throw Error()}
  req.body=JSON.parse(body||'{}')
  return await handler(req,res)
 }
 const name=path==='/'?'index.html':path.slice(1)
 if(!/^[\w.-]+$/.test(name)||!types[name.split('.').pop()])throw Error()
 const data=await readFile('public/'+name)
 res.setHeader('Content-Type',types[name.split('.').pop()]);res.end(data)
 }catch{res.writeHead(404);res.end()}
}).listen(process.env.PORT||3000,'127.0.0.1',()=>console.log('Hamood Day ready'))
