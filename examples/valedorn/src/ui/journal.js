import {padGuide,PadBook,padKey,prompt as controlKey} from './controller.js'
import {changeLivery,regalia,fabrics} from '../game/stalls.js'
import {OATH,fireTitles,oathStages,throneStep} from '../game/oath.js'
import {contract,HUNT} from '../game/drake.js'
import {QUEST,challenges,stages,captain,SAVE} from '../game/adventure.js'
import {atlas} from '../world/land.js'
import {icon,knot,crest,mouse} from './ornament.js'
import {clamp,dist} from '../math.js'

const tabs=[['journal','Journal','Tab'],['map','Valley map','M'],['pack','Inventory','I'],['help','Controls','/'],['settings','Settings','']]
const panels=Object.fromEntries(tabs.map(([k,v])=>[k,v]))
const defaults={
  master:73,music:48,muted:false,sensitivity:100,shake:68,graphics:'High',hints:true,guide:true,capture:true
}
const config='valedorn.options.1'
const by=id=>document.getElementById(id)
const key=t=>'<kbd>'+t+'</kbd>'
const button=(id,text,style='')=>'<button data-go="'+id+'" class="'+style+'">'+text+'</button>'
const title=(small,big)=>'<div class="book-title"><small>'+small+'</small><h2>'+big+'</h2>'+knot+'</div>'
const group=(heading,rows)=>'<section><h3>'+heading+'</h3><dl>'+rows.map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')+'</dl></section>'
const prompt=(a,b)=>'<div class="foot">'+a+'<span>'+b+'</span></div>'
const locations=['Dawnmarket','The Shattered Priory','The Shattered Priory','Dawnmarket','Valedorn']
export class Book {
  constructor(hud){
    this.hud=hud;this.game=hud.game;this.input=hud.input
    this.node=hud.parts.book
    this.page=null
    this.pad=new PadBook(this,tabs)
    this.settings={...defaults}
    try {if(!hud.audit)Object.assign(this.settings,JSON.parse(localStorage.getItem(config))||{})}catch{}
    this.node.addEventListener('click',e=>{
      const btn=e.target.closest('button')
      if(!btn||btn.disabled)return
      this.hud.audio?.wake()
      const dest=btn.dataset.go
      this.go(dest)
    })
    this.node.addEventListener('input',e=>{
      const t=e.target
      if(!t.dataset.setting)return
      this.settings[t.dataset.setting]=t.type==='checkbox'?t.checked:t.type==='range'?Number(t.value):t.value
      const o=t.parentElement.querySelector('output')
      if(o)o.textContent=t.value+'%'
      this.apply()
    })
  }
  apply(){
    const s=this.settings
    this.input.sensitivity=clamp(s.sensitivity/100,.15,3)
    this.input.capture=!!s.capture
    this.hud.follow.shake=clamp(s.shake/100,0,1)
    const e=this.hud.engine
    const quality={'Performance':[.79,.79,2073600],'High':[1,1,2450000],'Ultra':[1,1.179,4750000],'Native':[1,1.25,8294400]}[s.graphics]||[1,1,2450000]
    e.scale=quality[0]
    e.stage.quality=quality[1]
    e.maxPixels=quality[2]
    this.hud.audio?.configure(s)
    if(!this.hud.audit)try{localStorage.setItem(config,JSON.stringify(s))}catch{}
  }
  go(dest){
    const g=this.game,q=this.hud.chart
    if(!dest)return
    if(dest.startsWith('site-')){
      const index=Number(dest.slice(5)),t=q.stops[index]
      q.center={x:t.x,z:t.z}
      q.zoom=3.32;q.hot=t;q.full()
      by('map-note').textContent=t.name+'  ·  '+Math.round(dist(t,g.player))+' m'
      return
    }
    if(dest.startsWith('cloth-')){
      const index=Number(dest.slice(6))
      if(!changeLivery(g,index))return
      for(const opt of this.node.querySelectorAll('.livery button'))opt.setAttribute('aria-pressed',opt.dataset.go===dest?'true':'false')
      by('cloak-name').textContent=regalia[index][0]
      return
    }
    if(dest==='system'){this.hud.voice.open(null);return}
    if(dest==='speak'){this.hud.voice.openResident();return}
    if(dest==='photo'){this.hud.photo.open();return}
    if(dest==='resume'){this.close();return}
    if(dest==='back'){this.back();return}
    if(dest==='recenter'){
      q.center={x:g.player.x,z:g.player.z}
      q.zoom=3.52;q.full();return
    }
    if(dest==='zoomIn'||dest==='zoomOut'){q.magnify(dest==='zoomIn'?1.381:1/1.381);return}
    if(dest==='valley'){q.zoom=1;q.center={x:0,z:0};q.full();return}
    if(dest==='unset'){q.setWaypoint(null);return}
    if(dest==='auto'){
      g.resumeCycle();this.close();this.hud.notify('Time and weather resumed');return
    }
    if(dest==='tonic'){this.close();g.useTonic();return}
    if(dest==='track'){
      g.waypoint=g.step===4&&!g.hunt?{...captain}:g.hunt===3&&g.oath===0?{...throneStep}:null
      q.routeAt=-20;q.updateTrail();this.close()
      if(g.waypoint&&g.hunt===3)this.hud.notify('Take the climb behind the Gilded Stag')
      else if(g.waypoint&&dist(g.player,captain)<3.45)this.hud.notify('Ask Captain Ysra about the drake')
      return
    }
    if(dest==='restore'){this.settings={...defaults};this.apply();this.open('settings');return}
    if(dest==='save'){
      if(!this.hud.audit&&g.save())by('book-note').textContent='Saved on this device'
      else by('book-note').textContent=this.hud.audit?'Saving is disabled in the test session':'Storage is unavailable'
      return
    }
    if(dest==='restart'){
      // Keep pagehide from re-saving the old game as the new page loads.
      if(!this.hud.audit){
        try{localStorage.removeItem(SAVE)}catch{by('book-note').textContent='Storage is unavailable';return}
      }
      g.autoSave=false
      location.reload()
      return
    }
    this.open(dest)
  }
  back(){
    if(this.page==='confirm')this.open('pause')
    else this.close()
  }
  control(keys,dt){
    if(keys.usingPad){this.pad.control(keys,dt);return}
    if(keys.hit('enter')&&this.page==='pause')this.close()
    if(keys.hit('enter')&&this.page==='journal')this.go('track')
    if(keys.hit('tonic')&&this.page==='pack')this.go('tonic')
    if(keys.hit('focus')&&this.page==='map')this.go('recenter')
    if(keys.hit('one'))this.open('journal')
    if(keys.hit('two'))this.open('map')
    if(keys.hit('three'))this.open('pack')
    if(keys.hit('four'))this.open('settings')
  }
  close(){
    this.page=null
    this.game.paused=false
    this.node.hidden=true;this.node.replaceChildren()
    this.input.clear()
    this.input.canvas.focus({preventScroll:true})
    this.hud.engine.history=false
  }
  open(page){
    const g=this.game,el=this.node
    if(g.dialog||g.player.dead)return
    this.page=page
    g.paused=true
    this.padStyle=this.input.usingPad
    this.input.unlock()
    this.input.clear()
    el.hidden=false
    el.className=page
    const heading='<header>'+button('pause',crest+'<span>Valedorn</span>','brand')+
      '<nav>'+(this.padStyle?padKey('LB'):'')+tabs.map(([id,text,k])=>button(id,text,page===id?'selected':'')) .join('')+(this.padStyle?padKey('RB'):'')+'</nav>'+
      button('back',controlKey(this.input,'Esc')+(page==='confirm'?'Back':'Resume'),'exit')+'</header>'
    const actions=button('resume','Resume journey','gold')+button('journal','Quest journal')+button('map','Valley map')+button('photo','Photo mode')+button('settings','Settings')+button('help','View controls')
    const target=page==='pause'&&this.hud.voice.find()
    const voiceActions=button('system','Ask the System')+(target?button('speak','Speak to resident'):'')
    const pause='<article class="pause-page">'+crest+title('The Silent Bell','Valedorn')+'<div class="vertical">'+actions+voiceActions+button('save','Save progress')+button('confirm','New journey')+'</div><small id="book-note">'+(g.resumed?'Continuing your last journey':'Progress saves on this device')+'</small></article>'
    const journal=()=>{
      if(g.hunt===3){
        const i=g.oath,done=i===6,entry=oathStages[i]
        const tasks=oathStages.slice(0,Math.min(6,i+1)).map((step,k)=>
          '<li class="'+(i===k?'active':'done')+'">'+(i===k?icon('quest'):'<em>✓</em>')+'<span>'+step.title+'</span></li>').join('')
        const next=i?'Track quest':'Find Elowen'
        return '<article class="paper journal-page"><div>'+title('Chapter III   ·   '+fireTitles[i],OATH)+
          '<p>'+entry.story+'</p><div class="actions">'+(done?'':button('track',next+'  '+key('Enter'),'gold'))+
          button('map','Valley map  '+key('M'))+'</div></div><aside><small>'+HUNT+'   ·   Completed</small><ol>'+tasks+
          '</ol><h4>Reward</h4><p>'+icon('knight')+' Royal livery  ·  110 silver<br>A perfect parry restores 8 health</p></aside></article>'
      }
      if(g.step===4){
        const index=g.hunt,done=index===3,info=contract[index]
        const tasks=contract.slice(0,Math.min(3,index+1)).map((task,i)=>
          '<li class="'+(i===index?'active':'done')+'">'+(i===index?icon('quest'):'<em>✓</em>')+'<span>'+task.title+'</span></li>').join('')
        const next=index===0?'Find Ysra':index===1?'Track hunt':'Return to the hunt'
        return '<article class="paper journal-page"><div>'+title('Chapter II   ·   '+['Available','The ward horn','The hunt','Completed'][index],HUNT)+
          '<p>'+info.story+'</p><div class="actions">'+(!done?button('track',next+'  '+key('Enter'),'gold'):'')+
          button('map','Valley map  '+key('M'))+'</div></div><aside><small>'+QUEST+'   ·   Completed</small><ol>'+tasks+
          '</ol><h4>Reward</h4><p>'+icon('swords')+' Embersteel  ·  +8 sword damage<br>85 silver</p></aside></article>'
      }
      const info=g.quest
      const list=stages.slice(0,Math.min(4,g.step+1)).map((quest,k)=>{
        const ready=k===g.step
        return '<li class="'+(ready?'active':'done')+'">'+(ready?icon('quest'):'<em>✓</em>')+'<span>'+quest.title+(k===1&&ready?'  ·  '+(3-g.remaining)+' / 3':'')+'</span></li>'
      }).join('')
      const target=info.at?Math.round(dist(g.player,info.at))+' m':''
      return '<article class="paper journal-page"><div>'+title('Chapter I   ·   '+challenges[g.step],QUEST)+'<p>'+info.story+'</p>'+
        '<div class="actions">'+(g.step<4?button('track','Track quest  '+key('Enter'),'gold'):'')+button('map','Valley map  '+key('M'))+'</div></div>'+
        '<aside><small>'+locations[g.step]+'  '+(target?' · '+target:'')+'</small><ol>'+list+'</ol><h4>Reward</h4><p>'+icon('knight')+' Hart’s Favour  ·  +20 maximum health<br>50 silver and two flasks of redwort</p></aside></article>'
    }
    const map=()=>'<article class="map-page"><div class="map-frame"><aside class="index"><div class="map-banner"><small>THE VALLEY OF</small><strong>Valedorn</strong></div>'+knot+'<nav class="folds">'+
      atlas.places.map(([name,x,z,type],i)=>button('site-'+i,icon(type)+'<span>'+name+'</span>',g.discoveries.has(i)?'discovered':'unexplored')).join('')+
      '</nav><div class="index-footer">'+icon('quest')+' Quest  '+icon('pin')+' Waypoint</div></aside><div class="map-wrap"><canvas id="chart" aria-label="Valedorn map. Select a site to chart a route."></canvas>'+
      '<div class="pan-tools">'+button('zoomIn','+','square')+button('zoomOut','−','square')+button('recenter',icon('arrow'),'square')+button('valley',icon('castle'),'square')+'</div>'+
      '</div></div>'+
      '<div class="map-foot"><span id="map-note">'+(g.waypoint?.name||g.discoveries.size+' of '+atlas.places.length+' sites discovered')+'</span><span>'+(this.padStyle?'LS  Pan   ·   RS  Zoom   ·   ↑ ↓  Sites   ·   A  Pin   ·   X  Clear':'Click to mark   ·   Drag to pan   ·   Scroll to zoom')+'</span>'+
      button('unset','Clear waypoint')+'</div></article>'
    const pack=()=>{
      const p=g.player,inv=g.inventory
      const bonus=inv.edge*6+(g.hunt===3?8:0)
      const details=[
        ['swords','Oathkeeper',g.hunt===3?'Embersteel longsword':'Tempered steel longsword','Light cut '+(31+bonus)+'  ·  Heavy cut '+(54+bonus)],
        ['knight',p.dye===6?'Sun Court plate':'Hart’s plate',g.step===4?'Blessed by the watch':'Forged in Dawnmarket',Math.ceil(p.hp)+' / '+p.maxHp+' health'],
        ['horse','Rowan','Bay charger  ·  Harness rank '+(1+inv.stamina),Math.ceil(p.stamina)+' / '+p.maxStamina+' stamina'],
        ['flask','Redwort  × '+inv.tonic,'Restores up to 50 health  ·  '+(this.padStyle?'↑':'R'),'Wild sprigs  '+(g.picked.size%2)+' / 2']
      ]
      const canHeal=p.hp<p.maxHp&&inv.tonic>0
      const liveries=fabrics(g)
      const cloak=g.tailored?'<div class="livery"><small>Cloak  ·  <span id="cloak-name">'+liveries[p.dye][0]+'</span></small><div>'+
        liveries.map(([name,col],i)=>'<button aria-label="'+name+' cloak" title="'+name+'" aria-pressed="'+(p.dye===i)+'" data-go="cloth-'+i+'" style="--dye:'+col+'"><i></i></button>').join('')+'</div></div>':''
      return '<article class="paper inventory-page"><div>'+title('Equipment & provisions','Inventory')+
        '<div class="balance">'+icon('coin')+' <span>'+inv.coin+' silver</span></div>'+
        '<p>'+(g.step===3?'A heavy bronze clapper rests in your satchel. Return it to Dawnmarket.':g.oath===6?'Elowen’s blessing restores 8 health with each perfect parry.':g.oath===5?'Osric’s ring lies wrapped in a scrap of blue velvet.':g.step===4?'The watch has bestowed the Hart’s Favour on you.':'Visit the traders in Dawnmarket for weapons, tack and redwort. Gather two scarlet sprigs in the wild to fill a flask.')+'</p>'+
        cloak+'<div class="actions">'+(canHeal?button('tonic','Drink redwort  '+key('R'),'gold'):'')+button('map','Find traders  '+key('M'))+'</div></div>'+
        '<aside>'+details.map(([symbol,name,note,value])=>'<section>'+icon(symbol)+'<div><h3>'+name+'</h3><small>'+note+'</small><p>'+value+'</p></div></section>').join('')+'</aside></article>'
    }
    const help=()=>this.padStyle?padGuide(group):'<article class="paper guide-page">'+
      group('On the road',[[ 'Move',key('W A S D') ],['Sprint or gallop', key('Shift')],['Walk slowly',key('Alt')],['Use, mount or dismount',key('E')],['Whistle or dismount',key('H')],['Look around','Mouse or arrows'],['Recenter',key('Z')],['Zoom','Scroll'],['Ask the System',key('Y')],['Speak to resident',key('X')],['Mute microphone',key('M')]])+
      group('At arms',[[ 'Sword cut',mouse()+key('J')],['Heavy cut',key('F')],['Draw or sheathe',key('C')],['Belt lantern',key('L')],['Block or parry',mouse(false)+key('Q')],['Dodge',key('Space')],['Lock or release',key('V')],['Switch target',key('[')+key(']')],['Drink redwort',key('R')]])+
      group('The valley',[['Journal',key('Tab')],['Map',key('M')],['Inventory',key('I')],['Change weather',key('T')],['Time of day',key('G')],['Mute',key('N')],['Photo mode',key('O')],['Hide the HUD',key('P')],['Performance',key('B')],['Pause',key('Esc')]])+
      '<p>Click to capture the mouse. Hold the middle mouse button to orbit freely. Guard just before a blow lands to parry, then counter with a quick cut. Heavy cuts break a raised guard. You can swing from the saddle.</p></article>'
    const confirm=()=>'<article class="erase">'+title('New journey','Begin again?')+'<p>This will erase the saved journey on this device and return you to the Crown Road.</p><div class="actions">'+button('pause','Keep playing','gold')+button('restart','Erase and restart')+'</div><small id="book-note"></small></article>'
    const render={pause:()=>pause,journal,map,pack,help,settings:()=>this.options(),confirm}
    el.innerHTML=heading+'<main>'+render[page]()+'</main>'
    if(page==='journal')el.querySelector('.actions').insertAdjacentHTML('beforeend',button('system','Ask the System'+(this.padStyle?'':'  '+key('Y'))))
    if(page==='map')this.hud.chart.open(by('chart'),text=>{by('map-note').textContent=text})
    this.pad.refresh()
  }
  options(){
    const s=this.settings
    const setting=(k,label,type)=>{
      let field=''
      const data='data-setting="'+k+'"'
      if(Array.isArray(type))field='<select '+data+'>'+type.map(t=>'<option '+(s[k]===t?'selected':'')+'>'+t+'</option>').join('')+'</select>'
      else if(type==='toggle')field='<input type="checkbox" '+data+(s[k]?' checked':'')+'>'
      else field='<input type="range" '+data+' min="'+(k==='sensitivity'?20:0)+'" max="'+type+'" value="'+s[k]+'"><output>'+s[k]+'%</output>'
      return '<label><span>'+label+'</span>'+field+'</label>'
    }
    return '<article class="paper settings-page"><section><h3>Display</h3>'+
      setting('graphics','Image quality',['Performance','High','Ultra','Native'])+setting('hints','Control hints','toggle')+
      setting('guide','Objective marker','toggle')+setting('shake','Camera shake',100)+
      '<p>High renders up to 2.45 million pixels. Performance reduces resolution and detail. Ultra and Native increase both.</p></section>'+
      '<section><h3>Controls & sound</h3>'+setting('sensitivity','Look speed',200)+setting('capture','Capture mouse on click','toggle')+
      setting('master','Master volume',100)+setting('music','Music',100)+setting('muted','Mute sound','toggle')+'</section>'+
      '<div class="actions">'+button('restore','Default settings')+button('auto','Resume time and weather')+button('resume','Return to game','gold')+'</div></article>'
  }
}
