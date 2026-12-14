import {randomBytes,createCipheriv} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {decryptArt} from './art.js'
import assert from 'node:assert/strict'

const key=randomBytes(32)
mkdirSync('sealed',{recursive:true})
const inputs=['kick','faces','feelings'].map(n=>[n,readFileSync('private/'+(n==='feelings'?'feelings-9':n)+'.png')])
writeFileSync('private/hamood-family.key',key.toString('hex'),{flag:'wx',mode:0o600})
for(const [n,image] of inputs){
 const iv=randomBytes(12)
 const encrypt=createCipheriv('aes-256-gcm',key,iv)
 const payload=Buffer.concat([encrypt.update(image),encrypt.final()])
 writeFileSync('sealed/'+n+'.bin',Buffer.concat([iv,encrypt.getAuthTag(),payload]),{flag:'wx'})
 assert.ok(decryptArt(n,key.toString('hex')).equals(image))
 assert.throws(()=>decryptArt(n,randomBytes(32).toString('hex')))
}
console.log('Verified authenticated encryption of all three family assets.')
