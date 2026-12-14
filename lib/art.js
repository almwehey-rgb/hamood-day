import {createDecipheriv,createCipheriv,hkdfSync,randomBytes} from 'node:crypto'
import {readFileSync} from 'node:fs'

// Use separate keys for each stored picture and bind it to its family.
function derive(master,iv,usage){
 return hkdfSync('sha256',Buffer.from(master,'hex'),iv,'hamood-'+usage,32)
}
export function sealPicture(bytes,master,id,usage){
 const iv=randomBytes(12)
 const cipher=createCipheriv('aes-256-gcm',derive(master,iv,usage),iv)
 cipher.setAAD(Buffer.from(id))
 const payload=Buffer.concat([cipher.update(bytes),cipher.final()])
 return {id,box:Buffer.concat([iv,cipher.getAuthTag(),payload]).toString('hex')}
}
export function openPicture({id,box},master,usage){
 const buf=Buffer.from(box,'hex'),iv=buf.subarray(0,12)
 const cipher=createDecipheriv('aes-256-gcm',derive(master,iv,usage),iv)
 cipher.setAAD(Buffer.from(id))
 cipher.setAuthTag(buf.subarray(12,28))
 return Buffer.concat([cipher.update(buf.subarray(28)),cipher.final()])
}

// AES-GCM envelopes. Only the encrypted files ship with the function.
// The family key is supplied by the owner once, outside the source tree.
export function decryptArt(name,key){
 if(!['kick','faces','feelings'].includes(name)||!key||!/^[0-9a-f]{64}$/.test(key))throw Error('FORBIDDEN')
 const blob=readFileSync(new URL('../sealed/'+name+'.bin',import.meta.url))
 const cipher=createDecipheriv('aes-256-gcm',Buffer.from(key,'hex'),blob.subarray(0,12))
 cipher.setAuthTag(blob.subarray(12,28))
 return Buffer.concat([cipher.update(blob.subarray(28)),cipher.final()])
}
