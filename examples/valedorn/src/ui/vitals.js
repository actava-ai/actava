import {stag,icon} from './ornament.js'

function bar(y,h,w,id){
  const cy=y+h/2,a=75,end=w+9
  const outline=(x,b,q,t)=>'M'+x+' '+(y-b)+' H'+(q-t)+' L'+q+' '+cy+' '+(q-t)+' '+(y+h+b)+' H'+x+'Z'
  const shape=outline(a,0,w,9)
  return '<g><defs><clipPath id="clip-'+id+'"><path d="'+shape+'"/></clipPath></defs>'+
    '<path d="'+outline(a-3,4.25,end,12)+'" stroke="#160f09" fill="url(#metal)" stroke-width="1.5"/>'+
    '<path d="'+outline(a-2,3.01,end-2,11)+'" fill="#201915" stroke="#1e170b" stroke-width="1.45"/>'+
    '<path fill="#251715" d="'+shape+'"/><g clip-path="url(#clip-'+id+')">'+
    '<path fill="#5a3f31" d="'+shape+'"/>'+
    '<rect x="'+a+'" y="'+y+'" width="'+(w-a)+'" height="'+h+'" id="'+id+'-lag" fill="#d5c6a4"/>'+
    '<rect x="'+a+'" y="'+y+'" width="'+(w-a)+'" height="'+h+'" id="'+id+'" fill="url(#'+id+'-fill)"/>'+
    '<path d="M75 '+(y+.9)+'H'+(w-4)+'" stroke="#ffe2a8" stroke-opacity=".45" stroke-width="1.5"/>'+
    '<path d="M75 '+(y+h-1)+'H'+(w-4)+'" stroke="#150b08" stroke-opacity=".73"/></g>'+
    '<path d="M'+(w+6)+' '+(cy-3.5)+'l4 3.5-4 3.5-4-3.5Z" fill="#e7c174" stroke="#352219"/></g>'
}
export function vitals(){
  return `<svg id="vitals" viewBox="0 0 414 108" role="img" aria-label="Health and stamina">
    <defs>
      <linearGradient id="metal" x1=".4" y1="0" x2=".51" y2="1">
        <stop stop-color="#ffe8aa"/><stop offset=".14" stop-color="#ac864b"/>
        <stop offset=".31" stop-color="#efd39b"/><stop offset=".53" stop-color="#684027"/>
        <stop offset=".69" stop-color="#bd965e"/><stop offset=".89" stop-color="#f3cd85"/><stop offset="1" stop-color="#543019"/>
      </linearGradient>
      <linearGradient id="hp-fill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#e57256"/><stop offset=".25" stop-color="#bd3027"/><stop offset=".68" stop-color="#991415"/><stop offset=".92" stop-color="#681413"/></linearGradient>
      <linearGradient id="st-fill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#ede893"/><stop offset=".31" stop-color="#9caa52"/><stop offset=".58" stop-color="#6a8b40"/><stop offset="1" stop-color="#344621"/></linearGradient>
      <radialGradient id="shield"><stop stop-color="#384343"/><stop offset=".68" stop-color="#162528"/><stop offset="1" stop-color="#0b0e0e"/></radialGradient>
    </defs>
    <path fill="#161510a8" d="M55 25 369 25 395 39 365 55 339 56 316 72 90 75 56 91Z"/>
    <path stroke="url(#metal)" fill="none" d="M86 25 340 25 389 37 360 32 M88 76 253 76 297 70 M116 20 229 23 90 23"/>
    ${bar(32,15,367,'hp')}${bar(57,8,305,'st')}
    <path d="M375 32 395 39 375 46 383 39Z M312 56 332 61 312 66 320 61Z" fill="url(#metal)" stroke="#1b110d"/>
    <path fill="#100e0c" stroke="#9a7445" stroke-width="1" d="M10 12 Q41 16 54 4Q68 16 98 12L93 33Q91 74 54 101Q17 74 15 33Z"/>
    <path fill="url(#metal)" d="M12 14Q42 19 54 6Q67 19 96 14L91 36Q86 76 54 98Q22 76 17 36Z"/>
    <path fill="url(#shield)" d="M17 18Q40 22 54 12Q68 22 91 18L87 36Q82 73 54 93Q26 73 21 36Z"/>
    <path stroke="#bc9250" stroke-width="1.1" fill="none" d="M20 21Q40 25 54 15Q68 25 88 21L84 35Q79 71 54 90Q29 71 24 35Z"/>
    <path fill="#fff2ce" opacity=".07" d="M54 12Q69 22 91 18L85 39Q80 68 54 93Z"/>
    <g transform="translate(19 16) scale(.70 .74)">${stag('url(#metal)','#162528')}</g>
    <g stroke="#352416" stroke-width=".66" fill="url(#metal)">
      <path d="M54 0 58 7 54 14 50 7ZM54 92 58 98 54 105 50 98Z"/>
      <path d="M7 9 19 14 17 23 11 18ZM101 9 89 14 91 23 97 18Z"/>
      <path d="M7 22 22 56 9 43 17 45ZM101 22 86 56 99 43 91 45Z"/>
      <circle cx="35" cy="18" r="1.6"/><circle cx="73" cy="18" r="1.6"/>
    </g>
  </svg>`
}
export function hints(){
  return '<div id="shortcut"><div class="potion">'+icon('flask')+'<span class="dose">3</span><kbd>R</kbd></div><span>Redwort</span></div>'
}
