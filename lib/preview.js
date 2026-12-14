// A local illustration proof. No login, credentials, network requests or backend.
import {demo} from '../public/demo.js'
import {childPage,emotion,portrait} from '../public/ui.js'
import {readFileSync,writeFileSync} from 'node:fs'
const state=demo()
state.demo=false
state.hasArt=true
const page=childPage(state,'home',state.now)
const css=readFileSync('public/style.css','utf8')
function paths(text){
 return text.replaceAll('/api/day?image=kick','kick.png').replaceAll('/api/day?image=faces','faces.png').replaceAll('/api/day?image=feelings','feelings.png').replaceAll("url('/","url('../public/").replaceAll('src="/logo.svg"','src="../public/logo.svg"')
}
writeFileSync('private/preview.html',`<!doctype html>
<html lang="ar" dir="rtl" class="personal"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src 'self' file:; img-src 'self' file:">
<title>معاينة خاصة | يوم حمود</title><style>${paths(css)}
button{pointer-events:none}.proof{margin:24px auto;text-align:center}.proof .tile,.proof .expression{display:inline-block;width:min(20%,145px);margin:6px}.personal .proof .tile{background-image:url('faces.png')}.proof p{color:var(--muted)}</style>
<body><div inert>${paths(page)}</div>
<section class="panel wrap proof"><p>معاينة خاصة للرسوم على هذا الجهاز</p>
${[0,1,2,3].map(portrait).join('')}<br>${[0,1,2].map(emotion).join('')}</section></body></html>`)
