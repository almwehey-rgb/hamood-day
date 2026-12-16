// Each entry is one fixed quadrant (left to right, then down). A single
// reading visits six scenes, but all alternatives have their own panel.
export const sheets=[
 ['cover','start','left.after','right.after'],
 ['own.after','left.challenge','right.challenge','own.challenge'],
 ['left.resultA','left.resultB','right.resultA','right.resultB'],
 ['own.resultA','own.resultB','left.last','right.last'],
 ['own.last','left.endA','right.endA','own.endA'],
 ['left.endB','right.endB','own.endB','endpaper']
]
export function sceneKey(step,path){
 const route={a:'left',b:'right',own:'own'}[path[0]]
 if(step===1)return 'start'
 return route+'.'+[null,null,'after','challenge',path[1]==='a'?'resultA':'resultB','last',path[2]==='a'?'endA':'endB'][step]
}
export const bookId=id=>typeof id==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)
export function panelURL(id,sheet){
 return '/api/day?image=story&id='+id+'&sheet='+sheet
}
export function panelMarkup(id,art,key){
 const sheet=sheets.findIndex(row=>row.includes(key))
 if(!bookId(id)||sheet<0||!art?.[sheet])return ''
 const quadrant=sheets[sheet].indexOf(key)
 return '<span class="book-panel q'+quadrant+'" aria-hidden="true"><img alt="" decoding="async" src="'+panelURL(id,sheet)+'"></span>'
}
export const missingSheets=art=>sheets.map((_,i)=>i).filter(i=>!art?.[i])
