import {chromium} from "playwright";
const browser=await chromium.launch({headless:true,channel:"chrome", args: ["--enable-gpu","--no-first-run","--disable-background-timer-throttling"]});
try {
 const p=await browser.newPage();
 await p.route('http://localhost:8135/',r=>r.fulfill({body:"<canvas></canvas>", contentType:"text/html"}));
 p.on('console',m=>console.log(m.type(),m.text()));
 await p.goto("http://localhost:8135/");
 console.log(await p.evaluate(async()=>{
 const ad=await navigator.gpu?.requestAdapter({powerPreference:"high-performance"});
 const gl=document.querySelector("canvas").getContext("webgl2");
 const ext=gl?.getExtension("WEBGL_debug_renderer_info");
 const info=ad?.info;
 let rates=[],t=performance.now();
 for(let i=0;i<36;i++) { await new Promise(requestAnimationFrame); let n=performance.now();rates.push(Math.round(n-t));t=n; }
 return {adapter:[info?.vendor,info?.architecture,info?.description,info?.isFallbackAdapter], features:ad?[...ad.features]:[],webgl:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),hardware:navigator.hardwareConcurrency,frameTimes:rates};
 }));
} finally { await browser.close() }
