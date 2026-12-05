import test from 'node:test';
import assert from 'node:assert/strict';
import {jazzCashHash,inspectJazzCashResponse} from '../src/lib/clinic-jazzcash-signature.mjs';
test('published JazzCash v3.9 example matches',()=>{assert.equal(jazzCashHash({pp_MerchantID:'MER123',pp_OrderInfo:'A48cvE28',pp_Amount:'2995'},'0F5DD14AE2'),'c7689cda7474eb1adcd343fd0c0b676bad0ba66361cc46db589bdb0da4c1c867')});
test('signed response must match current booking, amount, merchant and currency',()=>{
 const secret='synthetic-test-key',expected={merchantId:'TESTMERCHANT',transactionId:'T20261205100000',billReference:'BOOKING-1',amountMinor:'200000'};
 const fields={pp_MerchantID:expected.merchantId,pp_TxnRefNo:expected.transactionId,pp_BillReference:expected.billReference,pp_Amount:expected.amountMinor,pp_TxnCurrency:'PKR',pp_ResponseCode:'000'};
 const signed=f=>({...f,pp_SecureHash:jazzCashHash(f,secret)});
 const response=signed(fields);
 assert.equal(inspectJazzCashResponse(response,expected,secret),true);
 assert.equal(inspectJazzCashResponse(response,{...expected,billReference:'BOOKING-2'},secret),false);
 assert.equal(inspectJazzCashResponse(response,{...expected,transactionId:'T20261206100000'},secret),false);
 assert.equal(inspectJazzCashResponse({...response,pp_Amount:'1'},expected,secret),false);
 for(const patch of [{pp_Amount:'1'},{pp_MerchantID:'OTHER'},{pp_TxnCurrency:'USD'},{pp_ResponseCode:'999'}])assert.equal(inspectJazzCashResponse(signed({...fields,...patch}),expected,secret),false);
 assert.equal(inspectJazzCashResponse(response,expected,'wrong-secret'),false);
});
