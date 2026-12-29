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
