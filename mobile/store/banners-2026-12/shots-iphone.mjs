import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { spawn } from "node:child_process";
const [,,www,out,profile]=process.argv; fs.mkdirSync(out,{recursive:true});
const types={".html":"text/html",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".webp":"image/webp",".woff2":"font/woff2",".ico":"image/x-icon",".png":"image/png"};
const srv=http.createServer((q,s)=>{ let f=path.join(www,decodeURIComponent(new URL(q.url,"http://x").pathname)); if(!f.startsWith(www)||!fs.existsSync(f)||fs.statSync(f).isDirectory()) f=path.join(www,"index.html"); s.writeHead(200,{"content-type":types[path.extname(f)]??"application/octet-stream"}); fs.createReadStream(f).pipe(s); }).listen(3000,"127.0.0.1");
const edge=spawn("C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",["--headless=new","--remote-debugging-port=9333","--user-data-dir="+profile,"--no-first-run","--hide-scrollbars","about:blank"],{stdio:"ignore"});
setTimeout(()=>{console.log("TIMEOUT");edge.kill();process.exit(1)},170000).unref();
const wait=ms=>new Promise(r=>setTimeout(r,ms)); let tab; for(let i=0;i<40&&!tab;i++){ await wait(300); try{ tab=(await (await fetch("http://127.0.0.1:9333/json")).json()).find(t=>t.type==="page"); }catch{} }
const ws=new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r); let n=0; const pend=new Map(); ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id){pend.get(m.id)?.(m.result??m.error);pend.delete(m.id);}}; const cmd=(method,params={})=>new Promise(r=>{pend.set(++n,r);ws.send(JSON.stringify({id:n,method,params}));});
const ev=async x=>{const r=await cmd("Runtime.evaluate",{expression:`(async()=>{${x}})()`,awaitPromise:true,returnByValue:true}); if(r.exceptionDetails) console.log("ERR",r.exceptionDetails.exception?.description); return r.result?.value;};
await cmd("Page.enable"); await cmd("Emulation.setDeviceMetricsOverride",{width:440,height:956,deviceScaleFactor:3,mobile:true});
await cmd("Page.addScriptToEvaluateOnNewDocument",{source:`const f=()=>{const d=document.documentElement; if(!d) return setTimeout(f,0); d.style.setProperty("--safe-area-inset-top","62px"); d.style.setProperty("--safe-area-inset-bottom","34px");}; f(); addEventListener("DOMContentLoaded",f);`});
console.log("insets",JSON.stringify(await cmd("Emulation.setSafeAreaInsetsOverride",{insets:{top:62,topMax:62,bottom:34,bottomMax:34,left:0,leftMax:0,right:0,rightMax:0}})));
const go=async u=>{ await cmd("Page.navigate",{url:"http://localhost:3000"+u}); await wait(6500); };
// plain captures: nothing on the page is altered
const shot=async f=>{ const r=await cmd("Page.captureScreenshot",{format:"png"}); fs.writeFileSync(path.join(out,f+".png"),Buffer.from(r.data,"base64")); };
try{
 await go("/ru/auth/login");
 console.log(await ev(`const A="http://127.0.0.1:8000/api/v1",H={"Content-Type":"application/json",Accept:"application/json"}; const phone="+998 71 241 07 68"; await fetch(A+"/auth/sms/send",{method:"POST",headers:H,body:JSON.stringify({phone,locale:"ru"})}); const j=await (await fetch(A+"/auth/sms/verify",{method:"POST",headers:H,body:JSON.stringify({phone,code:"123456",platform:"web",device_name:"store"})})).json(); localStorage.setItem("bayramona.session",JSON.stringify({user:j.data?.user,token:j.data?.token})); localStorage.setItem("bayramona.crm.orders.view","board"); return j.ok`));
 for(const l of ["ru","en"]){
  for(const p of ["services","calendar","analytics"]){ await go(`/${l}/vendor/${p}`); await shot(`${l}-${p}`); }
  await go(`/${l}/vendor/orders`); await shot(`${l}-board`);
  console.log(await ev(`const b=[...document.querySelectorAll("button")].find(e=>/Отабек Назаров/.test(e.textContent)); b?.click(); return !!b`)); await wait(3000); await shot(`${l}-order`);
 }
 console.log("DONE");
} finally { ws.close(); edge.kill(); srv.close(); process.exit(0); }