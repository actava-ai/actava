import hart from './hart.json' with {type:'json'}

const tag=(d,fill)=>'<path fill="'+fill+'" d="'+d+'"/>'
export function stag(color='currentColor',dark='#191917'){
  let s=''
  for(const [shade,points] of hart){
    for(const side of [-1,1]){
      if(side>0&&points.some((v,i)=>!(i%2)&&v>50))continue
      const path=points.map((v,i)=>i%2===1?v:50+side*(v-50))
      s+=tag('M'+path.join(' ')+'Z',shade===2?dark:color)
    }
  }
  return s
}
export const crest='<svg viewBox="0 0 100 100" aria-hidden="true">'+stag()+'</svg>'
const jewel='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 1 28 16 16 31 4 16Z" fill="#2b2218" stroke="#bea064" stroke-width="1.4"/><path d="M16 6 23 16 16 26 9 16Z" fill="currentColor"/><path d="M16 8 16 16 10 16Z" fill="#fff2bb"/></svg>'
const paths={
  crown:'M3 18h18v2.5H3ZM3 16 1 5l6 5 5-9 5 9 6-5-2 11Zm7-4 2 2.5 2-2.5-2-2.5Z',
  drake:'M12 5 14 2 14 7 19 3 23 2 21 7 23 15 19 12 18 15 15 13 13 16 12 22 10 17 9 13 6 15 5 12 1 15 3 7 1 2 6 3 10 7 10 2ZM4 5 5 8 4 11 8 8ZM20 5 16 8 20 11 19 8Z',
  flask:'M8 1h8v3h-1v5c0 2 6 2 6 8q0 6-9 6t-9-6c0-6 6-6 6-8V4H8ZM11 5v4q0 3-4 5h10q-4-2-4-5V5Zm-5 11q-1 5 5 5l-2-1q-2-1-2-4Z',
  horse:'M2 20q5-6 4-10L4 8l5-.7-2-3.6 5 1.1 3-3.3.7 4.4 5 7.1-1.5 3-3-.4-3.9-3-1 4.7 2.3 3.7ZM14 8l1.6 1.2L17 8Z',
  camp:'M2 21 10.7 6 8.9 2.9l1.5-.9L12 5l1.6-3 1.5.9L13.3 6 22 21Zm7.1-2H15L12 12Z',
  inn:'M3 4h14v3h3c4 0 4 11 0 11h-3v3H3Zm3 3v11h2V7Zm6 0v11h2V7Zm5 3v5h2c1 0 1-5 0-5Z',
  town:'M2 21V10l5-4 4 3 5-6 6 6v12h-7v-5h-4v5Zm2-10v3h3v-3Zm11-3v3h3V8Z',
  castle:'M2 3h2v3h2V3h2v4h2V3h4v4h2V3h2v3h2V3h2v8l-2 1 1 10h-6v-5c0-4-6-4-6 0v5H3l1-10-2-1Z',
  bridge:'M1 17 3 8h2v2l14 .1V8h2l2 9h-5c0-8-12-8-12 0Zm0 2h22v1H1Z',
  tower:'M5 2h3v3h2V2h4v3h2V2h3v6l-2 2 2 12H5l2-12-2-2Zm6 8v4h2v-4Z',
  church:'M11 1h2v3h3v2h-3v2l5 5h-1l1 9H6l1-9H6l5-5V6H8V4h3Zm0 13v4h2v-4Z',
  ruin:'M1 22V10h3l2-5h3v3l3 3v11H9v-6H6v6Zm13 0V6l4-4 3 2v18ZM17 7v5h2V7Z',
  farm:'M1 13 4 6 12 2l8 4 3 7-2 1v8H3v-8Zm8 0v7h6v-7Z',
  mill:'M13 9 21 4l2 4-8 4 7 6-4 3-6-8-8 6-2-4 8-4L3 5l4-3Z M8 18l4-4 4 4v4H8Z',
  tree:'M10 22v-4H2l6-6H5l4-5H7l5-6 5 6h-2l4 5h-3l6 6h-8v4Z',
  stones:'M2 21 4 8h4l2 13Zm9 0L10 3l6-2 1 20Zm8 0-1-9 3-2 2 11Z',
  water:'M1 11q3-5 6-2t6 0q3-2 6 0l4-.5v3q-3 3-6 0-3-2-6 0-4 3-6 0l-4 2Zm0 6q3-5 6-2t6 0q3-2 6 0l4-.5v3q-3 3-6 0-3-2-6 0-4 3-6 0l-4 2Z',
  road:'M10 1h3v2h7l3 3-3 3h-7v2h4v5h-4v7h-3v-7H4l-3-3 3-2h6V9H6V3h4Z',
  vendor:'M1 10 5 3h14l4 7-1 2h-2v10H4V12H2Zm5 3v5h12v-5l-3-2-3 2-3-2Z',
  chest:'M2 10V7l3-3h14l3 3v3H14V8h-4v2Zm0 2h8v3h4v-3h8v9H2Z',
  knight:'M4 2h4v3h3V1h2v4h3V2h4v8l-2 7-6 6-6-6-2-7ZM7 9v3l4 1v6h2v-6l4-1V9l-5 2Z',
  swords:'M2 2l4 1 12 13 3-3 1 2-2.6 3 3.2 3.5-1.3 1.3-3.7-3.5L15 22l-1-1.5 2.7-2.7L3 6Zm20 0-1 4-7 7-2-2 6-7ZM10 12l2 2-5 4 2 2-1 2-3-3-3 3-1-1 3-4-3-3 1-1 4 3Z',
  coin:'M12 1 18 3l4 4 1 6-3 6-6 4-7-1-5-6-1-6 4-6ZM5 12a7 7 0 1 0 14 0a7 7 0 1 0-14 0Zm7-5 4 5-4 5-4-5Z',
  sun:'M12 0l2 6 6-3-2 6 6 3-6 2 2 7-6-3-2 6-2-6-6 3 2-6-6-3 6-2-2-7 6 3Zm0 7a5 5 0 1 0 .1 0Zm0 1.3a3.7 3.7 0 1 0 .1 0Z',
  moon:'M14 1a11 11 0 1 0 9 14A10 10 0 0 1 14 1Z',
  snow:'M11 1h2v4l2-2 1 1-3 3v3l3-2 1-4 1 1v2l4-2 1 2-4 2 2 1v1l-4-1-3 2 3 2 4-1v1l-2 1 4 2-1 2-4-2v2l-1 1-1-4-3-2v3l3 3-1 1-2-2v4h-2v-4l-2 2-1-1 3-3v-3l-3 2-1 4-1-1v-2l-4 2-1-2 4-2-2-1v-1l4 1 3-2-3-2-4 1v-1l2-1-4-2 1-2 4 2V5l1-1 1 4 3 2V7L8 4l1-1 2 2z',
  rain:'M4 15a5 5 0 0 1 2-9A7 7 0 0 1 19 7q7 3 2 8Zm3 1h2l-3 6H4Zm6 0h2l-3 6h-2Zm6 0h2l-3 6h-2Z',
  pin:'M12 23 5 12A8 8 0 1 1 19 12ZM9 8a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z',
  arrow:'M12 1 22 23l-10-6-10 6Z'
}
export const icon=name=>name==='quest'?jewel:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+paths[name]+'"/></svg>'
export function glyph(c,name,x,y,size,fill,stroke='#1c180e',line=1.3){
  const path=cache[name]??=new Path2D(paths[name]||paths.road)
  c.save()
  c.translate(x,y);c.scale(size/24,size/24)
  c.translate(-12,-12);c.fillStyle=fill
  if(stroke&&line){
    c.lineWidth=line*24/size;c.strokeStyle=stroke;c.lineJoin='round'
    c.stroke(path)
  }
  c.fill(path,'evenodd');c.restore()
}
const cache={}
export const knot='<span class="knot"><i></i><b></b><i></i></span>'
export const mouse=(left=true)=>'<svg class="mouse" viewBox="0 0 21 26" aria-label="'+(left?'Left click':'Right click')+'"><rect x="1.5" y="1.5" width="18" height="23" rx="8" fill="#121412" stroke="currentColor"/><path fill="currentColor" d="'+(left?'M9 3Q3 4 3 10V11H9Z':'M12 3Q18 4 18 10V11H12Z')+'"/><path stroke="currentColor" d="M2 13h17 M10.5 2v7"/></svg>'
