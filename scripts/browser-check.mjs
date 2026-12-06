// Local Chrome DevTools smoke test, no npm dependencies. Node 22+.
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import {createServer} from 'node:http';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const root = fileURLToPath(new URL('../web/',import.meta.url));
const dir = await fs.mkdtemp(path.join(os.tmpdir(),'nachtwache-preview-'));
const server=createServer(async(req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  const file=path.resolve(root,'.'+ (pathname==='/' ? '/index.html' : pathname));
  if(!file.startsWith(root)){res.writeHead(403).end();return;}
  try { const data=await fs.readFile(file); res.writeHead(200,{'Content-Type':({'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.wav':'audio/wav'})[path.extname(file)]||'application/octet-stream'}).end(data);}
  catch {res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const chrome=spawn(process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let socket, pending=new Map(),seq=0;
try {
  let port;for(let i=0;i<100&&!port;i++){try{port=(await fs.readFile(path.join(dir,'DevToolsActivePort'),'utf8')).split('\n')[0]}catch{await sleep(100)}}
  assert.ok(port,'Chrome did not start');
  const pages=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  socket=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  const errors=[];
  socket.onmessage=({data})=>{const e=JSON.parse(data);if(e.id&&pending.has(e.id)){pending.get(e.id)(e);pending.delete(e.id)}if(e.method==='Runtime.exceptionThrown') errors.push(e.params.exceptionDetails.exception?.description || e.params.exceptionDetails.text);};
  await new Promise((ok,no)=>{socket.onopen=ok;socket.onerror=no;});
  const call=(method,params={})=>new Promise((resolve,reject)=>{let id=++seq;pending.set(id,e=>e.error?reject(Error(e.error.message)):resolve(e.result));socket.send(JSON.stringify({id,method,params}));});
  const evaluate=async(expression)=>{let r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);return r.result.value;};
  await call('Runtime.enable');await call('Page.enable');await call('Emulation.setDeviceMetricsOverride',{width:360,height:740,deviceScaleFactor:1,mobile:true});
  await call('Page.navigate',{url:'http://127.0.0.1:'+server.address().port});
  for(let i=0;i<60&&!await evaluate('document.querySelector("button")!==null');i++)await sleep(100);
  const body=await evaluate('document.body.innerText');assert.ok(body?.length>20,body);
  assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth+1'),'horizontal overflow');
  if (process.env.BROWSER_SCENARIO) {const scenario=await import(path.resolve(process.env.BROWSER_SCENARIO));await scenario.run({evaluate,call,sleep,assert});}
  if(process.env.SCREENSHOT){const ss=await call('Page.captureScreenshot',{format:'png'});await fs.writeFile(process.env.SCREENSHOT,Buffer.from(ss.data,'base64'));}
  assert.deepEqual(errors,[]); console.log('Mobile Chrome 360×740: app rendered, no horizontal overflow or uncaught exceptions.');
} finally {socket?.close();chrome.kill();server.close(); }
