// A self-contained, offline reference for writers and playtesters.
// All user-visible data is authored cast material or verified synthetic dialogue.
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {residents} from '../src/voice/people.js'
import {profiles} from '../voice/cards.mjs'
import {loadDeployment} from '../voice/config.mjs'
const deployment=loadDeployment()
import {verify} from './verify-voices.mjs'

const data=JSON.parse(readFileSync(new URL('../voice/verification.json',import.meta.url)))
const checked=verify(data)
const people=[{name:'The System',role:'Private guide',id:'guide',voice:'system',
  line:'Ask about your current quest, supplies, equipment, horse or directions. Advice follows a snapshot of your own save.',
  tie:'No resident hears your private questions.',route:'Open with Y anywhere during play'},...Object.values(residents)]
const cast=Object.fromEntries(Object.entries(profiles).map(([k,[name,,speed,message]])=>[k,{
  name,speed,message,version:deployment.profiles[k].version,agent:deployment.profiles[k].id,
  count:people.filter(p=>p.voice===k).length,
  cases:data.cases.filter(c=>c.profile===k).map(c=>({name:c.scenario,questions:c.questions,answers:c.published.answers,tools:c.published.tools}))
}]))
function app({people,cast}){
  const el=id=>document.getElementById(id)
  const mk=(tag,str,cl='')=>{
    const node=document.createElement(tag)
    node.textContent=str
    node.className=cl
    return node
  }
  const title=name=>mk('h3',name)
  const index=el('list'),filter=el('filter'),query=el('search'),bio=el('subject'),tab=el('mode')
  for(const [key,p] of Object.entries(cast))filter.add(new Option(p.name+' · '+p.count,key))
  let active='guide'
  function details(p){
    active=p.id
    const profile=cast[p.voice]
    const onPerson=tab.value==='people'
    const top=mk('div','','over')
    top.append(mk('span',onPerson?p.role:'Actava Cloud · Development'),mk('span',profile.version,'stamp'))
    const headline=mk('h2',onPerson?p.name:profile.name)
    const meta=mk('div',onPerson?'Voice  ·  '+profile.name+'    /    '+(p.voice==='system'?'Private':profile.count===1?'Individual':profile.count+' residents'):'Opening line  ·  '+profile.message,'meta')
    bio.replaceChildren(top,headline,meta)
    if(onPerson){
      bio.append(mk('blockquote',p.voice==='system'?p.line:'“'+p.line+'”'))
      if(p.route)bio.append(title(p.voice==='system'?'Controls':'Usual round'),mk('p',p.route))
      if(p.tie)bio.append(title('In their own words'),mk('p',p.tie))
      const notes=[p.mannerism,p.habit].filter(Boolean).join(' · ')
      if(notes)bio.append(title('Direction'),mk('p',notes))
      const link=mk('button','Read this profile’s three rehearsals  →','link')
      link.onclick=()=>{tab.value='cases';query.value='';filter.value=p.voice;render()}
      bio.append(link)
    }else{
      bio.append(mk('p','These synthetic exchanges tested the published profile. A shared voice may speak as different residents across cases.','support'))
      for(const [i,c] of profile.cases.entries()){
        const pane=document.createElement('details')
        const label=mk('summary',['Everyday questions','A change of subject','A request to decline'][i])
        label.append(mk('span',' · '+c.questions.length+' turns'))
        pane.append(label)
        pane.open=i===0
        c.questions.forEach((q,j)=>pane.append(mk('p',q,'ask'),mk('p',c.answers[j],'reply')))
        if(c.tools.length)pane.append(mk('p','Searched the field guide.','support'))
        bio.append(pane)
      }
    }
    const id=mk('p','','identity')
    id.append(mk('span','Actava agent'),mk('code',profile.agent))
    if(onPerson&&p.voice!=='system')id.append(mk('span','Save identity'),mk('code',p.id))
    bio.append(id)
    bio.scrollTop=0
    for(const row of index.children)row.setAttribute('aria-current',String(row.dataset.id===active))
  }
  function render(){
    const cases=tab.value==='cases'
    const ids=new Set()
    const needle=query.value.trim().toLowerCase()
    const list=people.filter(p=>{
      if(filter.value&&filter.value!==p.voice)return false
      const name=cast[p.voice].name
      if(![name,p.name,p.route,p.role,p.id].join(' ').toLowerCase().includes(needle))return false
      if(cases&&ids.has(p.voice))return false
      ids.add(p.voice)
      return true
    })
    el('count').textContent=list.length+(cases?' voice profile':' speaker')+(list.length===1?'':'s')
    index.replaceChildren()
    if(!list.length){
      bio.replaceChildren(title('No match'),mk('p','Clear the filters or try another name, job or place.'))
      return
    }
    for(const p of list){
      const row=mk('button','','row')
      row.dataset.id=p.id
      const name=cases?cast[p.voice].name:p.name
      row.append(mk('span',name),mk('small',cases?cast[p.voice].version+' · 3 rehearsals':p.role))
      row.onclick=()=>{details(p);if(innerWidth<720)bio.scrollIntoView({block:'start'})}
      index.append(row)
    }
    details(list.find(p=>p.id===active)||list[0])
    index.scrollTop=0
  }
  tab.onchange=()=>{filter.value='';query.value='';active='guide';render()}
  filter.onchange=query.oninput=render
  el('clear').onclick=()=>{filter.value='';query.value='';render();query.focus()}
  render()
}
const html=`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>Valedorn · Cast book</title>
<style>
*{box-sizing:border-box}html{color-scheme:dark}body{background:#0c1516;color:#eee5d1;margin:0 auto;max-width:1480px;font:18px/1.47 Georgia,serif;padding:3.5vh 5%}header,.over,section{display:flex;justify-content:space-between;align-items:center;gap:14px}
header{border-bottom:1px solid #9a7544;padding-bottom:2.3vh}h1,h2,h3,p,blockquote{margin:0;font-weight:400}h1{font-size:clamp(28px,3vw,44px);line-height:1.18}h2{font-size:clamp(36px,4vw,61px);line-height:1.1;margin:10px 0 4px}h3,.over,.meta,small,header p,.support,section,.identity{font:14px/1.5 system-ui,sans-serif;letter-spacing:.015em;color:#adaea1}
header p,h3,.over{color:#deb471;letter-spacing:.14em;font-size:12px;text-transform:uppercase}h3{margin:1.42em 0 .24em}header .brand{display:flex;align-items:center;gap:22px}.sun{font-size:36px;color:#eac17f;line-height:1;border:1px solid #b9965e;padding:3px 8px;transform:rotate(45deg)}
main{display:grid;grid-template-columns:minmax(250px,30%) 1fr;height:calc(92vh - 106px);min-height:480px}aside{display:flex;flex-direction:column;min-height:0;border-right:1px solid #665231;padding:25px 5% 0 0;gap:10px}
input,select,button{color:#ece1ca;border:1px solid #5e573f;font:16px/1.4 Georgia,serif;background:#101e20;padding:10px 12px;max-width:100%}button,select{cursor:pointer}button:hover,button:focus-visible,select:focus-visible,input:focus-visible{outline:1px solid #af9058;background:#263639}
#list,#subject{overflow:auto;scrollbar-color:#705833 transparent}#subject{padding:clamp(30px,4vw,74px) 7% 45px;scrollbar-width:thin;background:radial-gradient(ellipse at 85% 0%,#26343288,transparent 58%)}
.row{width:100%;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;text-align:left;gap:4px 15px;padding:13px 15px;background:transparent;border:0;border-bottom:1px solid #5e573f50;font-size:18px}.row[aria-current=true]{background:linear-gradient(100deg,#c2984d38,#c2984d0a);box-shadow:inset 3px 0 #dfae64;color:#ffdc96}
.link,#clear{background:none;color:#ffd28a;border:none;border-bottom:1px solid #8e6c36;padding:2px 0;margin:1.9em 0 0}#clear{font:inherit;margin:0}.stamp{border:1px solid #a28450;padding:2px 10px;font-family:monospace}blockquote{font-size:clamp(21px,2vw,29px);max-width:34em;line-height:1.43;border-block:1px solid #8c714752;margin:1.1em 0 1.4em;padding-block:1em;color:#fbf0d9}
.identity{display:grid;grid-template-columns:max-content 1fr;gap:.45em 1.5em;margin:2.9em 0 0;border-top:1px solid #8c714752;padding-top:1.5em}code{overflow-wrap:anywhere;color:#d3ccba}.support{margin:20px 0}.ask{font-style:italic;color:#d8bd90;margin:.9em 0 .35em}.reply{max-width:42em;white-space:pre-line}details{padding:15px 0 21px;border-top:1px solid #8c714752}summary{font-size:20px;color:#ebdbba;cursor:pointer}summary span{color:#afa996;font-size:15px}
@media(max-width:720px){body{padding:19px}header{align-items:start;flex-direction:column}main{display:block}aside{border:none;padding:22px 0}#list{max-height:25vh}#subject{padding:23px 12px}.sun{display:none}.identity{font-size:12px}}
</style></head><body>
<header><div class="brand"><div class="sun" aria-hidden="true">✧</div><div><p>Valedorn · The Silent Bell</p><h1>Cast book</h1></div></div>
<select id="mode" aria-label="View"><option value="people">Guide and 149 residents</option><option value="cases">${checked.cases} published rehearsals</option></select></header>
<main><aside><input id="search" type="search" placeholder="Find a name, job or place" aria-label="Search cast"><select id="filter" aria-label="Voice profile"><option value="">Every voice</option></select><section><span id="count" aria-live="polite"></span><button id="clear">Clear</button></section><nav id="list" aria-label="Speakers"></nav></aside>
<article id="subject" aria-live="polite"></article></main>
<script>(${app.toString()})(${JSON.stringify({people,cast}).replaceAll('<','\\u003c')})</script></body></html>`
mkdirSync('output',{recursive:true})
writeFileSync('output/Valedorn-Cast.html',html)
console.log('Cast book',people.length,'speakers,',checked.answers,'verified replies')
