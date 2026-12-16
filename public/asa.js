// Published by American Summit Academy for 2026–27. Dates use the family's
// local calendar. The tentative Eid dates are displayed but never auto-applied.
export const calendarSource='https://www.asa.edu.kw/school-calendar'
export const schoolBreaks=[
 ['2026-08-27','2026-08-27','المولد النبوي','Mawlid'],
 ['2026-10-25','2026-10-26','عطلة الخريف','Fall break'],
 ['2026-11-05','2026-11-05','لقاء أولياء الأمور، عطلة للطلبة','No classes for students'],
 ['2026-12-20','2026-12-31','عطلة الشتاء','Winter break'],
 ['2027-01-07','2027-01-07','الإسراء والمعراج','Isra and Miraj'],
 ['2027-02-25','2027-02-26','الأعياد الوطنية','National holidays'],
 ['2027-02-28','2027-03-11','عطلة الفطر والربيع','Eid and spring break'],
 ['2027-05-16','2027-05-20','عيد الأضحى، موعد مبدئي','Eid al-Adha, tentative',true]
].map(([start,end,ar,en,tentative=false])=>({start,end,ar,en,tentative}))
export const earlyWinter={tentative:false,start:'2026-12-16',end:'2026-12-19',ar:'بداية عطلتكم المبكرة',en:'Early family break'}
export const inRange=(date,range)=>date>=range.start&&date<=range.end
export const schoolBreak=(date,early=false)=>early&&inRange(date,earlyWinter)?earlyWinter:schoolBreaks.find(r=>inRange(date,r))
export function dayType(f,date,c=f.config){
 const holiday=f.calendarMode==='manual'||f.calendarMode==='asa'&&schoolBreak(date,f.earlyWinter)?.tentative===false
 return holiday||!c.week.includes(new Date(date).getUTCDay())?'holiday':'school'
}
