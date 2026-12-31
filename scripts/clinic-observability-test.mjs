import test from 'node:test';
import assert from 'node:assert/strict';
import { clinicOperation, observeClinicRequest, createClinicHealthProbe, clinicHealthResponse } from '../src/lib/clinic-observability.mjs';

test('clinic requests preserve response status, headers, cookies and body', async () => {
  const entries = [];
  const req = new Request('https://example.invalid/api/clinic/book?phone=PRIVATE', { method:'POST', headers:{ 'x-request-id':'untrusted', cookie:'private-cookie' }, body:'private-body' });
  const original = Response.json({ ok:true }, { status:201, headers:{ 'set-cookie':'session=secret; HttpOnly', 'cache-control':'no-store' } });
  const res = await observeClinicRequest(req,'book',async()=>original, x=>entries.push(JSON.parse(x)));
  assert.equal(res.status,201);
  assert.equal(res.headers.get('set-cookie'), 'session=secret; HttpOnly');
  assert.equal(res.headers.get('cache-control'),'no-store');
  assert.deepEqual(await res.json(),{ok:true});
  assert.equal(res.headers.get('x-request-id'), entries[0].requestId);
  assert.notEqual(entries[0].requestId,'untrusted');
  assert.equal(entries[0].operation,'book');
  assert.doesNotMatch(JSON.stringify(entries),/PRIVATE|private|secret|untrusted/);
  assert.equal(clinicOperation('patient-secret'), 'unknown');
});
test('unexpected error is generic and logger failures do not break the response', async () => {
  const req = new Request('https://example.invalid/api/clinic/book');
  const res = await observeClinicRequest(req,'private-label',async()=>{throw Error('secret database string')},()=>{throw Error('logger failure')});
  assert.equal(res.status,503);
  assert.ok(res.headers.get('x-request-id'));
  assert.doesNotMatch(await res.text(),/secret database string/);
});
test('healthy DB returns 200, failures return 503, checks share a short cache', async () => {
  let calls = 0, clock = 1000, fail = false;
  const check = createClinicHealthProbe(async()=>{calls++; if(fail)throw Error('private details')}, {ttlMs:100,now:()=>clock});
  const [a,b] = await Promise.all([check(),check()]);
  assert.equal(calls,1); assert.deepEqual(a,b);
  const good = clinicHealthResponse(a);
  assert.equal(good.status,200);
  assert.equal(good.headers.get('cache-control'),'no-store, max-age=0');
  assert.equal((await good.json()).dependencies.database,'up');
  await check(); assert.equal(calls,1);
  clock+=101; fail=true;
  const bad = clinicHealthResponse(await check());
  assert.equal(calls,2);assert.equal(bad.status,503);
  const json = await bad.json();assert.equal(json.dependencies.database,'down');
  assert.doesNotMatch(JSON.stringify(json),/private details/);
});
test('timeout reports 503 and a stalled probe is not duplicated', async () => {
  let calls = 0, release, clock=1;
  const check = createClinicHealthProbe(()=>{calls++;return new Promise(r=>{release=r})}, {ttlMs:10,timeoutMs:10,now:()=>clock});
  assert.equal((await check()).healthy,false);
  clock+=100;
  assert.equal((await check()).healthy,false);
  assert.equal(calls,1);
  release(); await new Promise(r=>setImmediate(r));
});

import { clinicMethods,clinicCronResponse } from '../src/lib/clinic-observability.mjs';
import { readClinicBody,requestMediaType } from '../src/lib/clinic-http.mjs';
import { handle } from '../src/lib/clinic-api.mjs';

test('all newly deployed storage/backup operations have safe static monitoring names',()=>{
 for(const action of ['book-resilient','storage-overflow-public-status','storage-overflow-policy','storage-overflow-reconcile','storage-overflow-review','storage-recovery-test','secondary-storage-maintenance','database-maintenance','storage-drive-signal','medical-archive-policy','medical-archive-list','medical-archive-prepare','medical-archive-view','medical-archive-move','medical-archive-restore','clinic-replica-cron','google-drive-setup'])assert.equal(clinicOperation(action),action);
 assert.deepEqual(clinicMethods('medical-archive-policy'),['GET','POST']);
 assert.deepEqual(clinicMethods('medical-archive-move'),['POST']);
 assert.deepEqual(clinicMethods('invalid-personal-id'),[]);
});
test('exact media type and bounded UTF-8 body; oversized chunked requests cancelled',async()=>{
 const req=new Request('https://example.invalid',{method:'POST',headers:{'content-type':'Application/JSON; charset=utf-8'},body:'{"ok":true}'});
 assert.equal(requestMediaType(req),'application/json');assert.equal(await readClinicBody(req,12),'{"ok":true}');
 let cancelled=false;
 const stream=new ReadableStream({start(c){c.enqueue(new Uint8Array(5));c.enqueue(new Uint8Array(5));},cancel(){cancelled=true}});
 const chunked=new Request('https://example.invalid',{method:'POST',duplex:'half',body:stream});
 await assert.rejects(readClinicBody(chunked,8),e=>e.status===413);assert.equal(cancelled,true);
 await assert.rejects(readClinicBody(new Request('https://example.invalid',{method:'POST',headers:{'content-length':'50000'},body:'a'}),10),e=>e.status===413);
 await assert.rejects(readClinicBody(new Request('https://example.invalid',{method:'POST',body:new Uint8Array([255])}),10),e=>e.status===400);
});
test('unknown route, unsupported methods, malformed body, and invalid media type fail before database',async()=>{
 if(process.env.DATABASE_URL||process.env.MONGODB_URI)throw Error('This test must not use an external DB');
 const saved=process.env.VERCEL,origin=process.env.CLINIC_ORIGIN;
 process.env.VERCEL='1';process.env.CLINIC_ORIGIN='https://example.invalid';
 try{
  const req=(method='GET',type='application/json',body='{}')=>new Request('https://example.invalid/api/clinic/test',{method,headers:{origin:'https://example.invalid','content-type':type},...(method!=='GET'?{body}:{})});
  assert.equal((await handle(req(),'private-unknown')).status,404);
  const wrong=await handle(req(),'medical-archive-move');assert.equal(wrong.status,405);assert.equal(wrong.headers.get('allow'),'POST');
  assert.equal((await handle(req('POST','application/json-malicious'),'book')).status,415);
  assert.equal((await handle(req('POST','application/json','['),'book')).status,400);
  assert.equal((await handle(req('POST','application/json','x'.repeat(24001)),'book')).status,413);
 }finally{
  if(saved===undefined)delete process.env.VERCEL;else process.env.VERCEL=saved;
  if(origin===undefined)delete process.env.CLINIC_ORIGIN;else process.env.CLINIC_ORIGIN=origin;
 }
});
test('cron correctly reports partial failures without exposing raw error details',async()=>{
 const ok=v=>({status:'fulfilled',value:v});
 const rejected={status:'rejected',reason:Error('private credentials')};
 assert.equal(clinicCronResponse(ok({status:'disabled'}),ok({status:'not_configured'})).status,200);
 assert.equal(clinicCronResponse(ok({status:'processed',synced:1,failed:0}),ok({status:'checked',unavailable:0})).status,200);
 assert.equal(clinicCronResponse(ok({status:'processed',failed:1}),ok({status:'checked',unavailable:0})).status,503);
 assert.equal(clinicCronResponse(ok({status:'disabled'}),ok({status:'checked',unavailable:1})).status,503);
 assert.equal(clinicCronResponse(ok({status:'disabled'}),ok({status:'primary_capacity_critical'})).status,503);
 const bad=clinicCronResponse(rejected,ok({status:'checked'}));assert.equal(bad.status,503);assert.doesNotMatch(await bad.text(),/private credentials/);
});
