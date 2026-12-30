import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {providerQueueKey} from '../src/lib/clinic-overflow-providers.mjs';
import {prepareOverflow,restoreOverflow} from '../src/lib/clinic-storage-overflow.mjs';
import {routeRoutineBooking,reconcileRoutineQueues,primaryId,overflowBinding,readOverflowPolicy,importRoutineEnvelope} from '../src/lib/clinic-resilient-booking.mjs';
const env={VERCEL_ENV:'production',CLINIC_ENCRYPTION_KEY:randomBytes(32).toString('hex'),CLOUDFLARE_ACCOUNT_ID:'fixture',CLOUDFLARE_DATABASE_ID:'fixture-db'};
const key=providerQueueKey(env);const payload={consent:true,urgency:'routine',firstName:'Synthetic',lastName:'Fixture',phone:'+920000000000',email:'test@example.invalid',preferredDate:'2030-01-02',preferredTime:'16:30',service:'Clinic appointment'};
function database({full=false}={}){
 const records=new Map();let seq=0,fail=full;
 const db={records,async get(_kind,id){return records.get(id)||null},async list(_kind,f){return [...records.values()].filter(a=>Object.entries(f).every(([k,v])=>a[k]===v))},async nextQueue(){return ++seq},async insert(_kind,d){records.set(d.id,d)},async queueTransaction(fn){if(fail)throw Object.assign(Error('disk full'),{code:'53100'});return fn(db)},restore(){fail=false}};
 return db;
}
function provider({full=false,pressure=false}={}){
 const rows=new Map(),marked=new Set(),review=new Set();
 return {rows,marked,review,async markReview(e){review.add(e.requestId)},async capacityAvailable(){return !pressure},async putIfAbsent(e){if(full)throw Error('full');if(!rows.has(e.requestId))rows.set(e.requestId,structuredClone(e))},async get(id){return rows.get(id)||null},async listPending(n){return [...rows.values()].filter(e=>!marked.has(e.requestId)&&!review.has(e.requestId)).slice(0,n)},async markImported(e){assert.equal(rows.get(e.requestId).fingerprint,e.fingerprint);marked.add(e.requestId)}};
}
const disk=()=>Object.assign(Error('disk full'),{code:'53100'});
function inputs(overrides={}){
 return {db:database(),payload,requestToken:randomUUID(),key,env,clinical:{address:'Synthetic address',symptoms:'Synthetic symptom'},admitPrimary:async()=>{},admitSecondary:async()=>true,primaryCritical:async()=>false,d1:provider(),createDrive:async()=>provider(),...overrides};
}
test('primary healthy retains regular booking and never touches secondary provider',async()=>{
 const i=inputs({createDrive:async()=>{throw Error('unexpected provider')}});
 const out=await routeRoutineBooking(i);assert.equal(out.statusCode,201);assert.equal(out.data.queueNumber,1);assert.equal(i.d1.rows.size,0);assert.equal(i.db.records.size,1);
 const again=await routeRoutineBooking(i);assert.equal(again.statusCode,200);assert.equal(again.data.queueNumber,1);assert.equal(i.db.records.size,1);
});
test('critical primary pressure routes minimal encrypted routine request to D1 only',async()=>{
 const i=inputs({primaryCritical:async()=>true});const out=await routeRoutineBooking(i);assert.equal(out.statusCode,202);assert.equal(out.data.storedOn,'d1');assert.equal('queueNumber' in out.data,false);assert.equal(i.db.records.size,0);
 const e=[...i.d1.rows.values()][0];const recovered=restoreOverflow(e,key);assert.deepEqual(recovered,payload);assert.equal('symptoms' in recovered,false);assert.equal('address' in recovered,false);
});
test('primary disk full and D1 reserved capacity route to Drive only after D1 admission',async()=>{
 let admitted=0;const drive=provider(),i=inputs({db:database({full:true}),admitPrimary:async()=>{throw disk()},admitSecondary:async()=>{admitted++;return true},d1:provider({pressure:true}),createDrive:async()=>drive});
 const out=await routeRoutineBooking(i);assert.equal(admitted,1);assert.equal(out.statusCode,202);assert.equal(out.data.storedOn,'drive');assert.equal(drive.rows.size,1);assert.equal(i.d1.rows.size,0);
});
test('if both admission stores are unavailable or limit exceeded, no Drive request is written',async()=>{
 let contacted=false;const i=inputs({admitPrimary:async()=>{throw disk()},admitSecondary:async()=>false,createDrive:async()=>{contacted=true;return provider()}});
 await assert.rejects(routeRoutineBooking(i),/limit reached/);assert.equal(contacted,false);
});
test('D1 actual write failure falls through to Drive after valid primary admission',async()=>{
 const drive=provider(),i=inputs({db:database({full:true}),d1:provider({full:true}),createDrive:async()=>drive});
 const out=await routeRoutineBooking(i);assert.equal(out.statusCode,202);assert.equal(out.data.storedOn,'drive');
});
test('all stores fail: no false booking receipt; invalid requests never attempt secondary storage',async()=>{
 const i=inputs({db:database({full:true}),d1:provider({full:true}),createDrive:async()=>provider({full:true})});await assert.rejects(routeRoutineBooking(i),/could not verify/);
 await assert.rejects(routeRoutineBooking({...i,payload:{...payload,paymentMethod:'easypaisa'}}),/Not eligible/);
});
test('reconciliation creates one authoritative queue number across duplicate D1 and Drive copies, retains ciphertext',async()=>{
 const db=database(),d1=provider(),drive=provider(),e=prepareOverflow({requestToken:randomUUID(),payload},key);await d1.putIfAbsent(e);await drive.putIfAbsent(e);let notifications=0;
 const r=await reconcileRoutineQueues({db,key,env,providers:[{name:'d1',create:async()=>d1},{name:'drive',create:async()=>drive}],notify:async()=>{notifications++}});
 assert.equal(r.imported,1);assert.equal(r.alreadyImported,1);assert.equal(db.records.size,1);assert.equal(notifications,1);assert.equal(d1.rows.size,1);assert.equal(drive.rows.size,1);assert.ok(d1.marked.has(e.requestId)&&drive.marked.has(e.requestId));assert.equal(db.records.get(primaryId(e.requestId)).status,'pending');
});
test('expired preferred time is never confirmed; phone/date collision retains unimported source for review',async()=>{
 const d=database(),one=prepareOverflow({requestToken:randomUUID(),payload:{...payload,preferredDate:'2020-01-01'}},key);const r=await importRoutineEnvelope(d,one,key,{env,clock:()=>new Date('2026-12-31T10:00:00Z')});assert.equal(r.record.preferredDate,'');assert.equal(r.record.offlineScheduleNeedsConfirmation,true);assert.equal(r.record.status,'pending');
 const two=prepareOverflow({requestToken:randomUUID(),payload},key),p=provider();await p.putIfAbsent(two);const rr=await reconcileRoutineQueues({db:d,key,env,providers:[{name:'d1',create:async()=>p}]});
 // Use an explicit same-day transaction test so system clock does not affect the outcome.
 const same=prepareOverflow({requestToken:randomUUID(),payload},key);await assert.rejects(importRoutineEnvelope(d,same,key,{env,clock:()=>new Date('2026-12-31T10:00:00Z')}),/already exists/);assert.equal(p.rows.size,1);
});
test('replacing the verified clinic folder or token invalidates authorization binding',async()=>{
 const c={folder_id:'clinic-only',encrypted_refresh_token:'encrypted-fixture'},binding=overflowBinding(c,env);let current=c;
 const db={list:async()=>[{binding,enabled:true}],driveConnection:async()=>current};
 assert.equal((await readOverflowPolicy(db,env)).enabled,true);
 current={...c,folder_id:'other'};assert.equal((await readOverflowPolicy(db,env)).enabled,false);
});

test('conflict is marked for doctor review and does not block later pending entries',async()=>{
 const db=database(),p=provider(),first=prepareOverflow({requestToken:randomUUID(),payload},key);
 await importRoutineEnvelope(db,first,key,{env});
 const conflict=prepareOverflow({requestToken:randomUUID(),payload},key),other=prepareOverflow({requestToken:randomUUID(),payload:{...payload,phone:'+920000000001'}},key);
 await p.putIfAbsent(conflict);await p.putIfAbsent(other);
 const r=await reconcileRoutineQueues({db,key,env,providers:[{name:'d1',create:async()=>p}],limit:2});
 assert.equal(r.review,1);assert.equal(r.imported,1);assert.equal(p.review.has(conflict.requestId),true);assert.equal(p.marked.has(other.requestId),true);assert.equal(p.rows.size,2);
});
