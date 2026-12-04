import assert from 'node:assert/strict';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import '../website/start-training.js';
import '../website/backup.js';
import {createServer} from './dev.mjs';
const {begin,normalize,normalizeDraft,describe,goals}=ClearStepStart;
for(const mode of Object.keys(goals)){
  const draft=begin(mode,'unit-test',[]);
  assert.equal(draft.phase,mode==='start'?'barrier':'action');
  assert.ok(normalizeDraft(draft));
}
assert.equal(normalizeDraft({version:1,id:'bad'}),null);
const record={id:'sample',at:'2026-01-01T12:00:00Z',day:'2026-01-01',mode:'start',context:'general',barrier:'scope',strategy:'one-line',support:'guided',outcome:'prepared',help:null};
assert.equal(describe(normalize(record)).outcome,'只做了准备');
assert.equal(normalize({...record,strategy:'not-real'}),null);
const empty={plans:{},states:[],sessions:[],thoughts:[],distractions:[],starts:[]};
const incoming={...empty,starts:[record]};
const merged=ClearStepBackup.mergeBackup(empty,incoming);
assert.equal(merged.data.starts.length,1);
assert.equal(ClearStepBackup.mergeBackup(merged.data,incoming).added,0);
assert.throws(()=>ClearStepBackup.mergeBackup(empty,{foo:'bad'}));
assert.equal(empty.starts.length,0);
const server=createServer().listen(0,'127.0.0.1');
await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
try {
  const manifest=await (await fetch(origin+'/manifest.webmanifest')).json();
  assert.equal(manifest.display,'standalone');
  for(const {src,sizes} of [...manifest.icons,{src:'/icons/icon-180.png',sizes:'180x180'}]){
    const response=await fetch(origin+src);
    assert.equal(response.headers.get('Content-Type'),'image/png');
    const image=Buffer.from(await response.arrayBuffer());
    const [w,h]=sizes.split('x').map(Number);
    assert.equal(image.readUInt32BE(16),w); assert.equal(image.readUInt32BE(20),h);
  }
  const root=await fetch(origin+'/'); assert.equal(root.status,200);
  assert.match(await root.text(),/清行/);
  assert.equal((await fetch(origin+'/api/share')).status,404);
  assert.equal((await fetch(origin+'/mcp',{method:'POST',body:'{}'})).status,405);
  assert.equal((await fetch(origin+'/.openai/hosting.json')).status,404);
  // Model the actual service-worker handlers in a deterministic offline environment.
  const worker=await (await fetch(origin+'/sw.js')).text();
  let offline=false, pending; const events={}, stores=new Map();
  const caches={async open(n){if(!stores.has(n)){const m=new Map();stores.set(n,{async put(k,r){m.set(k,r.clone())},async match(k){return m.get(k)?.clone()}})}return stores.get(n)},async delete(n){return stores.delete(n)},async keys(){return [...stores.keys()]},async match(k,o){return stores.get(o.cacheName)?.match(k)}};
  vm.runInNewContext(worker,{URL,Response,caches,fetch:async(input)=>{if(offline)throw Error('offline');return fetch(typeof input==='string'?origin+input:input.url)},self:{location:{origin},clients:{async claim(){}},async skipWaiting(){},addEventListener(type,fn){events[type]=fn}}});
  events.install({waitUntil(p){pending=p}});await pending;
  events.activate({waitUntil(p){pending=p}});await pending;
  function request(path,mode='cors',method='GET'){let result;events.fetch({request:{url:origin+path,mode,method},respondWith(r){result=r}});return result}
  offline=true;
  assert.match(await (await request('/','navigate')).text(),/清行/);
  assert.equal((await request('/style.css?v=19')).headers.get('Content-Type'),'text/css; charset=utf-8');
  assert.equal(request('/api/share'),undefined);
  assert.equal(request('/mcp','cors','POST'),undefined);
  assert.doesNotMatch(await readFile('website/app.js','utf8'),/\bfetch\s*\(|api\/share|autoConsent/);
} finally {server.close();}
console.log('PASS: guide state/record, backup merge, static assets, no sharing endpoints, offline shell.');
