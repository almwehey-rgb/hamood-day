import test from 'node:test'
import assert from 'node:assert/strict'
import {normal,rewardChoices,isBadge} from '../public/badges.js'
import {durationOf,priceOf,quantity,taskEstimate} from '../public/pricing.js'
import {weeklyCapacity} from '../public/estimator.js'
import {defaults} from '../public/model.js'

const estimate=(name,settings)=>rewardChoices(name,[],0,settings)
test('suggestions match the family reward ladder',()=>{
 const prices={
  "لوحة بالألوان": 2,
  "تحدّي المكعبات": 3,
  "تحدّي بلنتيات مع بابا": 3,
  "سباق سيارات مع بابا": 4,
  "ندور على كنز بالبيت": 5,
  "طلب عصيري المفضل": 6,
  "نسوي خيمة بالمخدات": 7,
  "ليلة سينما بالبيت": 10,
  "طلعة آيس كريم": 12,
  "طلعة ألعاب": 18,
  "لعبة جديدة": 40,
  "مدينة ألعاب": 50
}
 for(const [name,cost] of Object.entries(prices))assert.equal(estimate(name).cost,cost,name)
 assert.ok(isBadge(estimate('عصير برتقال').options[0]))
 assert.equal(estimate('مفاجأة').reason,'priceUnknown')
 assert.equal(estimate('مفاجأة',{kind:'outing'}).cost,18)
})

test('Kuwaiti prices accept Arabic and Latin digits and fils',()=>{
 assert.equal(quantity('٢٫٥٠٠'),2.5)
 assert.equal(quantity('۱,۲۵۰'),1.25)
 assert.equal(quantity('  '),null)
 for(const value of ['-3','12.3333','1e2','د.ك'])assert.ok(Number.isNaN(quantity(value)))
 assert.ok(Number.isNaN(quantity('1.5',true)))
 assert.equal(priceOf('٢ د.ك'),2)
 assert.equal(priceOf('نص دينار'),0.5)
 assert.equal(priceOf('بدينارين ونص'),2.5)
 assert.equal(priceOf('KD .750'),0.75)
 assert.equal(estimate('عصير ٧٥٠ فلس').cost,3)
 assert.equal(estimate('0.500 دينار').cost,2)
})

test('estimates round up, use the highest applicable amount and respect the cap',()=>{
 assert.equal(durationOf('نص ساعه'),30)
 assert.equal(durationOf('٣٠ د'),30)
 assert.equal(durationOf('ساعة يد'),0)
 assert.equal(durationOf('1.5 hours'),90)
 assert.equal(estimate('عصير',{kd:2.5,minutes:180}).cost,12)
 assert.equal(estimate('عصير',{kd:2.501,minutes:45}).cost,11)
 assert.equal(estimate('لعبة جديدة',{kd:1}).cost,4)
 assert.equal(estimate('وقت',{minutes:16}).cost,2)
 assert.equal(estimate('هدية',{kd:30}).cost,50)
 assert.equal(estimate('هدية',{kd:30}).reason,'priceLimit')
})

test('remember a chosen price until the parent provides more details',()=>{
 const memory=[{key:normal('عصير'),cost:9,icon:'gift'}]
 assert.equal(rewardChoices('عَصير',memory).cost,9)
 assert.equal(rewardChoices('عصير',memory,0,{kd:2}).cost,8)
 assert.equal(memory[0].cost,9)
})

test('task estimates use label, effort and minutes within one to five stars',()=>{
 const task=(s,settings)=>taskEstimate(s,normal(s),settings).cost
 assert.equal(task('سلم على الرياجيل'),1)
 assert.equal(task('ساعد ماما'),2)
 assert.equal(task('رتب غرفتك'),3)
 assert.equal(task('ساعد ماما',{kind:'4'}),4)
 assert.deepEqual([1,5,10,20,30,100].map(minutes=>task('',{minutes})),[1,2,3,4,5,5])
})

test('saving time only counts scheduled goals and morning steps',()=>{
 const config=defaults()
 assert.equal(weeklyCapacity(config),14)
 config.school[0].morning=true
 assert.equal(weeklyCapacity(config),34)
 config.holiday[0].morning=true
 assert.equal(weeklyCapacity(config),42)
 config.goals.forEach(g=>{g.active=false})
 assert.equal(weeklyCapacity(config),28)
})
