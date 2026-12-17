import {dayType} from './asa.js'

// Exactly the same predicate is used by the parent preview and the shortcut.
// A PS5 slot can still have the original screen ID. Free play is not screen time.
export function phoneDecision(f,date,minute,now){
 const phone=f.iphone
 const temporary=phone?.until>now
 const scheduled=phone?.mode==='schedule'
 const rows=f.periods
  ?f.periods.actual??f.periods[dayType(f,date)]
  :f.days[date]??f.exceptions[date]??f.config[dayType(f,date)]
 const windows=f.published?(rows||[]).filter(x=>x.screen===true||x.id==='screen'||x.icon==='screen'):[]
 const inWindow=windows.some(x=>x.start<=minute&&minute<x.end)
 return {allowed:!!phone&&(temporary||scheduled&&inWindow),temporary,scheduled,windows}
}
