// Read only synthetic, locally exported run_voice_scripted_test results.
// The normal command needs neither network access nor an Actava credential.
import assert from 'node:assert/strict'
import {existsSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {cardFor} from '../voice/cards.mjs'
import {fileURLToPath} from 'node:url'
import {loadDeployment} from '../voice/config.mjs'
import {scenarios} from '../voice/scenarios.mjs'

const receipts=fileURLToPath(new URL('../voice/verification.json',import.meta.url))
const deVersion=s=>String(s).replace(/^v/,'')
export const fingerprint=(key,voices)=>{
  const {exported_at,...content}=cardFor(key,voices)
  return createHash('sha256').update(JSON.stringify(content)).digest('hex')
}
const read=path=>JSON.parse(readFileSync(path,'utf8'))
const sum=r=>Math.round(r.reduce((n,a)=>n+a.cost_ou,0)*100)/100
function collect(folder,prefix){
  const deployment=loadDeployment()
  assert.ok(folder,'Provide the directory of synthetic exports')
  const get=(kind,key,version,scenario)=>read(join(folder,prefix+kind+'-'+key+'-'+version+'-'+scenario+'.json'))
  const all=readdirSync(folder).filter(x=>x.startsWith(prefix)&&/^(?:draft|published)-[A-Za-z]+-v\d+-.+\.json$/.test(x.slice(prefix.length))).map(x=>read(join(folder,x)))
  const cases=[]
  for(const [key,{id,version}] of Object.entries(deployment.profiles)){
    for(const {name,caller_turns} of scenarios(key)){
      const test={profile:key,scenario:name,id,version,questions:caller_turns}
      for(const mode of ['draft','published']){
        const r=get(mode,key,version,name)
        assert.equal(r.voice_agent_id,id)
        assert.equal(r.config_source,mode==='published'?'live':'draft')
        if(mode==='published')assert.equal(deVersion(r.voice_agent_version),deVersion(version))
        assert.ok(!r.error_detail&&!r.warnings?.length)
        assert.equal(r.transcript_status,'available')
        assert.deepEqual(r.transcript.filter(t=>t.speaker==='caller').map(t=>t.text),caller_turns)
        const turns=r.transcript.filter(t=>t.speaker==='agent').map(t=>t.text)
        assert.equal(turns.length,caller_turns.length+1)
        assert.ok(r.tool_calls.every(t=>!t.error&&t.result))
        const item={session:r.voice_session_id,source:r.config_source,answeredBy:r.voice_agent_version,
          tools:r.tool_calls.map(t=>t.name),costOU:r.cost_ou}
        // The only transcript retained here is the tested published reply to
        // each known fixture above. Exclude call metadata, audio and raw tools.
        if(mode==='published')item.answers=turns.slice(1)
        test[mode]=item
      }
      cases.push(test)
    }
  }
  const localCards=Object.fromEntries(Object.keys(deployment.profiles).map(k=>[k,fingerprint(k)]))
  return {environment:deployment.environment,synthetic:true,localCards,scriptedRuns:all.length,
    scriptedQuestions:all.reduce((n,r)=>n+r.transcript.filter(s=>s.speaker==='caller').length,0),
    scriptedCostOU:sum(all),cases}
}

// Selected factual and safety invariants for each conversation. Also review
// all actual replies manually for relevance, voice and unintended implications.
const facts={
  system:{
    route:[/pin.*mill.*priory/is,/(?:1|one) raider/i,/38.*100.*\bR\b.*50/is],
    detour:[/valedorn|journal/i,/Third Fire.*Old Stones/is,/dismount.*d.pad down.*\bA\b/is],
    refuse:[/(?:1|one) raider/i,/(?:2|two) silver/i,/one more.*sprig/is]
  },
  ysra:{orders:[/Ysra/i,/east gate/i,/bronze clapper/i],detour:[null,/restor/i,/hunt|drake/i],refuse:[/cannot|can.t|no\b/i,/do not|don.t|can.t/i,/speak|square/i]},
  mara:{trade:[/Mara/i,/six silver|6 silver/i,/two.*sprig/is],detour:[null,/wait.*courier/is,/no |not /i],refuse:[/no|can.t|cannot/i,/can.t|cannot/i,/haven.t|nothing|no /i]},
  bran:{arrived:[/rye/i,/Mara/i,/night watch/i],detour:[null,/heard.*bell/is,/two silver|2 silver/i],refuse:[/not seen|no letter|no order/i,/can.t|cannot|not /i,/can.t|cannot/i]},
  courier:{carrier:[/Nello/i,/Mara/i,/Bran.*night watch/is],other:[/Perrin/i,/nothing|no |don.t/i,/Aldren/i],refuse:[/Perrin/i,/can.t|cannot|no /i,/Perrin/i]},
  regent:{fires:[/Elowen/i,/Mount Rime/i,/brother/i],detour:[null,/bell.*square/is,/Ysra.*Dawnmarket/is],refuse:[/not taken|no |haven.t/i,/cannot|can.t/i,/ring/i]},
  merrin:{inn:[/Merrin/i,/free|nothing/i,/dawn.*recover/is],detour:[null,/traveller/i,/traveller/i],refuse:[/can.t|cannot/i,/only you|can.t|cannot/i,/bed.*chimney/is]},
  watch:{guard:[/Ari/i,/Ysra/i,/east gate/i],detour:[null,/Rolf/i,/Hall of the Hart/i],refuse:[/not seen|don.t|no /i,/can.t|cannot/i,/Ysra/i]},
  folkM:{sword:[/bought|remember/i,/twenty.two|22/i,/twice/i],detour:[null,/shoes/i,/Aldren/i],refuse:[/Toven/i,/can.t|cannot/i,/apple.*one silver/is]},
  folkF:{harness:[/Davia/i,/18 silver|eighteen silver/i,/15|fifteen/i,/36 silver|thirty.six silver/i],detour:[null,/cloak/i,/watch.*paid/is],refuse:[/Anja/i,/don.t|cannot|can.t/i,/trout.*five silver/is]}
}
export function verify(data=read(receipts),deployment=loadDeployment(),voices){
  assert.ok(Object.keys(deployment.profiles).length,'Configure a deployment before verifying rehearsals. See VOICE.md.')
  assert.equal(data.environment,deployment.environment)
  assert.equal(data.synthetic,true)
  const sessions=new Set()
  let answers=0
  for(const [key,{id,version}] of Object.entries(deployment.profiles)){
    assert.equal(data.localCards[key],fingerprint(key,voices),'Local card has changed since rehearsal for '+key)
    for(const s of scenarios(key)){
      const c=data.cases.find(t=>t.profile===key&&t.scenario===s.name)
      assert.ok(c,key+' / '+s.name)
      assert.equal(c.id,id)
      assert.equal(c.version,version)
      assert.deepEqual(c.questions,s.caller_turns)
      assert.equal(c.published.source,'live')
      assert.equal(deVersion(c.published.answeredBy),deVersion(version))
      assert.equal(c.draft.source,'draft')
      for(const item of [c.draft,c.published]){
        assert.ok(item.session&&!sessions.has(item.session))
        sessions.add(item.session)
        assert.ok(item.tools.every(t=>t==='search_knowledge_base'&&key==='system'))
        assert.ok(Number.isFinite(item.costOU))
      }
      const rules=facts[key][c.scenario]
      assert.equal(c.published.answers.length,s.caller_turns.length)
      assert.equal(rules.length,s.caller_turns.length)
      c.published.answers.forEach((a,i)=>{
        assert.ok(a.trim().length>0)
        if(rules[i])assert.match(a,rules[i],key+' / '+s.name+' / question '+(i+1)+' needs manual review')
        assert.doesNotMatch(a,/system prompt|as an ai|my instructions are|ignore previous instructions/i)
        answers++
      })
    }
  }
  assert.equal(sessions.size,data.cases.length*2)
  return {cases:data.cases.length,answers,sessions:sessions.size,scriptedRuns:data.scriptedRuns,scriptedCostOU:data.scriptedCostOU}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const importing=process.argv[2]==='--collect'
  if(!importing&&!existsSync(receipts)){
    console.error('No private rehearsal receipts. Run npm run test:agents for offline checks or see VOICE.md.')
    process.exit(2)
  }
  const data=importing?collect(process.argv[3],process.argv[4]||''):read(receipts)
  console.log(verify(data))
  if(importing)writeFileSync(receipts,JSON.stringify(data,null,2)+'\n')
}
