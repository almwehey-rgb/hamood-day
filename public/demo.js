import {family,item,prepare,apply} from './model.js'
export function demo(){
 const f=family('أسرتي','حمود')
 f.published=true
 f.config.rewards[0].cost=5;f.profile.ready=true
 f.balance=3
 const base=Date.parse('2026-12-14T12:40:00Z')
 f.exceptions['2026-12-14']=[
 ...f.config.school.slice(0,3),
 item('warmup',870,915,'blocks','أبني بالمكعبات','Build with blocks'),
 item('football',915,960,'ball','وقت الكورة','Football time',{goal:'play'}),
 ...f.config.school.slice(5)]
 f.config.goals[0]={id:'play',ar:'العب بالكرة وسجّل هدف!',en:'Kick the ball and score a goal!',active:true,help:''}
 for(const k of ['school','holiday'])f.config[k].find(x=>x.id==='tidy').goal='play'
 prepare(f,base).rows.slice(0,4).forEach(x=>x.state='done')
 return {data:f,role:'child',demo:true,session:'demo',owner:true,actor:'demo',me:{name:'بابا',locale:'ar'},members:[],devices:[],invites:[],ledger:[],history:[],now:base}
}
export function runDemo(s,a,now,id){
 const j=apply(s.data,a,s.role,'demo',now,id)
 if(j)s.ledger.unshift({...j,kind:j.type})
}
