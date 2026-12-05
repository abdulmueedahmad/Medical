import test from 'node:test';
import assert from 'node:assert/strict';
import {newGatewayOrder,matchGatewayEvidence,gatewayActivationState,verifyGatewayRevision} from '../src/lib/clinic-gateway-order.mjs';
const make=(provider='jazzcash',appointmentId='booking-one')=>newGatewayOrder({provider,appointmentId,merchantId:'merchant-test',credentialVersion:'v1',now:1000});
const evidence=o=>({provider:o.provider,merchantId:o.merchantId,orderId:o.orderId,appointmentId:o.appointmentId,amountMinor:200000,currency:'PKR',finalState:'paid',providerTransactionId:'txn-test-1',paidAt:2000});
test('each visit gets a separate server-generated order and the fee is fixed',()=>{const a=make(),b=make('jazzcash','booking-two');assert.notEqual(a.orderId,b.orderId);assert.equal(a.amountMinor,200000);assert.equal(a.state,'pending');assert.ok(Object.isFrozen(a));assert.equal(matchGatewayEvidence(b,evidence(a)),null)});
test('both providers reject mismatched amount, merchant, currency, booking, time and unsettled evidence',()=>{for(const p of ['jazzcash','easypaisa']){const a=make(p);const good=evidence(a);assert.ok(matchGatewayEvidence(a,good));for(const patch of [{amountMinor:1},{merchantId:'other'},{currency:'USD'},{appointmentId:'other'},{orderId:'other'},{finalState:'pending'},{paidAt:999},{providerTransactionId:''}])assert.equal(matchGatewayEvidence(a,{...good,...patch}),null);assert.equal(matchGatewayEvidence({...a,state:'paid'},good),null)}});
test('provider transaction identity remains constant across orders and key rotation for future atomic deduplication',()=>{const a=make(),b=make('jazzcash','booking-two');assert.equal(matchGatewayEvidence(a,evidence(a)).transactionFingerprint,matchGatewayEvidence(b,evidence(b)).transactionFingerprint);assert.notEqual(matchGatewayEvidence(a,evidence(a)).transactionFingerprint,matchGatewayEvidence(a,{...evidence(a),providerTransactionId:'txn-test-2'}).transactionFingerprint)});

test('live activation requires trusted provider verification of the current credential revision',()=>{
 for(const provider of ['jazzcash','easypaisa']){
  const cfg={provider,merchantId:'merchant-test',credentialVersion:'v1',environment:'live'};
  const verified={...cfg,status:'verified',onlinePaymentsAllowed:true};
  assert.equal(gatewayActivationState(cfg,verified,true),'active');
  assert.equal(gatewayActivationState(cfg,null,true),'pending_verification');
  assert.equal(gatewayActivationState(cfg,verified,false),'integration_unavailable');
  assert.equal(gatewayActivationState({...cfg,credentialVersion:'v2'},verified,true),'pending_verification');
  assert.equal(gatewayActivationState({...cfg,environment:'sandbox'},verified,true),'sandbox_only');
  assert.equal(gatewayActivationState(cfg,{...verified,environment:'sandbox'},true),'pending_verification');
  assert.equal(gatewayActivationState(cfg,{...verified,status:'revoked'},true),'verification_failed');
  assert.equal(gatewayActivationState(cfg,{...verified,onlinePaymentsAllowed:false},true),'pending_verification');
  assert.equal(gatewayActivationState({...cfg,disabled:true},verified,true),'disabled');
  assert.equal(gatewayActivationState(cfg,{...verified,provider:provider==='jazzcash'?'easypaisa':'jazzcash'},true),'pending_verification');
 }
});

test('server verification orchestration saves only status for the current credential revision',async()=>{
 const cfg={provider:'jazzcash',merchantId:'merchant-test',credentialVersion:'v1',environment:'live',secret:'synthetic-secret'};
 const evidence={provider:cfg.provider,merchantId:cfg.merchantId,credentialVersion:cfg.credentialVersion,environment:'live',status:'verified',onlinePaymentsAllowed:true};
 let saved=null;
 const deps={load:async()=>cfg,adapters:{jazzcash:async()=>evidence},saveIfCurrent:async v=>{saved=v;return true}};
 assert.deepEqual(await verifyGatewayRevision('jazzcash',deps),{state:'active'});
 assert.deepEqual(saved,{provider:'jazzcash',merchantId:'merchant-test',credentialVersion:'v1',state:'active'});
 assert.deepEqual(await verifyGatewayRevision('jazzcash',{...deps,saveIfCurrent:async()=>false}),{state:'configuration_changed'});
 assert.deepEqual(await verifyGatewayRevision('jazzcash',{...deps,adapters:{}}),{state:'integration_unavailable'});
 assert.deepEqual(await verifyGatewayRevision('jazzcash',{...deps,adapters:{jazzcash:async()=>{throw Error('private provider failure')}}}),{state:'verification_unavailable'});
 assert.deepEqual(await verifyGatewayRevision('jazzcash',{...deps,load:async()=>({...cfg,environment:'sandbox'})}),{state:'sandbox_only'});
});

test('provider outage or absent adapter invalidates saved active readiness for new checkout',async()=>{
 const cfg={provider:'easypaisa',merchantId:'merchant-test',credentialVersion:'v1',environment:'live'};
 const updates=[];
 const deps={load:async()=>cfg,saveIfCurrent:async value=>{updates.push(value);return true}};
 assert.deepEqual(await verifyGatewayRevision('easypaisa',{...deps,adapters:{}}),{state:'integration_unavailable'});
 assert.deepEqual(await verifyGatewayRevision('easypaisa',{...deps,adapters:{easypaisa:async()=>{throw Error('offline')}}}),{state:'verification_unavailable'});
 assert.equal(updates.length,2);
 assert.ok(updates.every(v=>v.state==='pending_verification'&&v.credentialVersion==='v1'&&v.provider==='easypaisa'));
 assert.deepEqual(await verifyGatewayRevision('easypaisa',{...deps,adapters:{},saveIfCurrent:async()=>false}),{state:'configuration_changed'});
});
