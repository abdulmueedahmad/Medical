import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {storageCapacity,capacityReadGuard} from '../src/lib/clinic-storage-capacity.mjs';
import {prepareOverflow,restoreOverflow,queueOverflow,archiveEvidenceReady,envelopeDigest} from '../src/lib/clinic-storage-overflow.mjs';
const key=randomBytes(32).toString('hex');
const input={requestToken:randomUUID(),payload:{consent:true,urgency:'routine',firstName:'Synthetic',lastName:'Example',phone:'+920000000000',preferredDate:'2030-01-02',preferredTime:'16:30',service:'Clinic appointment'}};
function fake({full=false,ambiguous=false}={}){
 const rows=new Map();
 return {rows,async putIfAbsent(row){if(full)throw Error('full');if(!rows.has(row.requestId))rows.set(row.requestId,structuredClone(row));if(ambiguous)throw Error('timeout after write');},async get(id){return rows.get(id)||null}};
}
test('all capacity thresholds, unknown and full use exact byte measurements',()=>{
 for(const [used,state] of [[0,'normal'],[70,'warning'],[85,'high'],[95,'critical'],[100,'full'],[101,'full']])assert.equal(storageCapacity(used,100).state,state);
 assert.equal(storageCapacity(99999,100000).state,'critical');
 assert.equal(storageCapacity(null,100).state,'unknown');
 assert.equal(storageCapacity(1,0).state,'unknown');
});
test('authenticated maintenance can proceed on disk-full only, with bounded process throttle',async()=>{
 let time=0;const guard=capacityReadGuard({clock:()=>time,limit:2});
 const full=async()=>{throw Object.assign(Error('disk full'),{code:'53100'})};
 assert.equal(await guard(full,'doctor:preview'),true);assert.equal(await guard(full,'doctor:preview'),true);assert.equal(await guard(full,'doctor:preview'),false);
 time=60000;assert.equal(await guard(full,'doctor:preview'),true);
 await assert.rejects(guard(async()=>{throw Error('network')},'doctor:preview'),/network/);
});
test('emergency queue encrypts and rejects medical/payment/nonroutine data',()=>{
 const a=prepareOverflow(input,key);assert.equal(JSON.stringify(a).includes('Synthetic'),false);assert.deepEqual(restoreOverflow(a,key),input.payload);
 assert.throws(()=>prepareOverflow({...input,payload:{...input.payload,paymentMethod:'jazzcash'}},key));
 assert.throws(()=>prepareOverflow({...input,payload:{...input.payload,symptoms:'private'}},key));
 assert.throws(()=>restoreOverflow(a,randomBytes(32).toString('hex')));
});
test('D1 full routes to Drive, but returns only unconfirmed pending receipt',async()=>{
 const e=prepareOverflow(input,key),d1=fake({full:true}),drive=fake();
 const r=await queueOverflow(e,key,[{name:'d1',store:d1},{name:'drive',store:drive}]);
 assert.equal(r.state,'queued_not_confirmed');assert.equal(r.storedOn,'drive');assert.equal('queueNumber' in r,false);assert.equal(drive.rows.size,1);
 assert.deepEqual(restoreOverflow(drive.rows.get(e.requestId),key),input.payload);
});
test('both providers full means no receipt',async()=>{
 const r=await queueOverflow(prepareOverflow(input,key),key,[{name:'d1',store:fake({full:true})},{name:'drive',store:fake({full:true})}]);assert.equal(r.state,'not_saved');
});
test('ambiguous provider writes preserve same request ID; retry is deduplicated for reconciliation',async()=>{
 const a=prepareOverflow(input,key),b=prepareOverflow(input,key);assert.equal(a.requestId,b.requestId);assert.equal(a.fingerprint,b.fingerprint);
 const d1=fake({ambiguous:true}),drive=fake();await queueOverflow(a,key,[{name:'d1',store:d1},{name:'drive',store:drive}]);await queueOverflow(b,key,[{name:'drive',store:drive}]);assert.equal(d1.rows.size,1);assert.equal(drive.rows.size,1);assert.equal(d1.rows.keys().next().value,drive.rows.keys().next().value);
});
test('changed request with reused token does not overwrite or fall back after identity conflict',async()=>{
 const a=prepareOverflow(input,key),b=prepareOverflow({...input,payload:{...input.payload,firstName:'Other'}},key),d1=fake(),drive=fake();
 await queueOverflow(a,key,[{name:'d1',store:d1}]);await assert.rejects(queueOverflow(b,key,[{name:'d1',store:d1},{name:'drive',store:drive}]),/identity conflict/);assert.equal(drive.rows.size,0);
});
test('cleanup requires two independent verified copies, actual restore, retention, no hold and doctor approval',()=>{
 const digest=envelopeDigest(prepareOverflow(input,key));
 const e={source:'drive',sourceDigest:digest,copies:[{destination:'d1',verified:true,digest},{destination:'external-clinic-archive',verified:true,digest}],restoreVerified:true,retentionEligible:true,legalHold:false,doctorApproved:true};
 assert.equal(archiveEvidenceReady(e),true);
 assert.equal(archiveEvidenceReady({...e,copies:[e.copies[0],e.copies[0]]}),false);
 for(const k of ['restoreVerified','retentionEligible','doctorApproved'])assert.equal(archiveEvidenceReady({...e,[k]:false}),false);
 assert.equal(archiveEvidenceReady({...e,legalHold:true}),false);
});
