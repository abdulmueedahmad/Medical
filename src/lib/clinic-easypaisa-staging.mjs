// Easypaisa legacy v4 staging adapter, based on archived Merchant Integration Guide v4.1.2.
// The current official merchant contract must be confirmed before real credentials are used.
// No production endpoints, automatic activation, PINs, OTPs or final payment approval.
import {randomBytes} from 'node:crypto';
const base='https://easypaystg.easypaisa.com.pk/easypay-service/rest/v4/';
const identifier=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(v);
function credentials(c){
 if(c.environment!=='sandbox'||c.confirmSandbox!==true||! /^\d{1,15}$/.test(c.storeId||'')||typeof c.username!=='string'||!c.username||c.username.length>200||c.username.includes(':')||typeof c.password!=='string'||!c.password||c.password.length>256)throw Error('Invalid staging credentials');
 return Buffer.from(c.username+':'+c.password,'utf8').toString('base64');
}
export function buildEasypaisaStagingPurchase(c,orderId){
 const auth=credentials(c);
 if(!identifier(orderId)||!/^03\d{9}$/.test(c.phone||'')||typeof c.email!=='string'||c.email.length>200||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email))throw Error('Invalid staging purchase');
 return {headers:{Credentials:auth,'Content-Type':'application/json',Accept:'application/json'},body:{orderId,storeId:c.storeId,transactionAmount:'2000.00',transactionType:'MA',mobileAccountNo:c.phone,emailAddress:c.email}};
}
export function buildEasypaisaStagingInquiry(c,orderId){
 const auth=credentials(c);
 if(!identifier(orderId)||typeof c.accountNum!=='string'||! /^\d{1,30}$/.test(c.accountNum))throw Error('Invalid staging inquiry');
 return {headers:{Credentials:auth,'Content-Type':'application/json',Accept:'application/json'},body:{orderId,storeId:c.storeId,accountNum:c.accountNum}};
}
async function request(path,{headers,body},fetcher){
 try{
  const response=await fetcher(base+path,{method:'POST',headers,body:JSON.stringify(body),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(!response.ok)return null;
  const value=await response.json();
  return value&&typeof value==='object'?value:null;
 }catch{return null}
}
export async function testEasypaisaStagingPurchase(c,fetcher=fetch){
 const orderId='E'+randomBytes(9).toString('hex');
 const result=await request('initiate-ma-transaction',buildEasypaisaStagingPurchase(c,orderId),fetcher);
 const matched=result?.orderId===orderId&&String(result?.storeId)===c.storeId;
 const status=!result?'unknown_do_not_retry':!matched?'not_verified':result.responseCode==='0000'&&identifier(result.transactionId)?'success_needs_inquiry':'not_verified';
 return {sandbox:true,orderId,status,verifiedPayment:false};
}
export async function inquireEasypaisaStaging(c,orderId,fetcher=fetch){
 const result=await request('inquire-transaction',buildEasypaisaStagingInquiry(c,orderId),fetcher);
 const matched=result?.orderId===orderId&&String(result?.storeId)===c.storeId;
 const providerStatus=matched&&result.responseCode==='0000'&&typeof result.transactionStatus==='string'&&/^[A-Za-z _-]{1,40}$/.test(result.transactionStatus)?result.transactionStatus:null;
 return {sandbox:true,orderId,status:providerStatus?'provider_status_received':'not_verified',providerStatus,verifiedPayment:false};
}
