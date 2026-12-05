import test from 'node:test';
import assert from 'node:assert/strict';
import {buildEasypaisaStagingPurchase,buildEasypaisaStagingInquiry,testEasypaisaStagingPurchase,inquireEasypaisaStaging} from '../src/lib/clinic-easypaisa-staging.mjs';
const c={environment:'sandbox',confirmSandbox:true,storeId:'43',username:'synthetic-user',password:'synthetic-password',phone:'03000000000',email:'synthetic@example.test',accountNum:'12345'};
test('staging purchase uses immutable fee and explicit sandbox confirmation',()=>{
 const v=buildEasypaisaStagingPurchase(c,'ORDER1');
 assert.equal(v.body.transactionAmount,'2000.00');
 assert.equal(v.body.transactionType,'MA');
 assert.equal(v.headers.Credentials,Buffer.from(c.username+':'+c.password).toString('base64'));
 assert.throws(()=>buildEasypaisaStagingPurchase({...c,environment:'live'},'ORDER1'));
 assert.throws(()=>buildEasypaisaStagingPurchase({...c,confirmSandbox:false},'ORDER1'));
 assert.throws(()=>buildEasypaisaStagingInquiry(c,'invalid/url'));
});
test('purchase uses only fixed staging endpoint, never approves payment or leaks secrets',async()=>{
 let calls=0;
 const result=await testEasypaisaStagingPurchase(c,async(url,options)=>{
  calls++;
  assert.equal(url,'https://easypaystg.easypaisa.com.pk/easypay-service/rest/v4/initiate-ma-transaction');
  assert.equal(options.redirect,'error');
  const req=JSON.parse(options.body);
  return {ok:true,json:async()=>({orderId:req.orderId,storeId:43,responseCode:'0000',transactionId:'SYNTHETIC'})};
 });
 assert.equal(calls,1);assert.equal(result.status,'success_needs_inquiry');assert.equal(result.verifiedPayment,false);
 assert.ok(!JSON.stringify(result).includes(c.password));
});
test('uncertain purchase never automatically retries',async()=>{
 let calls=0;const result=await testEasypaisaStagingPurchase(c,async()=>{calls++;throw Error('timeout')});
 assert.equal(calls,1);assert.equal(result.status,'unknown_do_not_retry');
});
test('inquiry requires matching order and merchant, and does not approve payment',async()=>{
 const ok=await inquireEasypaisaStaging(c,'ORDER1',async(url,options)=>{
  assert.equal(url,'https://easypaystg.easypaisa.com.pk/easypay-service/rest/v4/inquire-transaction');
  assert.equal(JSON.parse(options.body).accountNum,c.accountNum);
  return {ok:true,json:async()=>({orderId:'ORDER1',storeId:43,responseCode:'0000',transactionStatus:'Paid'})};
 });
 assert.equal(ok.providerStatus,'Paid');assert.equal(ok.verifiedPayment,false);
 const bad=await inquireEasypaisaStaging(c,'ORDER1',async()=>({ok:true,json:async()=>({orderId:'OTHER',storeId:43,responseCode:'0000',transactionStatus:'Paid'})}));
 assert.equal(bad.status,'not_verified');
});
