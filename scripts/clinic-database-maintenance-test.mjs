import test from 'node:test';
import assert from 'node:assert/strict';
import {maintenanceCutoff,maintenanceCutoffValid,eligibleTechnicalEntry,previewTechnicalMaintenance,reclaimTechnicalMaintenance,MAINTENANCE_BATCH_LIMIT} from '../src/lib/clinic-database-maintenance.mjs';

const now=Date.parse('2026-12-31T08:00:00.000Z');
const cutoff=maintenanceCutoff(now);
const session={kind:'sessions',id:'a'.repeat(64),expires_at:'2026-12-29T07:00:00.000Z',bytes:111};
const rate={kind:'rate',id:'b'.repeat(64)+'-0',expires_at:'2026-12-29T07:00:00.000Z',bytes:222};
const protectedRows=[{...session,kind:'appointments'},{...session,kind:'patients'},{...session,kind:'records'},{...session,kind:'audit'},{...session,kind:'payment_notification'},{...session,expires_at:'2026-12-31T09:00:00.000Z'},{...session,expires_at:'2026-12-30T09:00:00.000Z'},{...session,expires_at:'2025-99-99T00:00:00.000Z'},{...session,expires_at:null},{...session,id:'malformed'}];

test('only valid, over-one-day expired technical entries qualify',()=>{
 assert.equal(cutoff,'2026-12-30T08:00:00.000Z');
 assert.equal(eligibleTechnicalEntry(session,cutoff),true);assert.equal(eligibleTechnicalEntry(rate,cutoff),true);
 assert.ok(protectedRows.every(r=>!eligibleTechnicalEntry(r,cutoff)));
 assert.equal(eligibleTechnicalEntry({...session,expires_at:cutoff},cutoff),false);
});
test('preview expiry prevents stale or future cutoffs',()=>{
 assert.equal(maintenanceCutoffValid(cutoff,now),true);
 assert.equal(maintenanceCutoffValid(cutoff,now+16*60000),false);
 assert.equal(maintenanceCutoffValid('2026-12-30T08:01:00.000Z',now),false);
 assert.equal(maintenanceCutoffValid('not-a-date',now),false);
});
test('preview reports aggregate numbers only and never exposes row IDs',async()=>{
 const result=await previewTechnicalMaintenance(async(strings,...params)=>{assert.match(strings.join('?'),/kind IN \('sessions','rate'\)/);assert.doesNotMatch(strings.join('?'),/SELECT doc\b/);assert.equal(params.at(-1),MAINTENANCE_BATCH_LIMIT+1);return [session,rate,...protectedRows]},now);
 assert.deepEqual(result,{cutoff,expiredSessions:1,expiredRateEntries:1,eligibleCount:2,estimatedBytes:333,batchLimit:250,moreCandidates:false});
 assert.doesNotMatch(JSON.stringify(result),new RegExp(session.id));
});
test('a confirmed reclaim locks rows, deletes technical IDs only and records one aggregate audit',async()=>{
 let calls=0,audit;
 const tx=async(strings,...params)=>{
  const statement=strings.join('?');calls++;
  if(calls===1){assert.match(statement,/FOR UPDATE SKIP LOCKED/);return [session,rate,...protectedRows];}
  if(calls===2){assert.match(statement,/DELETE FROM public\.clinic_items/);assert.match(statement,/c\.kind IN \('sessions','rate'\)/);assert.deepEqual(params[0],[{kind:session.kind,id:session.id,expires_at:session.expires_at},{kind:rate.kind,id:rate.id,expires_at:rate.expires_at}]);return [{kind:'sessions'},{kind:'rate'}];}
  assert.match(statement,/VALUES \('audit',/);audit=params[1];return [];
 };
 tx.json=x=>x;
 const result=await reclaimTechnicalMaintenance({begin:fn=>fn(tx)},cutoff,now);
 assert.equal(calls,3);assert.equal(result.removed,2);assert.equal(audit.count,2);assert.equal(audit.action,'expired_technical_maintenance');assert.doesNotMatch(JSON.stringify(audit),new RegExp(session.id));
});
test('stale preview and changed rows fail closed; zero eligible entries never delete',async()=>{
 await assert.rejects(reclaimTechnicalMaintenance({begin:()=>{throw Error('must not start')}},cutoff,now+16*60000),/preview expired/);
 let calls=0;const emptyTx=async()=>{calls++;return protectedRows};emptyTx.json=x=>x;assert.equal((await reclaimTechnicalMaintenance({begin:fn=>fn(emptyTx)},cutoff,now)).removed,0);assert.equal(calls,1);
 calls=0;const changedTx=async()=>++calls===1?[session]:[];changedTx.json=x=>x;
 await assert.rejects(reclaimTechnicalMaintenance({begin:fn=>fn(changedTx)},cutoff,now),/transaction aborted/);assert.equal(calls,2);
});
test('one pass is limited to 250 technical rows',async()=>{
 const rows=Array.from({length:251},(_,i)=>({...rate,id:'b'.repeat(64)+'-'+i}));const result=await previewTechnicalMaintenance(async()=>rows,now);assert.equal(result.eligibleCount,250);assert.equal(result.moreCandidates,true);
});
