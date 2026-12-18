// Transparent typesetting at film resolution, using the crest and fonts from the game.
import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import {stag} from '../src/ui/ornament.js'
import {REGENT} from '../src/game/oath.js'

const dir='output/cinema'
await mkdir(dir,{recursive:true})
const css=`
*{box-sizing:border-box}
body{margin:0;color:#fffbf2;font:42px Georgia,serif;text-align:center}
main{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column}
.cue{justify-content:flex-end;padding-bottom:131px;background:linear-gradient(0deg,rgba(6,6,7,.69),rgba(8,7,6,.51) 13%,transparent 34%);
 text-shadow:0 2px 4px #000,0 0 9px #050505,0 0 23px #000}
.byline,.subtitle{font:29px Baskerville,Palatino,Georgia,serif;letter-spacing:5px;color:#ffde98;
 display:flex;align-items:center;gap:24px;text-transform:uppercase;line-height:1.61}
.byline{margin:0 0 10px 5px}
.rule{display:inline-block;width:157px;height:1px;position:relative;background:linear-gradient(90deg,transparent,#e6c983)}
.rule:last-of-type{transform:rotate(180deg)}
.rule::after{content:'';position:absolute;width:7px;height:7px;right:0;top:-4px;transform:rotate(45deg);background:#ecd397;border:1px solid #f8cf7b;outline:1px solid #452d0e;outline-offset:3px}
.title{background:radial-gradient(ellipse at 50% 49%,rgba(11,9,9,.77) 8%,rgba(6,8,13,.55) 43%,rgba(4,6,10,.63) 77%,rgba(3,6,12,.8) 100%);padding-bottom:78px}
.hart{width:208px;filter:drop-shadow(0 3px 3px #190d05) drop-shadow(0 0 18px #c5883640);margin-bottom:-6px}
h1{font:168px/1.17 Baskerville,Palatino,Georgia,serif;letter-spacing:23px;font-kerning:normal;margin:0 -23px 4px 0;
 color:transparent;background:linear-gradient(160deg,#d4ab61 3%,#fff8cf 37%,#d89f56 59%,#eee0ac 81%,#b88235 93%);
 -webkit-background-clip:text;background-clip:text;
 -webkit-text-stroke:1.05px #d7b878;
 filter:drop-shadow(0 -1px .3px #fff3c0) drop-shadow(0 2px .45px #513410) drop-shadow(0 4px 2px #1f1108) drop-shadow(0 0 17px #080703)}
.subtitle{font-size:40px;letter-spacing:10.4px;gap:47px;color:#f1dfbd;
 text-shadow:0 1px 3px #000,0 0 18px #070506;position:relative;left:5px}
.subtitle .rule{width:229px}
`
const bar='<i class="rule"></i>'
const cue=(who,what)=>`<main class="cue"><div class="byline">${bar}${who}${bar}</div>${what}</main>`
const title=`<main class="title"><svg class="hart" viewBox="0 0 100 100"><defs><linearGradient id="metal" x1=".2" y1=".1" x2=".65" y2="1">
<stop stop-color="#bd853a"/><stop offset=".31" stop-color="#ffebb4"/><stop offset=".62" stop-color="#d5a055"/>
<stop offset=".89" stop-color="#f8e8ae"/><stop offset="1" stop-color="#906a28"/></linearGradient></defs>
${stag('url(#metal)','#37200c')}</svg>
<h1>VALEDORN</h1><div class="subtitle">${bar}The Silent Bell${bar}</div></main>`

const browser=await chromium.launch({channel:'chrome',headless:true})
try{
  const page=await browser.newPage({viewport:{width:1920,height:1080}})
  for(const [name,content] of Object.entries({
    ysra:cue('Captain Ysra','The Ashen Hand stole our bell’s bronze clapper.'),
    elowen:cue(REGENT,'My brother Osric swore to hold the pass<br>until three fires called him home.'),
    title
  })){
    await page.setContent('<!DOCTYPE html><meta charset=utf-8><style>'+css+'</style>'+content)
    await page.evaluate(()=>document.fonts.ready)
    await page.screenshot({path:dir+'/'+name+'.png',omitBackground:true})
  }
}finally{await browser.close()}
