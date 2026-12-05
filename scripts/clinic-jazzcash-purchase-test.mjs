import test from 'node:test';
import assert from 'node:assert/strict';
import {buildJazzCashSandboxPurchase,testJazzCashSandboxPurchase,buildJazzCashSandboxInquiry} from '../src/lib/clinic-jazzcash-purchase.mjs';
import {jazzCashHash} from '../src/lib/clinic-jazzcash-signature.mjs';
const cfg={merchantId:'SYNTHETIC',password:'test-password',integritySalt:'test-salt',phone:'03000000000',cnic:'000000'};
test('fixed fee, date, binding, and request signature',()=>{const {pp_SecureHash,...p}=buildJazzCashSandboxPurchase({...cfg,transactionId:'TEST1',billReference:'BOOK1',now:Date.UTC(2026,11,5,12,0)});assert.equal(p.pp_Amount,'200000');assert.equal(p.pp_TxnCurrency,'PKR');assert.equal(p.pp_TxnDateTime,'20261205170000');assert.equal(p.pp_TxnExpiryDateTime,'20261205171500');assert.equal(pp_SecureHash,jazzCashHash(p,cfg.integritySalt));assert.throws(()=>buildJazzCashSandboxPurchase({...cfg,cnic:'123',transactionId:'TEST1',billReference:'BOOK1'}));});
test('sandbox REST call is server-side, signed and sanitized',async()=>{let calls=0;const result=await testJazzCashSandboxPurchase(cfg,async(url,options)=>{calls++;assert.equal(new URL(url).origin,'https://sandbox.jazzcash.com.pk');assert.equal(options.redirect,'error');const p=JSON.parse(options.body);const fields={pp_MerchantID:p.pp_MerchantID,pp_TxnRefNo:p.pp_TxnRefNo,pp_BillReference:p.pp_BillReference,pp_Amount:p.pp_Amount,pp_TxnCurrency:'PKR',pp_ResponseCode:'000'};return {ok:true,json:async()=>({...fields,pp_SecureHash:jazzCashHash(fields,cfg.integritySalt)})}});assert.equal(calls,1);assert.equal(result.status,'signed_success_needs_inquiry');assert.ok(!JSON.stringify(result).includes(cfg.password));assert.ok(!JSON.stringify(result).includes(cfg.phone));});
test('timeout is not a payment failure or approval and purchase is never retried',async()=>{let calls=0;const result=await testJazzCashSandboxPurchase(cfg,async()=>{calls++;throw Error('timeout')});assert.equal(calls,1);assert.equal(result.status,'unknown_do_not_retry');});
test('unverified success is rejected',async()=>{const result=await testJazzCashSandboxPurchase(cfg,async()=>({ok:true,json:async()=>({pp_ResponseCode:'000'})}));assert.equal(result.status,'not_verified')});

test('read-only inquiry request binds merchant and reference with signed fields',()=>{
 const {pp_SecureHash,...fields}=buildJazzCashSandboxInquiry({...cfg,transactionId:'TEST1'});
 assert.deepEqual(fields,{pp_TxnRefNo:'TEST1',pp_MerchantID:cfg.merchantId,pp_Password:cfg.password,pp_Version:'1.1'});
 assert.equal(pp_SecureHash,jazzCashHash(fields,cfg.integritySalt));
 assert.throws(()=>buildJazzCashSandboxInquiry({...cfg,transactionId:'invalid&ref'}));
 assert.throws(()=>buildJazzCashSandboxInquiry({...cfg,transactionId:'TEST1',password:''}));
});
