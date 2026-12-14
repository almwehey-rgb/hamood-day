import {createDecipheriv} from 'node:crypto'
import {readFileSync} from 'node:fs'

// AES-GCM envelopes. Only the encrypted files ship with the function.
// The family key is supplied by the owner once, outside the source tree.
export function decryptArt(name,key){
 if(!['kick','faces','feelings'].includes(name)||!key||!/^[0-9a-f]{64}$/.test(key))throw Error('FORBIDDEN')
 const blob=readFileSync(new URL('../sealed/'+name+'.bin',import.meta.url))
 const cipher=createDecipheriv('aes-256-gcm',Buffer.from(key,'hex'),blob.subarray(0,12))
 cipher.setAuthTag(blob.subarray(12,28))
 return Buffer.concat([cipher.update(blob.subarray(28)),cipher.final()])
}
