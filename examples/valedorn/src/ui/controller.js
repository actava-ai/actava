import {clamp,dist} from '../math.js'

export const padHints=[
  [['LS','Move'],['RB','Sprint'],['View','Map'],['Menu','Pause']],
  [['X','Strike'],['LB','Guard'],['B','Dodge'],['LT','Lock on']],
  [['LS','Ride'],['RB','Gallop'],['↓','Dismount'],['View','Map']],
  [['↓','Call Rowan'],['←','Lantern'],['View','Map'],['Menu','Pause']]
]

export function padKey(k){
  return '<kbd class="pad-key" data-button="'+k+'">'+k+'</kbd>'
}
export const prompt=(keys,k)=>keys.usingPad?padKey(({E:'A',Esc:'B',R:'↑'})[k]):'<kbd>'+k+'</kbd>'

export function padGuide(group){
  const section=(name,rows)=>group(name,rows.map(([label,k])=>[label,padKey(k)]))
  return '<article class="paper guide-page">'+
    section('On the road',[['Move or steer','LS'],['Sprint or gallop','RB'],['Use, mount or dismount','A'],['Whistle or dismount','↓'],['Look around','RS'],['Recenter','R3'],['Belt lantern','←']])+
    section('At arms',[['Sword cut','X'],['Heavy cut','Y'],['Draw or sheathe','→'],['Block or parry','LB'],['Dodge','B'],['Lock or release','LT'],['Switch target','RS ← →'],['Drink redwort','↑']])+
    section('The valley',[['Pause','Menu'],['Open map','View'],['Switch pages','LB / RB'],['Choose a site','↑ ↓'],['Pan or zoom','LS / RS'],['Set or clear pin','A / X'],['Center on knight','Y']])+
    '<p>Tilt the left stick gently to walk. Guard just before a blow lands to parry. Heavy cuts break a raised guard. You can also strike with the right trigger. Buttons use the standard Xbox layout.</p></article>'
}

function mark(item){
  if(!item)return
  const node=item.closest('label')||item
  node.classList.add('targeted')
  node.scrollIntoView({block:'nearest',inline:'nearest'})
}
function adjust(item,delta,select){
  if(item.type==='checkbox'){
    if(select||item.checked!==(delta===1))item.click()
    return
  }
  if(item.type==='range'){
    if(!delta)return
    item.value=Number(item.value)+delta*5
  }else if(item.tagName==='SELECT'){
    const max=item.options.length-1
    item.selectedIndex=select?(item.selectedIndex+1)%(max+1):clamp(item.selectedIndex+delta,0,max)
  }else return
  item.dispatchEvent(new Event('input',{bubbles:true}))
}

export class PadBook {
  constructor(book,tabs){this.book=book;this.tabs=tabs.map(row=>row[0])}
  refresh(){
    const {node,page,input}=this.book
    this.items=[...node.querySelectorAll('main [data-setting],main button[data-go]')]
    this.current=0
    this.site=-1
    if(input.usingPad&&page!=='map')mark(this.items[0])
  }
  paint(item){
    this.book.node.querySelector('.targeted')?.classList.remove('targeted')
    mark(item)
  }
  control(keys,dt){
    const {book:b,tabs,items}=this
    const a=Number(keys.hit('next'))-Number(keys.hit('previous'))
    if(a){
      const i=tabs.indexOf(b.page)
      b.open(tabs[((i<0?(a>0?-1:0):i)+a+tabs.length)%tabs.length])
      return
    }
    const h=Number(keys.hit('east'))-Number(keys.hit('west'))
    const v=Number(keys.hit('down'))-Number(keys.hit('up'))
    if(b.page==='map')return this.moveChart(keys,dt,v||h)
    if(!items.length){
      b.node.querySelector('main').scrollTop+=v*99
      return
    }
    const item=items[this.current]
    const field=!!item.dataset.setting
    const step=v||(field?0:h)
    if(step){
      this.current=(this.current+step+items.length)%items.length
      this.paint(items[this.current])
    }else if(h||keys.hit('select')){
      if(field)adjust(item,h,keys.hit('select'))
      else b.go(item.dataset.go)
    }
  }
  moveChart(keys,dt,step){
    const {book:b}=this,q=b.hud.chart
    const {panX=0,panY=0,magnify=0}=keys.pad.values
    if(step){
      const n=q.stops.length
      this.site=((this.site<0?(step>0?-1:0):this.site)+step+n)%n
      this.paint(b.node.querySelector('[data-go="site-'+this.site+'"]'))
      b.go('site-'+this.site)
    }else if(keys.hit('focus')){
      this.site=-1;q.hot=null;this.paint(null)
      b.go('recenter')
    }else if(panX||panY||magnify){
      if(panX||panY){
        this.site=-1;this.paint(null)
        const k=dt*.63*Math.min(q.w,q.h)/q.scale
        q.center.x=clamp(q.center.x+panX*k,-443,443)
        q.center.z=clamp(q.center.z+panY*k,-443,443)
      }
      q.zoom=clamp(q.zoom*Math.exp(magnify*dt*1.69),1,9)
      q.hot=null;q.full()
      let nearest=13
      for(const [pt,u,v] of q.targets){
        const d=Math.hypot(u-q.w/2,v-q.h/2)
        if(d<nearest){nearest=d;q.hot=pt}
      }
      if(q.hot)q.full()
      const pt=q.hot||q.center
      q.notify((pt.name||'Custom marker')+'  ·  '+Math.round(dist(pt,b.game.player))+' m')
    }
    if(keys.hit('mark'))q.setWaypoint(q.hot||q.center)
    if(keys.hit('unmark'))q.setWaypoint(null)
  }
}
