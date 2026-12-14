// Outputs a transaction for a disposable SQL editor session. Does not connect to a database.
import {readFileSync,readdirSync} from 'node:fs'
const migrations=readdirSync('supabase/migrations').sort().map(n=>readFileSync('supabase/migrations/'+n,'utf8')).join('\n')
const copy=migrations.replaceAll('auth.','hd_test_auth.').replaceAll('hamood_day','hd_test_store').replaceAll('public.hamood_api','hd_test_store.api').replaceAll('public.hamood_voice','hd_test_store.voice_api')
console.log(readFileSync('tests/two-parents.template.sql','utf8').replace('-- MIGRATIONS',()=>copy))
