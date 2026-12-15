const paths={
 install:'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
 mic:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M9 22h6',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.3',
 home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M8 14h2m4 0h2m-8 3h2',
 gift:'M3 8h18v5H3zM5 13v8h14v-8M12 8v13M12 8C-1 8 8-5 12 8c4-13 13 0 0 0Z',
 sound:'M11 4 6 9H3v6h3l5 5zM15 8q4 4 0 8m3-11q7 7 0 14',
 mute:'M11 4 6 9H3v6h3l5 5zM16 10l5 5m0-5-5 5',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
 lock:'M7 10V8a5 5 0 0 1 10 0v2M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2M12 15v2',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 check:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M7.5 12l3 3 6-6',
 hand:'M7 13V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-7a1.5 1.5 0 0 1 3 0v8-5a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-12 5l-5-7q0-3 3-2l2 2Z',
 pause:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M10 9v6m4-6v6',
 heart:'M12 21 3 12C-1 5 7 1 12 7c5-6 13-2 9 5Z',
 switchGame:'M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4',
 arrow:'M14 6l-6 6 6 6',next:'m12 6-6 6 6 6m6-12-6 6 6 6',
 close:'M6 6l12 12M6 18 18 6',edit:'m5 15 12-12 4 4L9 19l-6 2Zm9-9 4 4',
 play:'M6 3v18l14-9Z',user:'M4 21q0-7 8-7t8 7M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0'
}
export const icon=(k,size=23)=>`<svg class="ico ${k}" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
export const star=(filled=true)=>`<svg aria-hidden="true" viewBox="0 0 40 40" class="star ${filled?'lit':''}"><path d="M18 4Q20 0 22 4L27 13 37 15Q40 16 38 19L30 26 32 36Q32 39 29 38L20 33 11 38Q8 39 8 36L10 26 2 19Q0 16 3 15L13 13Z" stroke-width="1.5"/>${filled?'<path d="m18 10-3 6-6 1" fill="none" stroke="#fff4bc" stroke-width="3" stroke-linecap="round"/>':''}</svg>`
