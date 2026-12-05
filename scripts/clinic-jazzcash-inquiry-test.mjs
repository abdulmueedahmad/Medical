import test from 'node:test';
import assert from 'node:assert/strict';
import {buildJazzCashInquiry,inquireJazzCashSandbox} from '../src/lib/clinic-jazzcash-inquiry.mjs';
import {jazzCashHash} from '../src/lib/clinic-jazzcash-signature.mjs';
const cfg={merchantId:'TESTMERCHANT',password:'sandbox-password',integritySalt:'sandbox-integrity',transactionId:'T202612050001'};
test('inquiry signed for one specific transaction',()=>{const p=buildJazzCashInquiry(cfg);const {pp_SecureHash,...fields}=p;assert.equal(pp_SecureHash,jazzCashHash(fields,cfg.integritySalt));assert.notEqual(pp_SecureHash,buildJazzCashInquiry({...cfg,transactionId:'T202612050002'}).pp_SecureHash);assert.throws(()=>buildJazzCashInquiry({...cfg,transactionId:'bad&value'}));});
test('inquiry uses fixed sandbox endpoint, never returns approval',async()=>{let calls=0;const result=await inquireJazzCashSandbox(cfg,async(url,options)=>{calls++;assert.equal(new URL(url).origin,'https://sandbox.jazzcash.com.pk');assert.equal(options.redirect,'error');assert.equal(JSON.parse(options.body).pp_TxnRefNo,cfg.transactionId);return {ok:true,json:async()=>({status:'SUCCESS',settlementDate:'2026-12-06',rrn:'sample'})}});assert.equal(calls,1);assert.equal(result.verifiedPayment,false);assert.equal(result.sandbox,true);assert.ok(!JSON.stringify(result).includes(cfg.password));});
test('network failures and unexpected status fail closed',async()=>{await assert.rejects(inquireJazzCashSandbox(cfg,async()=>({ok:false})));await assert.rejects(inquireJazzCashSandbox(cfg,async()=>({ok:true,json:async()=>({success:true})})));});
